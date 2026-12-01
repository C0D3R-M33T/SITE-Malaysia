'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const policy = require('../src/product/eatif-policy');
const profileConfig = require('../config/eatif-illustrative-profiles.v1.json');

const projectId = 'fictional-policy-project';
const asOf = '2026-11-26';
const revision = id => ({ id, revisionId: 'rev-1' });
const row = (id, fields = {}) => ({ ...revision(id), projectId, ...fields });
const reviewed = reason => ({ status: 'pass', reason });
const ref = value => ({ id: value.id, revisionId: value.revisionId });

function fixture(profileId = 'A6') {
  const alternative = row('plot', { precision: 'parcel' });
  const requirement = row('electricity', { specification: '120 MW deliverable by commissioning' });
  const claim = row('delivery', {
    kind: 'serviceability', proposition: 'Provider can deliver 120 MW by the commissioning date.',
    spatialScope: 'Fictional target parcel', temporalScope: 'Commissioning date',
    alternativeRef: ref(alternative),
    requirementLinks: [{ requirementRef: ref(requirement), part: 'timely capacity' }],
  });
  const owner = row('sponsor', {
    name: 'Fictional sponsor', roles: ['decision_owner', 'sponsor'],
    authority: { type: 'organisational', reference: 'Fictional board memo 7', scope: 'Local study', profileIds: [profileId] },
  });
  const reviewer = row('reviewer', { name: 'Fictional utility reviewer', roles: ['verifier'] });
  const rule = row('policy', { profileId, allowsAny: false, allowsConditionalReview: false });
  const action = row('action', {
    profileId, alternativeRef: ref(alternative), policyRef: ref(rule), authorityRef: ref(owner),
  });
  const obligation = row('o-delivery', {
    actionRef: ref(action), requirementRef: ref(requirement), claimRefs: [ref(claim)],
    criticality: 'mandatory', aggregation: 'all', applicability: 'applicable', nonWaivable: false,
    rationale: 'Capacity is critical for this contemplated action.',
    eligibleEvidenceTypes: ['documentary_statement'],
    requiredSpatialScope: 'Fictional target parcel', requiredTemporalScope: 'Commissioning date',
  });
  return {
    project: { id: projectId }, policies: [rule], roles: [owner, reviewer], alternatives: [alternative],
    actions: [action], requirements: [requirement], claims: [claim], obligations: [obligation],
    links: [], evidence: [], supersessions: [],
  };
}

function argument(graph, relationship, overrides = {}, evidenceOverrides = {}) {
  const id = graph.links.length + 1;
  const claim = graph.claims[0];
  const source = row('source-' + id, {
    type: 'documentary_statement', source: 'Fictional provider document ' + id, publisher: 'Fictional provider',
    sourceDate: '2026-10-20', observationPeriod: 'October 2026',
    alternativeRef: claim.alternativeRef, ...evidenceOverrides,
  });
  const link = row('argument-' + id, {
    claimRef: ref(claim), evidenceRef: ref(source), relationship,
    reviewerRef: ref(graph.roles[1]), reviewDate: '2026-11-20',
    qualifications: Object.fromEntries(policy.qualificationDimensions.map(key => [key, reviewed('Fictional compatibility review')])),
    policyEligibility: reviewed('This policy accepts dated relevant provider records'), adequacy: reviewed('Exact capacity and time scope'),
    rationale: 'The statement addresses the target parcel, capacity and commissioning date.', material: true,
    ...overrides,
  });
  graph.evidence.push(source);
  graph.links.push(link);
  return { source, link };
}

const authorityAssessment = graph => policy.assess(graph, ref(graph.actions[0]), { asOf });
const exactClaim = graph => policy.classifyClaim(graph, ref(graph.claims[0]), { asOf });

test('reviewed support for one exact claim permits review and creates no decision', () => {
  const graph = fixture();
  argument(graph, 'supports');
  const result = authorityAssessment(graph);
  assert.equal(result.status, 'evidential_basis_supported_for_review');
  assert.equal(result.obligations[0].claims[0].status, 'supported');
  assert.equal(result.humanDecisionRequired, true);
  assert.equal(result.authorisedDecision, null);
  assert.equal(result.obligations[0].claims[0].arguments[0].independentlyAuthenticated, false);
});

