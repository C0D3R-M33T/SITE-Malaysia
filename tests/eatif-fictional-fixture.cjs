'use strict';

// Synthetic records derived from EATIF §9. This fixture builder does not use the policy or domain implementation.
const projectId = 'fictional-eatif-worked-cases';
const version = 'site.eatif.rcea-project.v1';
const asOf = '2026-11-26';
const dateRecorded = '2026-11-26T08:00:00+08:00';
const runtime = {
  software: '2.1.1-alpha.1',
  model: 'MCDA 1.1',
  dataset: 'fictional-worked-case-statements-no-geodata',
  policy: 'site.eatif.policy.provisional.v1',
  operator: { electrical: { requested_grid_connection_mw: 120 } },
};
const ref = (id, revisionId = 'r1') => ({ id, revisionId });
const bind = row => ref(row.id, row.revisionId);
const row = (id, values = {}, revisionId) => ({ ...ref(id, revisionId), projectId, ...values });
const reviewed = reason => ({ status: 'pass', reason });
const checks = [
  'authority', 'provenance', 'currency', 'geographic', 'project', 'metric',
  'method', 'completeness', 'relevance', 'review', 'rights',
];
const allTypes = ['direct_observation', 'documentary_statement', 'model_estimate', 'proxy',
  'assumption', 'user_requirement', 'external_review_assertion'];

