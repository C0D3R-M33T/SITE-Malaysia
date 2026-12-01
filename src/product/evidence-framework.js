/* Action-specific evidence and constraint assessment for the product workspace. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SiteEvidenceFramework = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const schemaVersion = 'site.framework.settings.v1';
  const scopes = Object.freeze(['A', 'B']);
  const slotPattern = /^JNS-[0-9]{5}$/;
  const recordPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
  const requirements = Object.freeze(Object.fromEntries(Object.entries({
    electricity: ['Electricity serviceability', 'Grid operator and electrical engineer', 'Obtain dated confirmation for the parcel, requested deliverable capacity, connection date, reinforcement and reliability conditions.', ['electrical', 'land']],
    water: ['Water serviceability', 'Water utility and reclamation providers', 'Obtain dated confirmation for the relevant parcels, supply quality, peak quantity, reclaimed share and seasonal availability.', ['water', 'cooling', 'electrical', 'land']],
    cooling: ['Cooling and operating conditions', 'Mechanical engineer', 'Review site conditions, operating envelope, cooling configuration and supply quality with a qualified engineer.', ['cooling', 'water', 'electrical', 'land']],
    telecom: ['Telecommunications serviceability', 'Carrier network engineers', 'Obtain parcel-specific commitments on service, carrier count, route diversity, latency and redundancy.', ['telecom', 'land']],
    land: ['Developable parcel and expansion land', 'Landowner, surveyor and land adviser', 'Establish parcel title, contiguous available area, access and expansion rights for the project.', ['land']],
    flood: ['Site flood risk', 'Flood and drainage specialists', 'Obtain a parcel-level study against the project’s flood tolerance and current authority requirements. Review riverine and coastal evidence separately.', ['land']],
    regulatory: ['Planning and regulatory applicability', 'Planning authority and qualified adviser', 'Obtain current written applicability for the defined parcel and use, including relevant permits and conditions.', ['electrical', 'water', 'cooling', 'telecom', 'land']],
    environment: ['Environmental applicability', 'Environmental authority and consultant', 'Assess ecological constraints, applicable approvals and survey needs at the actual parcel.', ['water', 'cooling', 'land']],
    commercial: ['Commercial terms and cost evidence', 'Commercial and finance teams', 'Obtain applicable land, utility and service terms and document cost assumptions for managerial review.', ['electrical', 'water', 'telecom', 'land']],
    access: ['Construction and operational access', 'Road authority and civil engineer', 'Assess legal access and physical access requirements for construction and operation.', ['land']],
  }).map(([id, [label, stakeholder, verification, sections]]) => [id,
    Object.freeze({id, label, stakeholder, verification, sections: Object.freeze(sections),
      critical: !['commercial', 'access'].includes(id)})])));
  const inputSummaries = Object.freeze({
    electricity: [['electrical', 'requested_grid_connection_mw', 'Requested grid connection', 'MW'],
      ['electrical', 'peak_facility_demand_mw', 'Peak facility demand', 'MW']],
    water: [['water', 'peak_daily_supply_m3', 'Peak daily supply', 'm³/day'],
      ['water', 'minimum_reclaimed_share_pct', 'Minimum reclaimed water', '%']],
    cooling: [['cooling', 'system_type', 'Cooling system']],
    telecom: [['telecom', 'minimum_carrier_count', 'Minimum carriers'],
      ['telecom', 'latency_requirement_ms', 'Latency target', 'ms'],
      ['telecom', 'route_diversity_requirements', 'Route diversity']],
    land: [['land', 'required_area_ha', 'Required area', 'ha'],
      ['land', 'expansion_area_ha', 'Expansion area', 'ha']],
  });
  const allCore = Object.keys(requirements).filter(id => !['commercial', 'access'].includes(id));
  const stages = Object.freeze(Object.fromEntries(Object.entries({
    exploration: ['Initial opportunity exploration', [], false, 'Use regional context and record the project assumptions for investigation.'],
    information_gathering: ['Preliminary information gathering', ['electricity', 'water', 'telecom', 'land', 'flood', 'regulatory'], false, 'Prepare provider and specialist enquiries, specifying which assumptions still need to be defined.'],
    due_diligence: ['Detailed due diligence', allCore, true, 'Plan the work needed to resolve the material gaps for each parcel.'],
    engineering: ['Engineering feasibility investigation', ['electricity', 'water', 'cooling', 'telecom', 'flood', 'access'], true, 'Define the scope and engage qualified engineering specialists.'],
    commercial_regulatory: ['Commercial and regulatory investigation', ['land', 'regulatory', 'environment', 'commercial', 'access'], true, 'Define the scope of provider, authority and commercial enquiries.'],
    formal_review: ['Referral for formal management review', Object.keys(requirements), true, 'Seek an authorised human judgement on whether and how to progress.'],
    external_commitment: ['External decision on acquisition, financing or investment', Object.keys(requirements), true, 'Refer commitment decisions to the authorised organisation.'],
  }).map(([id, [label, items, requiresTarget, guidance]]) => [id,
    Object.freeze({id, label, items: Object.freeze(items), requiresTarget, guidance})])));
  const states = Object.freeze({
    satisfied: 'Satisfied by qualifying evidence',
    not_satisfied: 'Not satisfied by qualifying evidence',
    unknown: 'Unknown',
    not_applicable: 'Not applicable',
    conditional: 'Conditional',
    conflicting_evidence: 'Conflicting evidence',
    further_specialist_verification_required: 'Further specialist verification required',
  });
  const evidenceClasses = Object.freeze({
    direct_observation: 'Direct observation',
    source_reported: 'Source-reported information',
    modelled_estimate: 'Modelled estimate',
    spatial_proxy: 'Spatial proxy',
    user_requirement: 'User-supplied requirement',
    analyst_assumption: 'Analyst assumption',
    externally_verified: 'Externally verified as recorded by reviewer',
    missing: 'Missing evidence',
    conflicting: 'Conflicting evidence',
    historical: 'Historical information',
    superseded: 'Superseded information',
  });
  const statusLabels = Object.freeze({
    project_needed: 'Project required',
    scope_needed: 'Investigation scope required',
    evidence_needed: 'Material evidence remains unresolved',
    critical_constraint_not_met: 'Critical constraint not satisfied',
    investigation_can_be_prepared: 'Investigation can be prepared',
    eligible_for_human_review: 'Evidence recorded for human review',
    alternatives_require_separate_review: 'Review each alternative’s readiness',
    external_decision: 'Decision remains with the authorised organisation',
  });
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const own = (value, key) => object(value) && Object.hasOwn(value, key);
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const date = value => datePattern.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value && !value.startsWith('0000-');

  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (object(value)) return '{' + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    return JSON.stringify(value ?? null);
  }

  function string(value, field, max = 4000, required = false) {
    if (typeof value !== 'string' || value.length > max || value.includes('\u0000') || (required && !value.trim())) {
      throw new Error('Supply a valid ' + field + ' (maximum ' + max + ' characters).');
    }
    return value.trim();
  }

  function blankSettings() {
    return {schemaVersion, stage: 'information_gathering', additionalRequirements: [], targets: {}, findings: []};
  }

  const detailFields = Object.freeze({
    source: 500, sourceDate: 10, observationPeriod: 500, retrievedOn: 10,
    spatialScope: 500, units: 100, method: 1000, limitations: 2000, reviewer: 200,
    basis: 2000, integrity: 500, credibility: 500, completeness: 500, relevance: 500,
    linkedEnquiryId: 80,
  });

  function validateFinding(value) {
    if (!object(value) || !recordPattern.test(value.id ?? '') || !scopes.includes(value.scope) ||
        !slotPattern.test(value.cellId ?? '') || !own(requirements, value.requirementId) ||
        !own(states, value.outcome) || !own(evidenceClasses, value.classification) ||
        !['unreviewed', 'under_review', 'reviewed'].includes(value.reviewState) ||
        !['unverified', 'verified'].includes(value.verificationStatus)) {
      throw new Error('Evidence finding has an invalid identity, classification or review state.');
    }
    const recordedAt = string(value.recordedAt, 'recorded date', 10, true);
    if (!date(recordedAt)) throw new Error('Finding recorded date must be a calendar date.');
    const details = Object.fromEntries(Object.entries(detailFields).map(([field, max]) =>
      [field, string(value[field] ?? '', field, max, ['basis', 'spatialScope'].includes(field))]));
    for (const field of ['sourceDate', 'retrievedOn']) {
      if (details[field] && !date(details[field])) throw new Error('Evidence dates must be calendar dates.');
    }
    if (details.linkedEnquiryId && !recordPattern.test(details.linkedEnquiryId)) throw new Error('Invalid linked enquiry identity.');
    if (details.sourceDate > recordedAt || details.retrievedOn > recordedAt ||
        (details.retrievedOn && details.sourceDate > details.retrievedOn)) {
      throw new Error('A source and retrieval date must be consistent with the date recorded.');
    }
    const supersedes = value.supersedes || null;
    if (supersedes !== null && !recordPattern.test(supersedes)) throw new Error('Invalid superseded finding identity.');
    return {id: value.id, scope: value.scope, cellId: value.cellId, requirementId: value.requirementId,
      target: string(value.target, 'parcel or site reference', 240, true), outcome: value.outcome,
      classification: value.classification, reviewState: value.reviewState,
      verificationStatus: value.verificationStatus, recordedAt, supersedes,
      context: string(value.context, 'finding requirement and source context', 100000, true), ...details};
  }

  function validateSettings(input) {
    if (!object(input) || input.schemaVersion !== schemaVersion || !own(stages, input.stage) ||
        !Array.isArray(input.additionalRequirements) || input.additionalRequirements.length > Object.keys(requirements).length ||
        new Set(input.additionalRequirements).size !== input.additionalRequirements.length ||
        input.additionalRequirements.some(id => !own(requirements, id)) || !object(input.targets) ||
        Object.keys(input.targets).some(scope => !scopes.includes(scope)) ||
        !Array.isArray(input.findings) || input.findings.length > 50) {
      throw new Error('Invalid evidence framework settings.');
    }
    const targets = Object.fromEntries(Object.entries(input.targets).map(([slot, target]) => {
      if (!object(target) || !slotPattern.test(target.cellId ?? '')) throw new Error('Invalid parcel target cell.');
      return [slot, {cellId: target.cellId, reference: string(target.reference, 'parcel or site reference', 240, true)}];
    }));
    const byId = new Map();
    const superseded = new Set();
    const findings = input.findings.map(validateFinding);
    for (const finding of findings) {
      if (byId.has(finding.id)) throw new Error('Duplicate evidence finding identity.');
      if (finding.supersedes) {
        const previous = byId.get(finding.supersedes);
        const sameScope = previous && ['scope', 'cellId', 'requirementId', 'target'].every(
          field => previous[field] === finding[field],
        );
        if (!sameScope || superseded.has(finding.supersedes)) {
          throw new Error('A replacement must refer to one current finding for this exact parcel and requirement.');
        }
        superseded.add(finding.supersedes);
      }
      byId.set(finding.id, finding);
    }
    return {schemaVersion, stage: input.stage, additionalRequirements: [...input.additionalRequirements],
      targets, findings};
  }

  function targetFor(settings, scope, cellId) {
    const target = settings.targets[scope];
    return target && target.cellId === cellId ? target.reference : null;
  }

  function sourceContext(context, requirementId) {
    const sources = context || {};
    const source = {grid: sources.grid || null};
    const geographical = sources.geographical_sources || {};
    if (['electricity', 'access'].includes(requirementId)) source.powerAndRoads = geographical.power_and_roads || null;
    if (['land', 'regulatory', 'environment', 'flood'].includes(requirementId)) source.boundaries = geographical.boundaries || null;
    if (requirementId === 'flood') {
      source.products = (sources.products || []).map(product => [product.product_id, product.source_sha256,
        product.version, product.model_reference_period]);
      source.phase2b = [sources.phase2b?.run_id, sources.phase2b?.output_schema?.run_id];
    }
    return source;
  }

  function requirementContext(project, evidence, requirementId) {
    const identity = Object.fromEntries(['category', 'development_type', 'commissioning_year', 'preferred_state']
      .map(key => [key, project.identity?.[key] ?? null]));
    const sections = Object.fromEntries(requirements[requirementId].sections.map(key => [key, project[key] ?? null]));
    return canonical({identity, sections, sources: sourceContext(evidence?.sources, requirementId)});
  }

  function assertOwnedContext(project, evidence, register) {
    if (!project) return;
    if ((evidence?.project_id && evidence.project_id !== project.project_id) ||
        (register?.project_id && register.project_id !== project.project_id) ||
        (evidence?.cells && scopes.some(scope =>
          (evidence.cells[scope]?.cell_id ?? null) !== (project.selected_cells?.[scope] ?? null)))) {
      throw new Error('Assessment context must belong to the current project and selected screening areas.');
    }
  }

  function recordFinding({project, evidence, register, settings}, details) {
    assertOwnedContext(project, evidence, register);
    const next = validateSettings(settings ?? blankSettings());
    if (!scopes.includes(details.scope)) throw new Error('Select a screening area before recording a finding.');
    const cellId = project?.selected_cells?.[details.scope];
    const target = targetFor(next, details.scope, cellId);
    if (!cellId || !target || !own(requirements, details.requirementId)) {
      throw new Error('Select a screening area and record its exact parcel or site reference first.');
    }
    const finding = validateFinding({...details, cellId, target,
      context: requirementContext(project, evidence, details.requirementId)});
    if (finding.linkedEnquiryId && !(register?.tasks || []).some(task => task.task_id === finding.linkedEnquiryId &&
        task.scope === finding.scope && task.linked_cell_id === cellId &&
        (task.domain === finding.requirementId || task.requirement_key === 'framework.v1/' + finding.requirementId))) {
      throw new Error('The linked enquiry must address the same area and requirement.');
    }
    next.findings.push(finding);
    return validateSettings(next);
  }

  function qualifyingFinding(finding) {
    return finding.classification === 'externally_verified' && finding.reviewState === 'reviewed' &&
      finding.verificationStatus === 'verified' && Boolean(finding.source && finding.sourceDate &&
        finding.reviewer && finding.credibility && finding.completeness && finding.relevance);
  }

  function findingList(settings, project, evidence, scope, cellId, target, requirementId) {
    const replaced = new Set(settings.findings.flatMap(finding => finding.supersedes ? [finding.supersedes] : []));
    const context = requirementContext(project, evidence, requirementId);
    return settings.findings.filter(finding => finding.scope === scope && finding.requirementId === requirementId)
      .map(finding => {
        const staleReasons = [];
        if (finding.cellId !== cellId) staleReasons.push('The selected screening area changed.');
        if (finding.target !== target) staleReasons.push('The parcel or site reference changed.');
        if (finding.context !== context) staleReasons.push('A material requirement or related source context changed.');
        const stale = staleReasons.length > 0;
        const superseded = replaced.has(finding.id) || finding.classification === 'superseded';
        const historical = finding.classification === 'historical';
        return {...finding, stale, staleReasons, superseded, historical,
          qualifies: !stale && !superseded && !historical && qualifyingFinding(finding)};
      });
  }

  function constraintState(findings, publicEvidence) {
    const current = findings.filter(finding => !finding.stale && !finding.superseded && !finding.historical);
    const qualified = new Set(current.filter(finding => finding.qualifies).map(finding => finding.outcome));
    const competingOutcomes = [...qualified].filter(outcome =>
      ['satisfied', 'not_satisfied', 'not_applicable', 'conditional'].includes(outcome));
    if (competingOutcomes.length > 1 || qualified.has('conflicting_evidence') ||
        current.some(finding => finding.classification === 'conflicting')) return 'conflicting_evidence';
    if (qualified.has('not_satisfied')) return 'not_satisfied';
    if (qualified.has('further_specialist_verification_required')) return 'further_specialist_verification_required';
    if (competingOutcomes.length === 1) return competingOutcomes[0];
    if (current.some(finding => finding.classification !== 'missing') || findings.some(finding => finding.stale) ||
        publicEvidence.some(row => ['spatial_proxy', 'modelled_estimate'].includes(row.classification))) {
      return 'further_specialist_verification_required';
    }
    return 'unknown';
  }

  function publicEvidenceRows(evidence, scope, id) {
    return (evidence?.matrix || []).filter(row => row.slot === scope && row.domain === id).map(row => {
      const missing = ['missing_evidence', 'not_evaluable'].includes(row.status);
      const classification = missing ? 'missing' : id === 'flood' ? 'modelled_estimate' :
        ['electricity', 'land'].includes(id) ? 'spatial_proxy' : 'source_reported';
      const product = (evidence?.sources?.products || []).find(item =>
        row.requirement === (item.label || item.product_id) + ' historical modelled flood context');
      return {label: row.requirement, status: row.status, classification, finding: row.finding,
        observations: row.evidence || [], sourceProduct: product?.product_id ?? null};
    });
  }

  function auditRequirement({project, evidence, register, settings, scope, cellId, target}, id) {
    const requirement = requirements[id];
    const publicEvidence = publicEvidenceRows(evidence, scope, id);
    const findings = findingList(settings, project, evidence, scope, cellId, target, id);
    const state = constraintState(findings, publicEvidence);
    const relevantKey = 'framework.v1/' + id;
    const rowKey = 'operator.v1/' + id;
    const matching = (register?.tasks || []).filter(task => task.scope === scope && task.linked_cell_id === cellId &&
      (task.requirement_key === relevantKey || task.requirement_key === rowKey ||
        (id === 'flood' && task.requirement_key?.startsWith(rowKey + '/'))));
    const enquiryIds = matching.map(task => task.task_id);
    const open = matching.filter(task => !task.archived && !['closed', 'cancelled'].includes(task.enquiry_status));
    const unresolved = !['satisfied', 'not_applicable'].includes(state);
    const priority = unresolved ? requirement.critical ? 'Critical verification' : 'Supporting verification' : 'Recorded';
    const domain = id === 'commercial' ? 'other' : id;
    const projectInputs = (inputSummaries[id] || []).map(([section, key, label, unit]) =>
      ({label, value: project[section]?.[key] ?? null, unit: unit ?? null}));
    return {id, label: requirement.label, critical: requirement.critical, state, stateLabel: states[state], projectInputs,
      evidenceSufficiency: state === 'not_satisfied' ? 'Qualifying evidence records a shortfall' :
        unresolved ? 'Further evidence or resolution needed' : 'Qualifying evidence on record',
      priority, stakeholder: requirement.stakeholder, verification: requirement.verification,
      publicEvidence, findings: findings.map(({context, ...finding}) => finding), enquiryIds,
      suggestion: unresolved && !open.length ? {scope, domain, requirementKey: relevantKey,
        title: 'Verify ' + requirement.label.toLowerCase(),
        informationNeeded: requirement.verification + ' Triggered by the evidence state ' + states[state].toLowerCase() + '.'} : null};
  }

  const humanReview = 'A qualified analyst must review applicability, evidence and any judgement. The authorised organisation owns formal decisions.';
  const limitations = Object.freeze([
    'Screening rank, regional evidence and enquiry completion have independent meanings.',
    'Evidence qualification expresses the recorded review for a specific requirement and parcel.',
    'Public map proxies and historical models support investigation and require separate verification at the site.',
    'Source credibility, completeness, relevance and integrity are recorded separately from verification status.',
  ]);

  function outcomeFor(stage, alternative) {
    if (stage.id === 'external_commitment') return 'external_decision';
    if (stage.requiresTarget && !alternative?.target) return 'scope_needed';
    if (stage.id !== 'formal_review') return 'investigation_can_be_prepared';
    const rows = alternative.requirements;
    if (rows.some(row => row.critical && row.state === 'not_satisfied')) return 'critical_constraint_not_met';
    if (rows.some(row => !['satisfied', 'not_applicable'].includes(row.state))) return 'evidence_needed';
    return 'eligible_for_human_review';
  }

  function assess({project, evidence, register, settings, record} = {}) {
    assertOwnedContext(project, evidence, register);
    const selected = validateSettings(settings ?? blankSettings());
    const stage = stages[selected.stage];
    const ids = [...new Set([...stage.items, ...selected.additionalRequirements])];
    const alternatives = !project ? [] : scopes.flatMap(scope => {
      const cellId = project.selected_cells?.[scope];
      if (!cellId) return [];
      const target = targetFor(selected, scope, cellId);
      const rows = ids.map(id => auditRequirement({project, evidence, register, settings: selected, scope, cellId, target}, id));
      const state = outcomeFor(stage, {target, requirements: rows});
      return [{scope, cellId, target, status: state, statusLabel: statusLabels[state], requirements: rows}];
    });
    const distinct = [...new Set(alternatives.map(alternative => alternative.status))];
    const status = !project ? 'project_needed' :
      distinct.length > 1 ? 'alternatives_require_separate_review' : distinct[0] ?? outcomeFor(stage, null);
    const savedJudgement = record?.lifecycle === 'finalised' && record.project_id === project?.project_id ? {
      id: record.assessment_id, revision: record.revision, scope: record.scope,
      disposition: record.snapshot?.analyst_decision?.disposition ?? record.disposition,
      rationale: record.snapshot?.analyst_decision?.rationale ?? record.rationale,
    } : null;
    return {schemaVersion: 'site.framework.action-assessment.v1', stage: stage.id, stageLabel: stage.label,
      status, statusLabel: statusLabels[status], guidance: stage.guidance, humanReview, alternatives, savedJudgement,
      requiredEvidence: ids.map(id => ({id, label: requirements[id].label, critical: requirements[id].critical,
        stakeholder: requirements[id].stakeholder, verification: requirements[id].verification})),
      limitations: [...limitations]};
  }

  function compareAssessment({record, project, evidence, register, settings} = {}) {
    if (record?.lifecycle !== 'finalised' || !record.snapshot?.project_input ||
        !project || record.project_id !== project.project_id) return null;
    assertOwnedContext(project, evidence, register);
    const before = record.snapshot.project_input;
    const sections = {
      identity: ['category', 'development_type', 'commissioning_year', 'preferred_state'],
      electrical: null, water: null, cooling: null, telecom: null, land: null,
    };
    const changes = [];
    const add = (field, previous, current, ids, directEnquiryIds = []) => {
      if (canonical(previous) === canonical(current)) return;
      const affectedScopes = field.startsWith('selected_cells.') ? [field.slice(-1)] :
        scopes.filter(scope => record.scope === 'comparison' || record.scope === scope);
      const enquiryIds = (register?.tasks || []).filter(task =>
        (task.scope === 'project' || affectedScopes.includes(task.scope)) &&
        ids.some(id => task.domain === id || task.requirement_key === 'framework.v1/' + id))
        .map(task => task.task_id);
      changes.push({field, previous: previous ?? null, current: current ?? null,
        affectedRequirements: ids, affectedEnquiryIds: [...new Set([...directEnquiryIds, ...enquiryIds])]});
    };
    for (const [section, allow] of Object.entries(sections)) {
      const fields = allow ?? [...new Set([...Object.keys(before[section] || {}), ...Object.keys(project[section] || {})])];
      const ids = Object.values(requirements).filter(item => section === 'identity' || item.sections.includes(section))
        .map(item => item.id);
      for (const key of fields) add(section + '.' + key, before[section]?.[key], project[section]?.[key], ids);
    }
    for (const slot of scopes.filter(slot => record.scope === 'comparison' || record.scope === slot)) {
      add('selected_cells.' + slot, record.snapshot.selected_cells?.[slot], project.selected_cells?.[slot], Object.keys(requirements));
    }
    if (record.snapshot.source_context_json) {
      const oldSources = JSON.parse(record.snapshot.source_context_json);
      for (const id of Object.keys(requirements)) {
        add('sources.' + id, sourceContext(oldSources, id), sourceContext(evidence?.sources, id), [id]);
      }
    }
    const currentTasks = new Map((register?.tasks || []).map(task => [task.task_id, task]));
    for (const saved of record.snapshot.tasks || []) {
      const task = currentTasks.get(saved.task_id);
      const id = saved.requirement_key?.startsWith('framework.v1/') ? saved.requirement_key.split('/')[1] : saved.domain;
      const affected = own(requirements, id) ? [id] : [];
      const fields = ['enquiry_status', 'evidence_status', 'evidence_review_notes', 'not_applicable_reason', 'evidence_references', 'archived'];
      for (const field of fields) add('enquiries.' + saved.task_id + '.' + field, saved[field], task?.[field], affected, [saved.task_id]);
    }
    const selected = validateSettings(settings ?? blankSettings());
    const currentFindings = scopes.filter(scope => record.scope === 'comparison' || record.scope === scope)
      .flatMap(scope => {
        const cellId = project.selected_cells?.[scope] ?? null;
        const target = targetFor(selected, scope, cellId);
        return Object.keys(requirements).flatMap(requirementId =>
          findingList(selected, project, evidence, scope, cellId, target, requirementId)
            .filter(finding => finding.stale && !finding.superseded && !finding.historical)
            .map(finding => ({id: finding.id, scope, requirement: requirementId})));
      });
    return {assessmentId: record.assessment_id, revision: record.revision, changes, currentFindings,
      asAssessed: {disposition: record.snapshot.analyst_decision?.disposition ?? record.disposition,
        rationale: record.snapshot.analyst_decision?.rationale ?? record.rationale,
        recordedAt: record.snapshot.captured_at ?? record.finalised_at},
      requiresReassessment: changes.length > 0 || currentFindings.length > 0};
  }

  return Object.freeze({schemaVersion, requirements, stages, states, evidenceClasses, blankSettings,
    validateSettings, recordFinding, assess, compareAssessment});
});