test('matching evidence and review are required to assess a precise claim', () => {
  const graph = fixture();
  const { link } = argument(graph, 'supports');
  assert.equal(exactClaim(graph).status, 'supported');
  link.qualifications.metric = { status: 'unknown', reason: 'No MW amount recorded' };
  assert.equal(exactClaim(graph).status, 'unresolved');
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
  link.qualifications.metric = reviewed('Unit matches');
  link.reviewerRef = ref(graph.roles[0]);
  assert.equal(exactClaim(graph).status, 'unresolved');
});

test('regional proxy can support a narrow map claim and leaves serviceability unresolved', () => {
  const graph = fixture();
  const { source, link } = argument(graph, 'supports', {}, { type: 'proxy' });
  const mapped = row('mapped-substation', {
    kind: 'mapped_observation', alternativeRef: graph.claims[0].alternativeRef,
    requirementLinks: [{ requirementRef: ref(graph.requirements[0]), part: 'mapped context only' }],
  });
  graph.claims.push(mapped);
  graph.links.push(row('map-link', { ...link, id: 'map-link', claimRef: ref(mapped), evidenceRef: ref(source) }));
  assert.equal(exactClaim(graph).status, 'unresolved');
  assert.equal(policy.classifyClaim(graph, ref(mapped), { asOf }).status, 'supported');
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
});

test('contrary evidence is retained without newest-source or score override', () => {
  const graph = fixture();
  const positive = argument(graph, 'supports');
  argument(graph, 'contradicts', {}, { sourceDate: '2026-11-19' });
  argument(graph, 'contextualises', {}, { type: 'historical_model' });
  graph.alternatives[0].regionalScore = 100;
  const result = authorityAssessment(graph);
  assert.equal(result.obligations[0].claims[0].status, 'conflicting');
  assert.equal(result.obligations[0].claims[0].arguments.length, 3);
  assert.equal(result.status, 'evidence_not_sufficient');
  graph.links = graph.links.filter(item => item.id !== positive.link.id);
  graph.verificationTasks = [{ progress: 'closed', linked: ref(graph.claims[0]) }];
  assert.equal(authorityAssessment(graph).status, 'incompatibility_identified');
});

test('qualified and material contrary sources that cannot decide the claim block positive support', () => {
  const graph = fixture();
  argument(graph, 'supports');
  argument(graph, 'contradicts', {
    policyEligibility: { status: 'fail', reason: 'Provider notice requires renewal before proving a limit' },
  });
  const result = exactClaim(graph);
  assert.equal(result.status, 'unresolved');
  assert.equal(result.arguments.length, 2);
  assert.ok(result.findings.some(finding => finding.code === 'unresolved_material_contrary'));
});

test('expired and superseded evidence stays visible as a stale basis', () => {
  const graph = fixture();
  const { source } = argument(graph, 'supports', {}, { expiresOn: '2026-11-25' });
  const replacement = row('new-revision', { source: 'Replacement' });
  graph.evidence.push(replacement);
  graph.supersessions.push(row('supersession', {
    evidenceRef: ref(source), replacementRef: ref(replacement),
    claimRefs: [ref(graph.claims[0])], reason: 'Fictional capacity notice revised', date: asOf,
  }));
  const result = exactClaim(graph);
  assert.equal(result.status, 'stale');
  assert.equal(result.arguments[0].supersession.id, 'supersession');
  assert.equal(result.arguments[0].eligible, false);
});

test('a recorded scoped change impact marks only the affected claim stale', () => {
  const graph = fixture();
  argument(graph, 'supports');
  graph.changeImpacts = [row('impact', {
    state: 'pending', claimRefs: [ref(graph.claims[0])], reason: '120 MW requirement after procurement revision',
  })];
  assert.equal(exactClaim(graph).status, 'stale');
  graph.changeImpacts[0].claimRefs[0] = { id: graph.claims[0].id, revisionId: 'rev-2' };
  assert.equal(exactClaim(graph).status, 'supported');
});

test('a material change flag from the operator graph supersedes the previous live outcome', () => {
  const graph = fixture();
  argument(graph, 'contradicts');
  graph.claims[0].stale = true;
  graph.claims[0].staleReason = 'The operator revised the demand assumption.';
  assert.equal(exactClaim(graph).status, 'stale');
  assert.equal(exactClaim(graph).arguments[0].relationship, 'contradicts');
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
});

test('invalid authority or dangling policy and empty obligations cannot yield a pass', () => {
  const graph = fixture();
  argument(graph, 'supports');
  graph.roles[0].authority.reference = '';
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
  graph.roles[0].authority.reference = 'Authority document';
  graph.policies[0].revisionId = 'revision-not-linked';
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
  graph.policies[0].revisionId = 'rev-1';
  graph.obligations.pop();
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
});

