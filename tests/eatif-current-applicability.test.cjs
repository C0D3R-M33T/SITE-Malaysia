'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { test } = require('node:test');
const domain = require('../src/product/eatif-domain.js');
const policy = require('../src/product/eatif-policy.js');
const report = require('../src/product/eatif-report.js');
const transport = require('../src/product/workspace-recovery.js');
const fixture = require('./eatif-fictional-fixture.cjs');
const expected = require('../EATIF_FRAMEWORK_ALIGNMENT_RELEASE/oracle/expected-freeze-correction.json');
const original = require('../EATIF_FRAMEWORK_ALIGNMENT_RELEASE/oracle/legacy-a2-assessment-before-correction.json');

const { projectId, runtime, ref, row, asOf } = fixture;
const favourable = new Set(expected.result_classification.non_favourable_excludes);
const originalAction = ref('A-2');
const recordedAt = '2026-11-26T10:00:00+08:00';
const clone = value => JSON.parse(JSON.stringify(value));
const findings = {
  F01: { collection: 'roles', id: 'sponsor', changes: { roles: ['sponsor'], authority: null },
    reason: 'Fictional sponsor authority was withdrawn.', subject: /authority|delegation/i,
    status: 'not_assessable', code: 'authority_withdrawn' },
  F02: { collection: 'claims', id: 'A-plan',
    changes: { proposition: 'A revised enquiry plan identifies delivery questions and newly assigned actors' },
    reason: 'Fictional plan proposition changed.', subject: /claim|proposition/i,
    status: 'evidence_not_sufficient', code: 'claim_superseded' },
  F03: { collection: 'policies', id: 'policy-A2', changes: { outsideScope: true },
    reason: 'Fictional policy now excludes this investigation.', subject: /policy|scope/i,
    status: 'outside_scope_refer', code: 'policy_outside_scope' },
};

function assess(graph, actionRef = originalAction) {
  return policy.assess(domain.evaluationGraph(domain.validate(graph, projectId), runtime), actionRef, { asOf });
}

function revise(graph, { collection, id, changes, reason }) {
  const previous = graph[collection].find(item => item.id === id && item.revisionId === 'r1');
  assert.ok(previous, 'fixture has the pinned record');
  return domain.append(graph, collection, {
    ...previous, ...changes, revisionId: 'r2', previousRef: ref(id), changeReason: reason,
  });
}

function issues(result) {
  return [...result.blockers, ...result.obligations.flatMap(obligation => [
    ...obligation.findings, ...obligation.claims.flatMap(claim => claim.findings),
  ])].map(issue => issue.message || issue.code);
}

function assertBlocked(result, subject) {
  assert.ok(!favourable.has(result.status), 'Expected a non-favourable live result, received ' + result.status);
  assert.ok(issues(result).some(message => subject.test(message)),
    'Missing an explicit blocking reason for the affected dependency: ' + JSON.stringify(issues(result)));
  assert.equal(result.authorisedDecision, null);
}

function legacyGraph() {
  const graph = fixture.fixture();
  graph.assessments.push(clone(original.assessment));
  return domain.validate(graph, projectId);
}

test('unmodified A-2 retains its favourable evidential basis for review', () => {
  assert.equal(assess(fixture.fixture()).status, expected.baseline_expectation);
});

