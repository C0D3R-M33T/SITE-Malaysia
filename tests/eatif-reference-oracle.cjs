'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { projectId, asOf, dateRecorded, runtime, fixture, ref, row, newEvidence, attach, addAction } =
  require('./eatif-fictional-fixture.cjs');
const domain = require('../src/product/eatif-domain');
const policy = require('../src/product/eatif-policy');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'EATIF_FRAMEWORK_ALIGNMENT_RELEASE', 'oracle');
const expectedFile = path.join(out, 'expected-oracle-results.json');
const output = process.argv[3] ? path.resolve(process.argv[3]) : out;
const exactSourcePath = process.argv[2] ? path.resolve(process.argv[2]) :
  path.resolve(root, 'EATIF_Framework_Specification_and_Theoretical_Development_Report_v0.1.docx');
const expectedBytes = fs.readFileSync(expectedFile);
const expected = JSON.parse(expectedBytes);
const sha = data => createHash('sha256').update(data).digest('hex');
const readFileSha = name => sha(fs.readFileSync(path.resolve(root, name)));
const authorityVerified = fs.existsSync(exactSourcePath)
  ? readFileSha(exactSourcePath) === expected.authority_sha256
  : null;
if (authorityVerified === false || (process.argv[2] && authorityVerified !== true)) {
  throw new Error('The supplied normative specification is missing or its SHA-256 does not match.');
}
const graph = fixture();
const checks = [];
const scenarios = graph => JSON.parse(JSON.stringify(graph));
const result = (graph, id, revision) => policy.assess(graph, ref(id, revision), { asOf });
const claim = (graph, id, revision) => policy.classifyClaim(graph, ref(id, revision), { asOf });
function compare(id, observed) {
  if (!Object.hasOwn(expected.cases, id)) throw new Error('Unregistered check ' + id);
  const want = expected.cases[id];
  checks.push({ id, expected: want, observed, status: Object.is(observed, want) ? 'PASS' : 'FAIL' });
}
function reject(input) {
  try { domain.validate(input, projectId); return false; } catch { return true; }
}
function record(graph, id, action, activeRuntime = runtime, predecessorRef = null) {
  return domain.finalise(graph, {
    record: row(id, { predecessorRef }), actionRef: ref(...action), reviewerRef: ref('verifier'),
    recommendation: 'Fictional reviewer recommendation to examine the recorded evidence.',
    rationale: 'Record the current evidential basis of this fictional configuration.',
    runtime: activeRuntime, evaluate: policy.assess,
    recordedAt: predecessorRef ? '2026-11-26T09:00:00+08:00' : dateRecorded, asOf,
  });
}

domain.validate(graph, projectId);
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'fictional-rcea-cases.json'), 'utf8')), graph);
for (const slot of ['A', 'B']) {
  for (const kind of ['mapped', 'power', 'water', 'land', 'flood']) {
    const claimName = kind === 'mapped' ? 'map' : kind;
    compare(slot + '-' + kind, claim(graph, slot + '-' + claimName).status);
  }
  compare(slot + '-preliminary', result(graph, slot + '-2').status);
  compare(slot + '-consequential', result(graph, slot + '-6').status);
}

const initial = record(graph, 'assessment-C-initial', ['C-6']);
const initialBytes = domain.canonical(initial.assessments[0]);
compare('C-initial', initial.assessments[0].snapshot.result.obligations[0].claims[0].status);

const closed = scenarios(initial);
closed.tasks.push({ ...closed.tasks[0], revisionId: 'r2', previousRef: ref('grid-verification'), changeReason: 'Fictional closure control',
  progress: 'closed', reviewResult: 'No change in scope or evidence' });
compare('C-closed-without-resolution', claim(domain.validate(closed), 'C-power').status);

const revised = scenarios(closed);
newEvidence(revised, 'C-03', 'C', 'documentary_statement', 'Fictional competent utility review confirms an 80 MW limit',
  'Scoped limit for the proposed date and configuration');
attach(revised, 'C-power', 'C-03', 'contradicts');
for (const id of ['C-01', 'C-02']) {
  revised.supersessions.push(row('replace-' + id, {
    evidenceRef: ref(id), replacementRef: ref('C-03'), date: asOf,
    reason: 'Confirmed limit replaces earlier statements for this exact claim.', claimRefs: [ref('C-power')],
  }));
}
domain.validate(revised);
compare('C-confirmed-limit', claim(revised, 'C-power').status);
compare('C-120-review', result(revised, 'C-6').status);

