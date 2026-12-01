'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const Framework = require('../src/product/evidence-framework.js');

function context() {
  return {
    project: {
      project_id: 'fictional-project',
      selected_cells: {A: 'JNS-00003', B: null},
      identity: {category: 'colocation', development_type: 'new_development', commissioning_year: 2030},
      electrical: {requested_grid_connection_mw: 42}, water: {peak_daily_supply_m3: 50},
      cooling: {system_type: 'air'}, telecom: {minimum_carrier_count: 2}, land: {required_area_ha: 8},
    },
    evidence: {
      sources: {
        grid: {sha256: 'fictional-grid-1', version: 'first'},
        products: [{product_id: 'riverine_rp50', label: 'Riverine RP50', source_sha256: 'fictional-flood-1'}],
        phase2b: {run_id: 'fictional-run-1'},
      },
      matrix: [
        {slot: 'A', domain: 'electricity', requirement: 'Electricity and utility connection',
          status: 'further_verification_required', finding: 'Grid headroom unknown', evidence: ['Substation 0 km away']},
        {slot: 'A', domain: 'water', requirement: 'Water supply',
          status: 'missing_evidence', finding: 'Provider evidence unavailable', evidence: []},
        {slot: 'A', domain: 'flood', requirement: 'Riverine RP50 historical modelled flood context',
          status: 'supported_conditional_finding', finding: 'Supported part has modelled zero', evidence: ['Mean depth 0 m']},
      ],
    },
    register: {tasks: [{task_id: 'electricity-enquiry', scope: 'A', linked_cell_id: 'JNS-00003',
      domain: 'electricity', enquiry_status: 'closed', evidence_status: 'reviewed_supporting_documentation',
      requirement_key: 'operator.v1/electricity'}]},
    settings: {...Framework.blankSettings(), targets: {A: {cellId: 'JNS-00003', reference: 'FICTIONAL parcel 91'}}},
  };
}

function add(input, patch = {}) {
  input.settings = Framework.recordFinding(input, {
    id: 'finding-' + (input.settings.findings.length + 1), requirementId: 'electricity', scope: 'A',
    classification: 'externally_verified', outcome: 'satisfied', reviewState: 'reviewed', verificationStatus: 'verified',
    source: 'Fictional utility letter example 91', sourceDate: '2026-10-24', recordedAt: '2026-11-02',
    reviewer: 'Fictional reviewer, utility engineer', spatialScope: 'FICTIONAL parcel 91', basis: 'Example only',
    integrity: 'Letter reference checked', credibility: 'Fictional utility for the site',
    completeness: 'Scope covers the required load and timing', relevance: 'Same parcel and requirements',
    ...patch,
  });
}

const conclusion = (input, id, scope = 'A') => Framework.assess(input).alternatives
  .find(item => item.scope === scope)?.requirements.find(item => item.id === id);

test('physical proximity, a historical modelled zero and a closed enquiry leave feasibility unresolved', () => {
  const input = context();
  const electricity = conclusion(input, 'electricity');
  assert.equal(electricity.state, 'further_specialist_verification_required');
  assert.equal(electricity.publicEvidence[0].classification, 'spatial_proxy');
  assert.deepEqual(electricity.enquiryIds, ['electricity-enquiry']);
  assert.equal(electricity.suggestion.scope, 'A');
  assert.equal(conclusion(input, 'water').state, 'unknown');
  assert.equal(conclusion(input, 'flood').state, 'further_specialist_verification_required');
  assert.equal(conclusion(input, 'flood').publicEvidence[0].sourceProduct, 'riverine_rp50');
  assert.equal(Framework.assess(input).status, 'investigation_can_be_prepared');
});

test('formal review respects the current parcel and each critical finding', () => {
  const input = context();
  input.settings.stage = 'formal_review';
  assert.equal(Framework.assess(input).status, 'evidence_needed');
  add(input, {outcome: 'not_satisfied', linkedEnquiryId: 'electricity-enquiry'});
  assert.equal(conclusion(input, 'electricity').state, 'not_satisfied');
  assert.equal(Framework.assess(input).status, 'critical_constraint_not_met');
  input.settings.stage = 'engineering';
  assert.equal(Framework.assess(input).status, 'investigation_can_be_prepared');
  input.settings.stage = 'external_commitment';
  assert.equal(Framework.assess(input).status, 'external_decision');
});