function fixture() {
  const graph = {
    schemaVersion: version,
    project: { id: projectId, name: 'Fictional EATIF worked cases', objectives: 'Investigate fictional capacity and next actions',
      sponsor: 'Fictional sponsor', scope: 'Research case only. No geographic investment claims.', timeHorizon: 'Proposed commissioning in 2027', fictional: true },
    alternatives: [], roles: [], requirements: [], claims: [], evidence: [], links: [],
    policies: [], actions: [], obligations: [], tasks: [], supersessions: [], assessments: [], decisions: [], reviews: [],
  };

  graph.roles.push(
    row('sponsor', { name: 'Fictional sponsor', roles: ['sponsor', 'decision_owner'], authority: {
      type: 'organisational', reference: 'Fictional governance exercise mandate', scope: 'Fictional project only',
      profileIds: ['A2', 'A6', 'A7'], allowsConditionalReview: false,
    } }),
    row('verifier', { name: 'Fictional independent verifier', roles: ['verifier', 'challenger'], expertise: 'Fictional utility exercise' }),
    row('coordinator', { name: 'Fictional investigation coordinator', roles: ['coordinator'] }),
  );
  for (const [id, precision, regionalScore, mappedDistanceKm] of [
    ['A', 'indicative_site', 'Higher in fictional case', 3], ['B', 'parcel', 'Lower in fictional case', 8],
    ['C', 'parcel', 'No fictional rank supplied', null],
  ]) {
    graph.alternatives.push(row(id, {
      name: 'Fictional alternative ' + id,
      siteReference: id === 'A' ? 'Fictional screening area A' : 'Fictional parcel ' + id,
      spatialPrecision: precision, regionalScore, mappedDistanceKm,
      assumptions: 'No actual spatial record. Distances and rank are scenario facts only.',
    }));
  }

  for (const [id, requirement, condition, units] of [
    ['grid', 'Deliver the requested grid connection at commissioning', 120, 'MW'],
    ['water', 'Deliver the requested peak water supply at commissioning', 600, 'm³/day'],
    ['planning', 'Establish scoped land and applicable planning status', 'Documented site-specific basis', ''],
    ['flood', 'Establish current parcel flood exposure', 'Current scoped investigation', ''],
    ['gathering', 'Record the preliminary investigation scope, questions and responsible actors', 'Fictional enquiry plan', ''],
  ]) {
    graph.requirements.push(row(id, {
      specification: requirement, condition, units, owner: 'Fictional sponsor', changeReason: 'Illustrative worked case',
      effectiveDate: '2026-11-23', alternativeRefs: ['A', 'B'].map(id => ref(id)),
    }));
  }
  graph.requirements.push(row('grid-c', {
    specification: 'Deliver the requested grid connection at commissioning', condition: 120, units: 'MW',
    owner: 'Fictional sponsor', changeReason: 'Illustrative conflict case', effectiveDate: '2026-11-23',
    alternativeRefs: [ref('C')], operatorField: 'electrical.requested_grid_connection_mw',
  }));

  for (const slot of ['A', 'B']) {
    const distance = slot === 'A' ? 3 : 8;
    addClaim(graph, slot + '-map', slot, 'grid', 'mapped_observation', 'A qualifying substation is mapped ' + distance + ' km away', 'Regional map distance');
    addClaim(graph, slot + '-power', slot, 'grid', 'serviceability', 'Grid provider can deliver 120 MW by the proposed commissioning date', 'MW');
    addClaim(graph, slot + '-water', slot, 'water', 'serviceability', 'Water provider can deliver 600 m³/day peak by commissioning', 'm³/day');
    addClaim(graph, slot + '-land', slot, 'planning', 'land_planning', 'Land and planning status is established for the intended site', 'Applicable land and planning disposition');
    addClaim(graph, slot + '-flood', slot, 'flood', 'current_flood_risk', 'Current parcel flood exposure is established', 'Current parcel exposure');
    addClaim(graph, slot + '-plan', slot, 'gathering', 'investigation_plan', 'A scoped preliminary enquiry plan identifies the questions and responsible actors', 'Fictional investigation plan');
    newEvidence(graph, slot + '-MAP', slot, 'proxy', 'Fictional regional map places substation ' + distance + ' km away', 'Geographic proximity only');
    attach(graph, slot + '-map', slot + '-MAP', 'supports');
    attach(graph, slot + '-power', slot + '-MAP', 'contextualises');
    newEvidence(graph, slot + '-FLOOD', slot, 'model_estimate',
      slot === 'A' ? 'Partially supported historical flood context' : 'Full historical regional model coverage',
      'Regional historical model, no current parcel exposure finding');
    attach(graph, slot + '-flood', slot + '-FLOOD', 'contextualises');
    newEvidence(graph, slot + '-PLAN', slot, 'documentary_statement', 'Fictional analyst enquiry plan listing questions and actors',
      'Prepared for information gathering within the stated alternative scope only');
    attach(graph, slot + '-plan', slot + '-PLAN', 'supports');
    addAction(graph, slot + '-2', slot, 'A2', [[slot + '-plan', 'gathering']]);
    addAction(graph, slot + '-6', slot, 'A6', [[slot + '-power', 'grid'], [slot + '-water', 'water'],
      [slot + '-land', 'planning'], [slot + '-flood', 'flood']]);
  }
  newEvidence(graph, 'A-WATER', 'A', 'user_requirement',
    'Fictional project request records a peak requirement of 600 m³/day',
    'Project requirement only; supplies no evidence of water availability');
  attach(graph, 'A-water', 'A-WATER', 'contextualises');
  newEvidence(graph, 'B-LAND', 'B', 'documentary_statement',
    'Fictional preliminary planning correspondence refers to parcel B',
    'Initial correspondence has no planning disposition');
  attach(graph, 'B-land', 'B-LAND', 'contextualises');
  newEvidence(graph, 'B-WATER', 'B', 'documentary_statement', 'Fictional provider confirms 600 m³/day in the commissioning window',
    'Fictional B parcel and specified peak demand only');
  attach(graph, 'B-water', 'B-WATER', 'supports');
  newEvidence(graph, 'B-POWER', 'B', 'documentary_statement', 'Fictional provider says 120 MW is contingent on network reinforcement',
    'Financing, completion date and mitigation are unresolved');
  attach(graph, 'B-power', 'B-POWER', 'supports', {
    conditions: [reinforcementCondition()],
  });

  addClaim(graph, 'C-power', 'C', 'grid-c', 'serviceability', 'Grid provider can deliver 120 MW for this configuration by commissioning', 'MW');
  newEvidence(graph, 'C-01', 'C', 'documentary_statement', 'Fictional provider asserts 120 MW is available by commissioning', 'Scoped fictional document');
  newEvidence(graph, 'C-02', 'C', 'documentary_statement', 'Fictional provider asserts an 80 MW delivery limit', 'Scoped fictional document');
  attach(graph, 'C-power', 'C-01', 'supports');
  attach(graph, 'C-power', 'C-02', 'contradicts');
  addAction(graph, 'C-6', 'C', 'A6', [['C-power', 'grid-c']]);
  graph.tasks.push(row('grid-verification', {
    ownerRef: ref('coordinator'), verifierRef: ref('verifier'), claimRefs: [ref('C-power')], obligationRefs: [ref('C-6-O1')],
    requestedEvidence: 'Obtain the verified scoped limit and reconciliation from the competent utility role.',
    materiality: 'Controls the 120 MW obligation', priority: 'High', priorityRationale: 'Could change the action',
    dueDate: '2026-12-15', progress: 'open', reviewResult: '',
  }));
  return graph;
}