const requirement1 = revised.requirements.find(row => row.id === 'grid-c');
const claim1 = revised.claims.find(row => row.id === 'C-power');
const action1 = revised.actions.find(row => row.id === 'C-6');
const obligation1 = revised.obligations.find(row => row.id === 'C-6-O1');
const transition = { revisionId: 'r2', changeReason: 'Fictional phased 80 MW proposal' };
revised.requirements.push({ ...requirement1, ...transition, previousRef: ref('grid-c'), condition: 80, effectiveDate: asOf });
revised.claims.push({ ...claim1, ...transition, previousRef: ref('C-power'), requirementLinks: [
  { requirementRef: ref('grid-c', 'r2'), part: 'Revised phased capacity' },
], proposition: 'Grid provider can deliver the proposed 80 MW phase for the stated date and parcel' });
attach(revised, 'C-power', 'C-03', 'supports', { id: 'C-phase-argument-C-03', claimRef: ref('C-power', 'r2') });
revised.actions.push({ ...action1, ...transition, previousRef: ref('C-6') });
revised.obligations.push({ ...obligation1, ...transition, previousRef: ref('C-6-O1'), actionRef: ref('C-6', 'r2'),
  requirementRef: ref('grid-c', 'r2'), claimRefs: [ref('C-power', 'r2')] });
const phaseRuntime = { ...runtime, operator: { electrical: { requested_grid_connection_mw: 80 } } };
const final = record(revised, 'assessment-C-phase', ['C-6', 'r2'], phaseRuntime, ref('assessment-C-initial'));
compare('C-80-successor', final.assessments[1].snapshot.result.obligations[0].claims[0].status);
compare('C-80-review', final.assessments[1].snapshot.result.status);
compare('C-historical-unchanged', domain.canonical(final.assessments[0]) === initialBytes);
const impact = domain.changeImpact(final, final.assessments[0], phaseRuntime, asOf);
compare('C-impact-reports-before-after', impact.requiresReassessment && impact.affectedClaimIds.includes('C-power') &&
  impact.changes.some(change => change.dependency === 'requirements/grid-c' && change.before.condition === 120 && change.after.condition === 80));
compare('recorded-supersession-preserves-conflict-history', final.assessments[0].snapshot.graph.supersessions.length === 0 &&
  final.assessments[0].snapshot.result.obligations[0].claims[0].arguments.length === 2);

const reversedRanking = scenarios(graph);
reversedRanking.alternatives[0].regionalScore = 'Scenario rank moved down';
reversedRanking.alternatives[1].regionalScore = 'Scenario rank moved up';
compare('rank-independent', ['A-2','A-6','B-2','B-6'].every(id => domain.canonical(result(reversedRanking,id)) === domain.canonical(result(graph,id))));

for (const [id, mutate] of [
  ['missing-policy', candidate => candidate.actions.find(row => row.id === 'A-2').policyRef = null],
  ['missing-authority', candidate => candidate.actions.find(row => row.id === 'A-2').authorityRef = null],
  ['empty-mandatory', candidate => candidate.obligations = candidate.obligations.filter(row => row.actionRef.id !== 'A-2')],
]) {
  const candidate = scenarios(graph);
  mutate(candidate);
  compare(id, result(candidate, 'A-2').status);
}

const external = scenarios(final);
addAction(external, 'C-7', 'C', 'A7', [['C-power', 'grid-c']]);
const outside = result(domain.validate(external), 'C-7');
compare('external-request', outside.status);
compare('external-retains-incompatibility', outside.statusVector.contradictedMandatory.length === 1);
compare('no-auto-authorisation', !external.decisions.length &&
  [outside, ...final.assessments.map(item => item.snapshot.result)].every(item => item.authorisedDecision === null && item.humanDecisionRequired));

function removeContrary() {
  const candidate = scenarios(graph);
  candidate.links = candidate.links.filter(row => row.evidenceRef.id !== 'C-02');
  return candidate;
}
for (const [name, property, value] of [
  ['scope-mismatch', 'alternativeRef', ref('B')],
  ['temporal-eligibility-mismatch', 'effectiveFrom', '2026-11-27'],
  ['expired-support', 'expiresOn', '2026-11-25'],
]) {
  const candidate = removeContrary();
  candidate.evidence.find(row => row.id === 'C-01')[property] = value;
  compare(name, claim(candidate, 'C-power').status);
}

const contrary = scenarios(graph);
contrary.links.find(row => row.evidenceRef.id === 'C-02').policyEligibility = {
  status: 'fail', reason: 'Fictional evidence requires reviewer clarification before deciding capacity',
};
compare('retained-ineligible-contrary', claim(domain.validate(contrary), 'C-power').status);