test('formal review uses action requirements and reserves human judgement even after qualifying documentation', () => {
  const input = context();
  input.settings.stage = 'formal_review';
  const atReview = Framework.assess(input).requiredEvidence.map(item => item.id);
  atReview.forEach(requirementId => add(input, {requirementId, outcome: requirementId === 'water' ? 'not_applicable' : 'satisfied'}));
  assert.equal(conclusion(input, 'water').state, 'not_applicable');
  assert.equal(Framework.assess(input).status, 'eligible_for_human_review');
  assert.match(Framework.assess(input).humanReview, /qualified analyst/);
  input.settings.stage = 'engineering';
  assert.equal(conclusion(input, 'commercial'), undefined);
  input.settings.additionalRequirements = ['commercial'];
  assert.equal(conclusion(input, 'commercial').state, 'satisfied');
});

test('competing scoped conclusions, explicit replacements and conditional conclusions remain distinct', () => {
  const input = context();
  add(input);
  add(input, {outcome: 'conditional'});
  assert.equal(conclusion(input, 'electricity').state, 'conflicting_evidence');
  add(input, {outcome: 'satisfied', supersedes: 'finding-2'});
  assert.equal(conclusion(input, 'electricity').state, 'satisfied');
  assert.equal(conclusion(input, 'electricity').findings.find(item => item.id === 'finding-2').superseded, true);
  add(input, {requirementId: 'land', outcome: 'conditional'});
  assert.equal(conclusion(input, 'land').state, 'conditional');
  assert.throws(() => add(input, {requirementId: 'water', supersedes: 'finding-1'}), /exact parcel and requirement/);
  assert.throws(() => add(input, {supersedes: 'finding-2'}), /one current finding/);
});

test('review and a source checksum cannot qualify a contextual record or an incomplete external record', () => {
  const input = context();
  add(input, {classification: 'modelled_estimate', outcome: 'satisfied', integrity: 'Checksum matched'});
  add(input, {reviewState: 'under_review'});
  add(input, {reviewer: ''});
  add(input, {credibility: ''});
  add(input, {completeness: ''});
  add(input, {relevance: ''});
  assert.ok(conclusion(input, 'electricity').findings.every(item => !item.qualifies));
  assert.equal(conclusion(input, 'electricity').state, 'further_specialist_verification_required');
  add(input, {classification: 'conflicting', reviewState: 'unreviewed', verificationStatus: 'unverified'});
  assert.equal(conclusion(input, 'electricity').state, 'conflicting_evidence');
});

test('requirements, dataset identity and target changes invalidate the appropriate findings', () => {
  const input = context();
  add(input);
  add(input, {requirementId: 'flood'});
  add(input, {requirementId: 'water'});
  input.project.electrical.requested_grid_connection_mw = 55;
  assert.equal(conclusion(input, 'electricity').findings[0].stale, true);
  assert.equal(conclusion(input, 'water').findings[0].stale, true);
  assert.equal(conclusion(input, 'flood').state, 'satisfied');
  input.evidence.sources.products[0].source_sha256 = 'fictional-flood-2';
  assert.equal(conclusion(input, 'flood').findings[0].stale, true);
  input.settings.targets.A.reference = 'FICTIONAL parcel 4';
  assert.equal(conclusion(input, 'electricity').findings[0].qualifies, false);
  input.project.selected_cells.A = 'JNS-00004';
  input.settings.stage = 'formal_review';
  assert.equal(Framework.assess(input).status, 'scope_needed');
});

test('alternate location has its own parcel, evidence and enquiry scope', () => {
  const input = context();
  input.project.selected_cells.B = 'JNS-00009';
  input.settings.targets.B = {cellId: 'JNS-00009', reference: 'FICTIONAL parcel 92'};
  add(input);
  assert.equal(conclusion(input, 'electricity').state, 'satisfied');
  assert.equal(conclusion(input, 'electricity', 'B').state, 'unknown');
  assert.deepEqual(conclusion(input, 'electricity', 'B').enquiryIds, []);
  assert.throws(() => add(input, {scope: 'B', linkedEnquiryId: 'electricity-enquiry'}), /same area and requirement/);
});

test('historical information cannot satisfy a current constraint and missing context has an explicit state', () => {
  const input = context();
  add(input, {requirementId: 'water', classification: 'historical'});
  assert.equal(conclusion(input, 'water').state, 'unknown');
  assert.equal(conclusion(input, 'water').findings[0].historical, true);
  assert.equal(Framework.assess().status, 'project_needed');
  input.project.selected_cells.A = null;
  assert.throws(() => add(input), /Select a screening area/);
});