for (const [key, finding] of Object.entries(findings)) {
  test(key + ' is non-favourable for the existing current action without rebinding the basis', () => {
    const graph = revise(fixture.fixture(), finding);
    const result = assess(graph);
    assertBlocked(result, finding.subject);
    assert.equal(result.status, finding.status);
    const impact = result.applicability.find(item => item.code === finding.code);
    assert.deepEqual(impact.pinnedRef, ref(finding.id));
    assert.deepEqual(impact.currentRef, ref(finding.id, 'r2'));
    assert.ok(impact.obligationRefs.some(item => item.id === 'A-2-O1'));
    assert.equal(impact.changeReason, finding.reason);
    assert.deepEqual(result.actionRef, originalAction);
    assert.deepEqual(result.policyRef, ref('policy-A2'));
    assert.ok(result.obligations.some(item => item.obligationRef.id === 'A-2-O1'));
    assert.ok(graph[finding.collection].some(item => item.id === finding.id &&
      item.revisionId === 'r2' && item.changeReason === finding.reason));
    if (key === 'F02') {
      const newClaim = policy.classifyClaim(domain.evaluationGraph(graph, runtime), ref('A-plan', 'r2'), { asOf });
      const pinned = result.obligations.find(item => item.obligationRef.id === 'A-2-O1').claims[0];
      assert.equal(newClaim.status, 'unresolved');
      assert.deepEqual(pinned.claimRef, ref('A-plan'));
      assert.notEqual(pinned.status, 'supported');
    }
  });

  test(key + ' remains non-favourable after recording an immaterial-change review', () => {
    const graph = revise(legacyGraph(), finding);
    const assessment = graph.assessments[0];
    const impact = domain.changeImpact(graph, assessment, runtime, asOf);
    const dependency = finding.collection + '/' + finding.id;
    const change = impact.changes.find(candidate => candidate.dependency === dependency);
    assert.ok(change, 'The old and new pinned dependency are visible to reassessment');
    assert.equal(change.before.revisionId, 'r1');
    assert.equal(change.after.revisionId, 'r2');
    assert.equal(change.after.changeReason, finding.reason);
    assert.ok(impact.affectedObligationIds.includes('A-2-O1'));
    const reviewed = domain.append(graph, 'reviews', row('classified-immaterial-' + key, {
      assessmentRef: ref(assessment.id), reviewerRef: ref('verifier'), dependency,
      before: domain.canonical(change.before), after: domain.canonical(change.after),
      reason: 'Fictional review asserting that a material change is immaterial.', date: asOf,
    }));
    assertBlocked(assess(reviewed), finding.subject);
  });
}

test('a superseded current action cannot reuse its previously favourable assessment', () => {
  const graph = revise(fixture.fixture(), { collection: 'actions', id: 'A-2',
    changes: { purpose: 'Different scope with no revised obligations' }, reason: 'Fictional action scope revised' });
  assertBlocked(assess(graph), /action|scope|successor/i);
  assertBlocked(assess(graph, ref('A-2', 'r2')), /mandatory|obligation/i);
});

test('restricting an exact authority delegation excludes the current out-of-scope alternative or action', () => {
  for (const narrowing of [{ alternativeRefs: [ref('B')] }, { actionRefs: [ref('B-2')] }]) {
    const graph = fixture.fixture();
    const sponsor = graph.roles.find(role => role.id === 'sponsor');
    const restricted = revise(graph, { collection: 'roles', id: 'sponsor',
      changes: { authority: { ...sponsor.authority, ...narrowing } }, reason: 'Fictional delegation is now limited to B' });
    assertBlocked(assess(restricted), /authority|delegation|scope/i);
  }
});

test('revision of an unrelated proposition leaves the current A-2 obligations supported for review', () => {
  const graph = revise(fixture.fixture(), { collection: 'claims', id: 'B-plan',
    changes: { proposition: 'The B-plan proposition changed' }, reason: 'Unrelated fictional scenario' });
  assert.equal(assess(graph).status, expected.baseline_expectation);
});

test('tighter evidence eligibility is applied to the current action obligation', () => {
  const graph = revise(fixture.fixture(), { collection: 'obligations', id: 'A-2-O1',
    changes: { eligibleEvidenceTypes: ['direct_observation'] }, reason: 'A stricter fictional evidence eligibility requirement' });
  const result = assess(graph);
  assert.ok(!favourable.has(result.status));
  const obligation = result.obligations.find(item => item.obligationRef.id === 'A-2-O1');
  assert.deepEqual(obligation.obligationRef, ref('A-2-O1', 'r2'));
  assert.notEqual(obligation.status, 'supported');
});