test('external commitment remains out of scope with parallel incompatibilities visible', () => {
  const graph = fixture('A7');
  argument(graph, 'contradicts');
  const result = authorityAssessment(graph);
  assert.equal(result.status, 'outside_scope_refer');
  assert.equal(result.statusVector.contradictedMandatory.length, 1);
  assert.equal(result.authorisedDecision, null);
  graph.roles[0].authority = null;
  const invalid = authorityAssessment(graph);
  assert.equal(invalid.status, 'not_assessable');
  assert.equal(invalid.statusVector.outsideScope, true);
});

test('ANY requires an explicitly approved independent route and preserves contrary subclaims', () => {
  const graph = fixture();
  argument(graph, 'supports');
  const route = row('alternate-connection', { ...graph.claims[0], id: 'alternate-connection' });
  const extra = argument(graph, 'contradicts', { claimRef: ref(route) });
  assert.ok(extra);
  graph.claims.push(route);
  graph.obligations[0].claimRefs.push(ref(route));
  assert.equal(authorityAssessment(graph).status, 'incompatibility_identified');
  graph.obligations[0].aggregation = 'any';
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
  graph.obligations[0].alternativeRouteRationale = 'The candidate can use either documented route independently.';
  graph.policies[0].allowsAny = true;
  const result = authorityAssessment(graph);
  assert.equal(result.status, 'evidential_basis_supported_for_review');
  assert.deepEqual(result.obligations[0].claims.map(claim => claim.status), ['supported', 'contradicted']);
  graph.obligations[0].claimRefs[1].revisionId = 'missing';
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
});

test('conditional review is bounded by the recorded authority, deadlines and protected duties', () => {
  const graph = fixture();
  const condition = {
    description: 'Reinforce the network by the stated date', satisfied: false, ownerRef: ref(graph.roles[0]),
    deadline: '2027-02-08', exposure: 'Desk review only', stopTrigger: 'Defer until the revised supply statement arrives',
  };
  argument(graph, 'supports', { conditions: [condition] });
  assert.equal(exactClaim(graph).status, 'conditional');
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
  graph.policies[0].allowsConditionalReview = true;
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
  graph.roles[0].authority.allowsConditionalReview = true;
  assert.equal(authorityAssessment(graph).status, 'conditional_review_only');
  condition.legalOrSafety = true;
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
  condition.legalOrSafety = false;
  condition.deadline = '2026-11-25';
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
});

test('a condition requires an applicable evidence and review record before it can be treated as met', () => {
  const graph = fixture();
  const condition = { description: 'Confirm reinforcement', satisfied: true };
  const { source } = argument(graph, 'supports', { conditions: [condition] });
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
  Object.assign(condition, { evidenceRef: ref(source), reviewerRef: ref(graph.roles[1]),
    reviewDate: '2026-11-25', verificationRationale: 'Fictional provider records the reinforcement completion.' });
  assert.equal(authorityAssessment(graph).status, 'evidential_basis_supported_for_review');
});

test('not applicable is a justified obligation review and cannot remove every mandatory duty', () => {
  const graph = fixture();
  const disposition = { reviewerRef: ref(graph.roles[1]), reason: 'Documented scope exclusion', date: asOf };
  graph.obligations[0].applicability = 'not_applicable';
  graph.obligations[0].applicabilityReview = disposition;
  let result = authorityAssessment(graph);
  assert.equal(result.obligations[0].status, 'not_applicable');
  assert.equal(result.status, 'not_assessable');
  graph.requirements[0].legalOrSafety = true;
  result = authorityAssessment(graph);
  assert.equal(result.obligations[0].status, 'unresolved');
  assert.equal(result.status, 'not_assessable');
});

test('cross-project and cross-alternative records cannot establish action readiness', () => {
  const graph = fixture();
  const alternative = row('adjacent-site');
  graph.alternatives.push(alternative);
  const { source } = argument(graph, 'supports', {}, { alternativeRef: ref(alternative) });
  assert.equal(exactClaim(graph).status, 'unresolved');
  source.projectId = 'another-project';
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
});