test('settings validate imports and round-trip findings while rejecting dates and dangerous selectors', () => {
  const input = context();
  assert.throws(() => add(input, {sourceDate: '2026-02-30'}), /calendar date/);
  assert.throws(() => add(input, {sourceDate: '2027-01-01'}), /consistent/);
  assert.throws(() => add(input, {requirementId: '__proto__'}), /exact parcel/);
  assert.throws(() => Framework.validateSettings({...input.settings, stage: 'constructor'}), /Invalid/);
  assert.throws(() => Framework.validateSettings({...input.settings, additionalRequirements: ['water', 'water']}), /Invalid/);
  add(input);
  assert.deepEqual(Framework.validateSettings(JSON.parse(JSON.stringify(input.settings))), input.settings);
});

test('field-level reassessment links affected requirements and enquiries and preserves the saved judgement', () => {
  const input = context();
  add(input);
  const record = {
    lifecycle: 'finalised', scope: 'A', project_id: input.project.project_id, assessment_id: 'fictional-assessment', revision: 2,
    snapshot: {
      project_input: structuredClone(input.project), selected_cells: {A: 'JNS-00003', B: null},
      source_context_json: JSON.stringify(input.evidence.sources), captured_at: '2026-11-02T10:00:00Z',
      analyst_decision: {disposition: 'hold_pending_evidence', rationale: 'Fictional saved judgement'},
    },
  };
  assert.equal(Framework.compareAssessment({...input, record}).requiresReassessment, false);
  input.project.electrical.requested_grid_connection_mw = 60;
  input.evidence.sources.phase2b.run_id = 'fictional-run-2';
  const delta = Framework.compareAssessment({...input, record});
  assert.equal(delta.requiresReassessment, true);
  assert.deepEqual(delta.asAssessed, {disposition: 'hold_pending_evidence',
    rationale: 'Fictional saved judgement', recordedAt: '2026-11-02T10:00:00Z'});
  const demand = delta.changes.find(item => item.field === 'electrical.requested_grid_connection_mw');
  assert.deepEqual([demand.previous, demand.current], [42, 60]);
  assert.deepEqual(demand.affectedEnquiryIds, ['electricity-enquiry']);
  assert.ok(delta.changes.some(item => item.field === 'sources.flood'));
  assert.deepEqual(delta.currentFindings, [{id: 'finding-1', scope: 'A', requirement: 'electricity'}]);
});

test('lack of evidence for one alternative cannot become a conclusion for the other', () => {
  const input = context();
  input.settings.stage = 'formal_review';
  input.project.selected_cells.B = 'JNS-00009';
  add(input, {outcome: 'not_satisfied'});
  const result = Framework.assess(input);
  assert.equal(result.status, 'alternatives_require_separate_review');
  assert.deepEqual(result.alternatives.map(item => [item.scope, item.status]), [
    ['A', 'critical_constraint_not_met'], ['B', 'scope_needed'],
  ]);
});

test('a changed linked enquiry has a field-level delta without altering its earlier material', () => {
  const input = context();
  const oldTask = structuredClone(input.register.tasks[0]);
  const record = {
    lifecycle: 'finalised', scope: 'A', project_id: input.project.project_id, assessment_id: 'record',
    snapshot: {project_input: structuredClone(input.project), selected_cells: {A: 'JNS-00003'},
      tasks: [oldTask], analyst_decision: {rationale: 'Saved'}},
  };
  input.register.tasks[0].evidence_status = 'conflicting';
  const view = Framework.compareAssessment({...input, record});
  assert.equal(view.requiresReassessment, true);
  const change = view.changes.find(item => item.field.endsWith('.evidence_status'));
  assert.deepEqual([change.previous, change.current], ['reviewed_supporting_documentation', 'conflicting']);
  assert.deepEqual(change.affectedEnquiryIds, ['electricity-enquiry']);
});

test('foreign records and mismatched spatial selections are refused at the assessment boundary', () => {
  const input = context();
  input.evidence.project_id = 'different-project';
  assert.throws(() => Framework.assess(input), /current project and selected screening areas/);
  input.evidence.project_id = input.project.project_id;
  input.evidence.cells = {A: {cell_id: 'JNS-00007'}, B: null};
  assert.throws(() => add(input), /current project and selected screening areas/);
});