test('a withdrawn conditional-review permission cannot survive through an earlier authority or policy pin', () => {
  for (const collection of ['roles', 'policies']) {
    const graph = fixture.fixture();
    fixture.addAction(graph, 'B-bounded', 'B', 'A6', [['B-power', 'grid']]);
    const sponsor = graph.roles.find(role => role.id === 'sponsor');
    sponsor.authority.allowsConditionalReview = true;
    graph.policies.find(item => item.id === 'policy-A6').allowsConditionalReview = true;
    assert.equal(assess(graph, ref('B-bounded')).status, 'conditional_review_only');
    const restricted = revise(graph, {
      collection, id: collection === 'roles' ? 'sponsor' : 'policy-A6',
      changes: collection === 'roles' ? { authority: { ...sponsor.authority, allowsConditionalReview: false } } :
        { allowsConditionalReview: false },
      reason: 'Fictional conditional-review permission withdrawn',
    });
    assertBlocked(assess(restricted, ref('B-bounded')), /authority|policy|condition/i);
  }
});

test('a new non-waivable live obligation can block the favourable A-2 baseline', () => {
  const graph = fixture.fixture();
  const obligation = graph.obligations.find(item => item.id === 'A-2-O1');
  const updated = domain.append(graph, 'obligations', row('A-2-protected-duty', {
    ...obligation, id: 'A-2-protected-duty', requirementRef: ref('planning'), claimRefs: [ref('A-land')],
    nonWaivable: true, criticality: 'preference', rationale: 'This additional fictional duty cannot be waived.',
  }));
  const result = assess(updated);
  assert.ok(!favourable.has(result.status));
  assert.ok(result.statusVector.unresolvedMandatory.some(item => item.id === 'A-2-protected-duty'));
  assert.equal(result.obligations.find(item => item.obligationRef.id === 'A-2-protected-duty').criticality, 'mandatory');
});

test('invalid exact dependency references are rejected during domain validation and cannot produce a favourable raw policy result', () => {
  for (const which of ['authorityRef', 'policyRef', 'claimRefs']) {
    const graph = fixture.fixture();
    if (which === 'claimRefs') graph.obligations.find(item => item.id === 'A-2-O1').claimRefs = [ref('A-plan', 'unavailable')];
    else graph.actions.find(item => item.id === 'A-2')[which].revisionId = 'unavailable';
    assert.throws(() => domain.validate(graph, projectId), /unresolved exact/i);
    assert.ok(!favourable.has(policy.assess(graph, originalAction, { asOf }).status));
  }
});

test('legacy A-2 history, exact report, and workspace remap survive all three materially changed live pins', () => {
  let graph = legacyGraph();
  const originalBytes = domain.canonical(graph.assessments[0]);
  for (const finding of Object.values(findings)) graph = revise(graph, finding);
  assert.ok(!favourable.has(assess(graph).status));
  const previous = JSON.stringify({ schema_version: 'legacy-fixture', projects: [
    { project: { project_id: projectId, fictional: true } },
  ] });
  const exported = transport.encode(previous, {}, value => value, { [projectId]: graph }, domain.validate);
  const imported = transport.decode(exported, JSON.parse, value => value, domain.validate).graphs.get(projectId);
  const assessment = imported.assessments[0];
  assert.equal(domain.canonical(assessment), originalBytes);
  assert.equal(assessment.snapshot.result.status, expected.baseline_expectation);
  assert.deepEqual(policy.replay(assessment.snapshot.graph, assessment.actionRef, {
    asOf: assessment.assessedOn, policyVersion: original.policy_version,
  }), assessment.snapshot.result);
  const historicalHtml = report.render({ assessment });
  assert.equal(createHash('sha256').update(historicalHtml).digest('hex'), original.historical_html_sha256);
  const mapped = domain.remapProject(imported, 'fictional-eatif-audit-recovery');
  assert.equal(mapped.project.originId, projectId);
  assert.deepEqual(mapped.assessments[0].snapshot.result, assessment.snapshot.result);
  const current = policy.assess(domain.evaluationGraph(domain.validate(mapped, mapped.project.id), runtime), originalAction, { asOf });
  assert.ok(!favourable.has(current.status));
});