test('obligation lineage selects one exact active revision independent of array order', () => {
  const graph = fixture();
  argument(graph, 'supports');
  const first = graph.obligations[0];
  const next = { ...first, revisionId: 'rev-2', eligibleEvidenceTypes: ['documentary_statement'] };
  graph.obligations.push(next);
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
  next.previousRef = ref(first);
  graph.obligations.reverse();
  const result = authorityAssessment(graph);
  assert.equal(result.status, 'evidential_basis_supported_for_review');
  assert.equal(result.obligations[0].obligationRef.revisionId, 'rev-2');
  delete next.requiredSpatialScope;
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
});

test('an unresolved dependency blocks even a documented bounded conditional route', () => {
  const graph = fixture();
  graph.roles[0].authority.allowsConditionalReview = true;
  graph.policies[0].allowsConditionalReview = true;
  argument(graph, 'supports', { conditions: [{
    description: 'Obtain a revised supply notice', satisfied: false, ownerRef: ref(graph.roles[0]),
    deadline: '2027-03-01', exposure: 'Desk review only', stopTrigger: 'Stop without confirmation',
  }] });
  const prerequisiteClaim = { ...graph.claims[0], id: 'prerequisite' };
  graph.claims.push(prerequisiteClaim);
  const prerequisite = { ...graph.obligations[0], id: 'prerequisite-check',
    claimRefs: [ref(prerequisiteClaim)], criticality: 'preference' };
  graph.obligations.push(prerequisite);
  assert.equal(authorityAssessment(graph).status, 'conditional_review_only');
  graph.obligations[0].dependencies = [ref(prerequisite)];
  const result = authorityAssessment(graph);
  assert.equal(result.status, 'evidence_not_sufficient');
  assert.equal(result.obligations[0].beforeDependencies, 'conditional');
  assert.equal(result.obligations[0].status, 'unresolved');
});

test('the portable provisional profile configuration matches executable identities', () => {
  assert.equal(profileConfig.policyVersion, policy.version);
  assert.deepEqual(profileConfig.profiles, policy.profiles);
  assert.deepEqual(profileConfig.qualificationDimensions, policy.qualificationDimensions);
  assert.deepEqual(policy.profiles.map(item => item.id), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']);
});

test('distinct arguments persist while only the current revision of each argument enters a live assessment', () => {
  const graph = fixture();
  const { link: old } = argument(graph, 'supports');
  const { link: independent } = argument(graph, 'contextualises');
  const historical = structuredClone(graph);
  const successor = { ...old, revisionId: 'rev-2', previousRef: ref(old), relationship: 'contradicts' };
  graph.links.push(successor);
  graph.links.reverse();
  const result = exactClaim(graph);
  assert.equal(result.status, 'contradicted');
  assert.deepEqual(result.arguments.map(item => item.linkRef), [ref(successor), ref(independent)]);
  assert.equal(exactClaim(historical).status, 'supported');
  successor.previousRef = null;
  const malformed = exactClaim(graph);
  assert.equal(malformed.status, 'unresolved');
  assert.equal(malformed.invalid, true);
  assert.equal(authorityAssessment(graph).status, 'not_assessable');
});

test('evidence for an exact proposition must also fit the obligation’s temporal and spatial scope', () => {
  const graph = fixture();
  argument(graph, 'supports');
  graph.obligations[0].requiredTemporalScope = 'Commissioning through the full service period';
  const unresolved = authorityAssessment(graph);
  assert.equal(unresolved.status, 'evidence_not_sufficient');
  assert.equal(unresolved.obligations[0].claims[0].propositionStatus, 'supported');
  assert.equal(unresolved.obligations[0].claims[0].obligationScope.temporal, false);
  graph.obligations[0].claimScopeReviews = [{
    claimRef: ref(graph.claims[0]), temporal: reviewed('Fictional contract extends commissioning evidence to the required period.'),
    reviewerRef: ref(graph.roles[1]), reviewDate: '2026-11-25',
  }];
  assert.equal(authorityAssessment(graph).status, 'evidential_basis_supported_for_review');
  graph.obligations[0].claimScopeReviews[0].reviewDate = '2026-11-27';
  assert.equal(authorityAssessment(graph).status, 'evidence_not_sufficient');
});

test('an expired contrary basis remains stale and a new favourable argument cannot silently dispose of it', () => {
  const graph = fixture();
  argument(graph, 'contradicts', {}, { expiresOn: '2026-11-25' });
  assert.equal(exactClaim(graph).status, 'stale');
  argument(graph, 'supports');
  const result = exactClaim(graph);
  assert.equal(result.status, 'unresolved');
  assert.equal(result.arguments.length, 2);
  assert.equal(result.arguments[0].stale, true);
});