const alternativeRoute = scenarios(graph);
alternativeRoute.claims.push({ ...claim1, id: 'C-backup-claim', proposition: 'Independent route delivers 120 MW by commissioning' });
newEvidence(alternativeRoute, 'C-BACKUP', 'C', 'documentary_statement', 'Fictional independent provider route meets the scoped threshold', 'Fictional standalone test route');
attach(alternativeRoute, 'C-backup-claim', 'C-BACKUP', 'supports');
const routeObligation = alternativeRoute.obligations.find(row => row.id === 'C-6-O1');
routeObligation.claimRefs.push(ref('C-backup-claim'));
compare('all-with-conflict', result(domain.validate(alternativeRoute), 'C-6').status);
routeObligation.aggregation = 'any';
routeObligation.alternativeRouteRationale = 'Either independently verified route fulfils the same fictional capacity.';
compare('any-without-permission', result(domain.validate(alternativeRoute), 'C-6').status);
alternativeRoute.policies.find(row => row.profileId === 'A6').allowsAny = true;
compare('explicit-any', result(domain.validate(alternativeRoute), 'C-6').status);

const waivable = scenarios(graph);
const separate = waivable.obligations.find(row => row.id === 'C-6-O1');
const supplemental = { ...separate, id: 'C-6-O2', applicability: 'not_applicable', applicabilityReview: {
  reviewerRef: ref('verifier'), reason: 'This duplicate contingency is outside the current fictional investigation action.', date: asOf,
} };
waivable.obligations.push(supplemental);
compare('not-applicable-reviewed', result(domain.validate(waivable), 'C-6').obligations.find(item => item.obligationRef.id === supplemental.id).status);
supplemental.nonWaivable = true;
compare('protected-duty-waiver', result(waivable, 'C-6').status);

const conditional = scenarios(graph);
addAction(conditional, 'B-bounded', 'B', 'A6', [['B-power', 'grid']]);
conditional.policies.find(row => row.profileId === 'A6').allowsConditionalReview = true;
conditional.roles[0].authority.allowsConditionalReview = true;
compare('bounded-conditional', result(domain.validate(conditional), 'B-bounded').status);
conditional.links.find(row => row.evidenceRef.id === 'B-POWER').conditions[0].stopTrigger = '';
compare('unbounded-conditional', result(conditional, 'B-bounded').status);

const bWater = scenarios(graph);
addAction(bWater, 'B-water-only', 'B', 'A6', [['B-water', 'water']]);
compare('candidate-b-passes-for-its-own-water-only', result(domain.validate(bWater), 'B-water-only').status);

for (const [id, source, mutate] of [
  ['cross-project-import-rejected', graph, candidate => candidate.evidence[0].projectId = 'another-project'],
  ['duplicate-revision-rejected', graph, candidate => candidate.claims.push(candidate.claims[0])],
  ['dangling-revision-rejected', graph, candidate => candidate.claims[0].requirementLinks[0].requirementRef.revisionId = 'missing'],
  ['snapshot-context-mismatch-rejected', final, candidate => candidate.assessments[0].snapshot.graph.actions.find(row => row.id === 'C-6').purpose = 'Altered'],
]) {
  const candidate = scenarios(source);
  mutate(candidate);
  compare(id, reject(candidate));
}

assert.deepEqual(new Set(checks.map(check => check.id)), new Set(Object.keys(expected.cases)));
const failed = checks.filter(check => check.status === 'FAIL');
const report = {
  schema_version: 'site.eatif.independent-oracle-results.v1',
  status: failed.length ? 'FAIL' : 'PASS', cases: checks.length, failed: failed.length,
  specification_sha256: expected.authority_sha256,
  specification_locally_verified: authorityVerified,
  expected_sha256: sha(expectedBytes), fixture_sha256: sha(fs.readFileSync(path.join(out, 'fictional-rcea-cases.json'))),
  domain_sha256: readFileSha('src/product/eatif-domain.js'), policy_sha256: readFileSha('src/product/eatif-policy.js'),
  executed_at_utc: new Date().toISOString(),
  method: 'Expected table fixed separately from code. Production policy and domain are used only for observations, validation and captured historical state.',
  checks,
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'observed-oracle-results.json'), JSON.stringify(report, null, 2) + '\n');
fs.writeFileSync(path.join(output, 'fictional-case-c-revision.json'), JSON.stringify(final, null, 2) + '\n');
console.log(JSON.stringify({ cases: checks.length, failed, status: report.status }, null, 2));
process.exitCode = failed.length ? 1 : 0;