test('finalising a changed current action records a non-favourable decision basis and preserves the original snapshot', () => {
  const graph = revise(legacyGraph(), findings.F02);
  const recorded = domain.finalise(graph, {
    record: row('assessment-a2-post-correction', { predecessorRef: ref(original.assessment.id) }),
    actionRef: originalAction, reviewerRef: ref('verifier'),
    recommendation: 'Reassess the revised enquiry plan.',
    rationale: 'The material proposition changed and requires new evidence.',
    runtime, evaluate: policy.assess, recordedAt, asOf,
  });
  assert.equal(domain.canonical(recorded.assessments[0]), domain.canonical(original.assessment));
  assertBlocked(recorded.assessments[1].snapshot.result, /claim|proposition/i);
  assert.equal(recorded.assessments[1].predecessorRef.id, original.assessment.id);
  assert.doesNotThrow(() => domain.validate(recorded, projectId));
});

function continuation(overrides = {}) {
  return {
    policyRef: ref('policy-A2'), actionRef: ref('A-2'), authorityRef: ref('sponsor'),
    approvedOn: '2026-11-24', expiresOn: '2026-12-15',
    reason: 'The fictional sponsor gave this scoped approval to retain the earlier policy through review.',
    reference: 'Fictional signed scope record',
    ...overrides,
  };
}

function revisedPolicy(graph, policyChanges) {
  return revise(graph, { collection: 'policies', id: 'policy-A2', changes: policyChanges,
    reason: 'The revised fictional policy documents the permitted basis for continuation.' });
}

test('an exact current bounded approval can retain the pinned earlier policy without automatic repinning', () => {
  const graph = revisedPolicy(fixture.fixture(), { continuations: [continuation()] });
  const result = assess(graph);
  assert.equal(result.status, expected.baseline_expectation);
  assert.deepEqual(result.policyRef, ref('policy-A2'));
  const reviewed = result.applicability.find(item => /continu/i.test(item.code));
  assert.deepEqual(reviewed.pinnedRef, ref('policy-A2'));
  assert.deepEqual(reviewed.currentRef, ref('policy-A2', 'r2'));
  assert.equal(result.authorisedDecision, null);
});

test('an absent, expired, future, or differently scoped continuation leaves the old policy unusable', () => {
  for (const cont of [null, continuation({ expiresOn: '2026-11-25' }),
    continuation({ approvedOn: '2026-11-27' }), continuation({ actionRef: ref('B-2') })]) {
    const graph = revisedPolicy(fixture.fixture(), cont ? { continuations: [cont] } : {});
    assertBlocked(assess(graph), /policy|continuation/i);
  }
});

test('continuation cannot survive a policy restriction, withdrawal of authority, or revised mandatory claim', () => {
  const approved = revisedPolicy(fixture.fixture(), { continuations: [continuation()] });
  const excluded = revisedPolicy(fixture.fixture(), { outsideScope: true, continuations: [continuation()] });
  assertBlocked(assess(excluded), /policy|scope/i);
  assertBlocked(assess(revise(approved, findings.F01)), /authority|delegation/i);
  assertBlocked(assess(revise(approved, findings.F02)), /claim|proposition/i);
});