function addClaim(graph, id, alternative, requirement, kind, proposition, metric) {
  graph.claims.push(row(id, {
    alternativeRef: ref(alternative), requirementLinks: [{ requirementRef: ref(requirement), part: 'Stated condition' }],
    proposition, kind, metric, spatialScope: 'Fictional alternative ' + alternative,
    temporalScope: 'Commissioning window described in case', assumptions: 'Fictional evidence exercise only',
    recordedStatus: 'unresolved', statusRationale: 'Derive a current outcome from reviewed arguments.',
  }));
}

function newEvidence(graph, id, alternative, type, source, limitations, overrides = {}) {
  graph.evidence.push(row(id, {
    alternativeRef: ref(alternative), type, source, publisher: 'Fictional source owner', sourceDate: '2026-11-23',
    observationPeriod: 'Scope stated in the fictional dated record', geographicScope: 'Fictional alternative ' + alternative,
    projectScope: projectId, units: 'As stated in the fictional scenario', method: 'Fictional document transcription',
    reference: 'fictional-' + id, limitations, rights: 'Fictional technical verification and formative preparation only',
    ...overrides,
  }));
}

function attach(graph, claimId, evidenceId, relationship, overrides = {}) {
  graph.links.push(row(claimId + '-argument-' + evidenceId, {
    claimRef: ref(claimId), evidenceRef: ref(evidenceId), relationship, reviewerRef: ref('verifier'),
    reviewDate: '2026-11-24', rationale: 'The fictional source is interpreted for this proposition and its scope.',
    scopeCompatibility: 'matching scope', material: relationship !== 'contextualises',
    qualifications: Object.fromEntries(checks.map(key => [key, reviewed('Pass in fictional scenario only')])),
    policyEligibility: reviewed('Allowed in this fictional assessment'),
    adequacy: reviewed('Adequate only for the stated relationship and scope'), conditions: [],
    ...overrides,
  }));
}

function addAction(graph, id, alternative, profileId, pairs) {
  const policyId = 'policy-' + profileId;
  if (!graph.policies.some(policy => policy.id === policyId)) graph.policies.push(row(policyId, {
    profileId, allowsAny: false, allowsConditionalReview: false, name: 'Fictional profile ' + profileId,
    scope: 'Synthetic assessment only', rationale: 'Illustrates different action obligations under EATIF v0.1',
  }));
  graph.actions.push(row(id, {
    profileId, alternativeRef: ref(alternative), policyRef: ref(policyId), authorityRef: ref('sponsor'),
    purpose: 'Evaluate fictional action ' + profileId, commitment: 'Fictional preparation for review',
    cost: 'No financial commitment in this exercise', reversibility: 'Fictional alternative for review',
    deadline: '2026-12-29',
  }));
  pairs.forEach(([claim, requirement], index) => graph.obligations.push(row(id + '-O' + (index + 1), {
    actionRef: ref(id), requirementRef: ref(requirement), claimRefs: [ref(claim)], eligibleEvidenceTypes: allTypes,
    criticality: 'mandatory', aggregation: 'all', applicability: 'applicable', nonWaivable: false,
    requiredSpatialScope: 'Fictional alternative ' + alternative, requiredTemporalScope: 'Commissioning window described in case',
    rationale: 'Prepare and review the case-specific material evidence for this action',
    dueDate: '2026-12-29', dependencies: [], conditions: [],
  })));
}

function reinforcementCondition() {
  return { description: 'Confirm funded network reinforcement', satisfied: false, ownerRef: ref('coordinator'),
    deadline: '2027-04-30', exposure: 'Evidence work only pending cost and feasibility', stopTrigger: 'Stop if utility study fails or effect exceeds delegation' };
}

module.exports = { projectId, asOf, dateRecorded, runtime, fixture, ref, bind, row, reviewed, newEvidence, attach, addAction };