test('continuation cannot override new non-waivable requirements or changed review permissions', () => {
  const changedPermission = revisedPolicy(fixture.fixture(), {
    allowsConditionalReview: true, continuations: [continuation()],
  });
  assertBlocked(assess(changedPermission), /policy|condition/i);
  const approved = revisedPolicy(fixture.fixture(), { continuations: [continuation()] });
  const obligation = approved.obligations.find(item => item.id === 'A-2-O1');
  const newDuty = domain.append(approved, 'obligations', row('approval-does-not-waive-duty', {
    ...obligation, id: 'approval-does-not-waive-duty', requirementRef: ref('planning'), claimRefs: [ref('A-land')],
    nonWaivable: true, rationale: 'This additional fictional duty requires independent evidence.',
  }));
  assert.ok(!favourable.has(assess(newDuty).status));
});

test('a substantive change to the recorded authority scope needs an exact current authority basis', () => {
  const graph = fixture.fixture();
  const sponsor = graph.roles.find(role => role.id === 'sponsor');
  const changed = revise(graph, { collection: 'roles', id: 'sponsor',
    changes: { authority: { ...sponsor.authority, scope: 'Another named site and investigation scope only' } },
    reason: 'Fictional authority scope has changed even though profile IDs were retained' });
  assertBlocked(assess(changed), /authority|delegation|scope/i);
});

test('explicitly reissuing the action and proving its revised proposition restores a current supported basis', () => {
  let graph = revise(fixture.fixture(), findings.F02);
  graph = revise(graph, { collection: 'actions', id: 'A-2',
    changes: { purpose: 'Evaluate the revised investigation plan' }, reason: 'Fictional revised enquiry plan' });
  graph = revise(graph, { collection: 'obligations', id: 'A-2-O1',
    changes: { actionRef: ref('A-2', 'r2'), claimRefs: [ref('A-plan', 'r2')] },
    reason: 'The action pins the new exact proposition' });
  fixture.newEvidence(graph, 'A-PLAN-r2', 'A', 'documentary_statement',
    'The fictional revised investigation plan identifies the new delivery questions and assigned actors.',
    'Evidence for the revised enquiry proposition only.');
  fixture.attach(graph, 'A-plan', 'A-PLAN-r2', 'supports', { claimRef: ref('A-plan', 'r2') });
  assertBlocked(assess(graph), /action|scope|successor/i);
  const current = assess(graph, ref('A-2', 'r2'));
  assert.equal(current.status, expected.baseline_expectation);
  assert.deepEqual(current.obligations[0].claims[0].claimRef, ref('A-plan', 'r2'));
});

test('requesting an earlier engine version does not switch the current assessment path into replay', () => {
  const graph = domain.evaluationGraph(domain.validate(revise(fixture.fixture(), findings.F01), projectId), runtime);
  const current = policy.assess(graph, originalAction, { asOf, policyVersion: original.policy_version });
  assertBlocked(current, /authority|delegation/i);
});

test('an assessment recorded under v1 after a dependency revision still reproduces that original pinned conclusion', () => {
  const graph = Object.values(findings).reduce((state, finding) => revise(state, finding), fixture.fixture());
  const captured = clone(original.assessment);
  captured.snapshot.graph = domain.evaluationGraph(graph, runtime);
  const result = policy.replay(captured.snapshot.graph, captured.actionRef, {
    asOf: captured.assessedOn, policyVersion: original.policy_version,
  });
  assert.deepEqual(result, captured.snapshot.result);
  graph.assessments.push(captured);
  assert.doesNotThrow(() => domain.validate(graph, projectId));
  assert.ok(!favourable.has(assess(graph).status));
  assert.equal(createHash('sha256').update(report.render({ assessment: captured })).digest('hex'), original.historical_html_sha256);
});

test('invalid policy continuation references are rejected rather than treated as approval', () => {
  assert.throws(() => revisedPolicy(fixture.fixture(), {
    continuations: [continuation({ authorityRef: ref('sponsor', 'unavailable') })],
  }), /unresolved exact roles reference/i);
  assert.throws(() => revisedPolicy(fixture.fixture(), {
    continuations: [continuation({ policyRef: ref('policy-A6') })],
  }), /earlier revision of the same policy/i);
});
