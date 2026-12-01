/* Inspectable, deterministic draft research policy for exact RCEA revisions. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SiteEatifPolicy = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const version = 'site.eatif.policy.provisional.v1';
  const schemaVersion = 'site.eatif.assessment-result.v1';
  const profiles = Object.freeze([
    ['A1', 'Initial opportunity exploration', 'Define the objective and a plausible regional alternative.'],
    ['A2', 'Preliminary information gathering', 'Define the verification questions and identify responsible actors.'],
    ['A3', 'Detailed due diligence', 'Identify the site or record an explicitly limited investigation scope, and define the investigation plan.'],
    ['A4', 'Engineering feasibility investigation', 'Specify the technical questions and identify a competent referral.'],
    ['A5', 'Commercial and regulatory investigation', 'Specify the commercial and institutional questions and identify relevant referrals.'],
    ['A6', 'Referral for formal management review', 'List the action obligations and disclose all material gaps. Discussion can record those gaps.'],
    ['A7', 'Acquisition, financing or construction authorisation', 'Refer the commitment to the competent external governance process.'],
  ].map(([id, label, framing]) => Object.freeze({ id, label, framing, external: id === 'A7' })));
  const qualificationDimensions = Object.freeze([
    'authority', 'provenance', 'currency', 'geographic', 'project', 'metric',
    'method', 'completeness', 'relevance', 'review', 'rights',
  ]);
  const labels = Object.freeze({
    supported: 'SUPPORTED',
    contradicted: 'CONTRADICTED',
    conditional: 'CONDITIONAL',
    unresolved: 'UNRESOLVED',
    conflicting: 'CONFLICTING',
    stale: 'STALE',
    not_applicable: 'NOT APPLICABLE',
    not_assessable: 'NOT ASSESSABLE',
    outside_scope_refer: 'OUTSIDE SCOPE / REFER',
    incompatibility_identified: 'INCOMPATIBILITY IDENTIFIED',
    evidence_not_sufficient: 'EVIDENCE NOT SUFFICIENT',
    evidential_basis_supported_for_review: 'EVIDENTIAL BASIS SUPPORTED FOR REVIEW',
    conditional_review_only: 'CONDITIONAL REVIEW ONLY',
  });
  const contextOnlyTypes = new Set([
    'mapped_observation', 'spatial_proxy', 'mapped_proxy', 'proxy', 'regional_model',
    'historical_model', 'historical_flood', 'directory_context', 'model_estimate',
  ]);
  const regionalKinds = new Set([
    'mapped_observation', 'spatial_proxy', 'regional_context', 'historical_observation', 'modelled_observation',
  ]);
  const inputOnlyTypes = new Set(['assumption', 'user_requirement']);
  const internalClaimKinds = new Set([
    'investigation_scope', 'opportunity_plausibility', 'recorded_requirement',
    'project_condition', 'project_requirement', 'assumption',
  ]);
  const relationships = new Set(['supports', 'contradicts', 'contextualises']);
  const criticalities = new Set(['mandatory', 'conditional', 'preference']);

  const hasText = value => typeof value === 'string' && value.trim().length > 0;
  const isRef = value => hasText(value?.id) && hasText(value?.revisionId);
  const ref = value => ({ id: value.id, revisionId: value.revisionId });
  const same = (left, right) => isRef(left) && isRef(right) &&
    left.id === right.id && left.revisionId === right.revisionId;
  const scopedSame = (left, right) => (left === null && right === null) || same(left, right);
  const list = (graph, name) => Array.isArray(graph?.[name]) ? graph[name] : [];
  const policyJudgementPasses = judgement => judgement?.status === 'pass' && hasText(judgement.reason);

  function calendarDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const millis = Date.parse(value);
    return Number.isFinite(millis) && new Date(millis).toISOString().slice(0, 10) === value;
  }

  function lookup(graph, name, reference, projectId) {
    if (!isRef(reference) || !hasText(projectId)) return null;
    const matches = list(graph, name).filter(item => same(item, reference));
    return matches.length === 1 && matches[0].projectId === projectId ? matches[0] : null;
  }

  function currentRows(records, matches) {
    const rows = [];
    const invalidRows = [];
    const byId = new Map();
    const key = row => JSON.stringify([row.id, row.revisionId]);
    for (const row of records) {
      if (!isRef(row)) {
        if (matches(row)) invalidRows.push(row);
        continue;
      }
      if (!byId.has(row.id)) byId.set(row.id, []);
      byId.get(row.id).push(row);
    }
    for (const group of byId.values()) {
      const scoped = group.filter(matches);
      if (!scoped.length) continue;
      const index = new Map(group.map(row => [key(row), row]));
      const predecessors = new Set(group.filter(row => isRef(row.previousRef)).map(row => key(row.previousRef)));
      const heads = group.filter(row => !predecessors.has(key(row)));
      const path = new Set();
      let cursor = heads.length === 1 ? heads[0] : null;
      while (cursor && !path.has(key(cursor)) && cursor.projectId === heads[0].projectId) {
        path.add(key(cursor));
        if (cursor.previousRef === null || cursor.previousRef === undefined) break;
        if (!isRef(cursor.previousRef) || cursor.previousRef.id !== cursor.id) {
          cursor = null;
          break;
        }
        cursor = index.get(key(cursor.previousRef));
      }
      const singleLineage = cursor && (cursor.previousRef === null || cursor.previousRef === undefined) &&
        path.size === group.length && index.size === group.length;
      if (!singleLineage) invalidRows.push(...scoped);
      else if (matches(heads[0])) rows.push(heads[0]);
    }
    return { rows, invalidRows };
  }

  function reviewerFor(graph, reference, projectId) {
    const reviewer = lookup(graph, 'roles', reference, projectId);
    if (reviewer && hasText(reviewer.name) && Array.isArray(reviewer.roles) &&
        reviewer.roles.some(role => role === 'verifier' || role === 'challenger')) return reviewer;
    return null;
  }

  function authorityFor(graph, action) {
    const role = lookup(graph, 'roles', action.authorityRef, action.projectId);
    if (!role || !hasText(role.name) || !Array.isArray(role.roles) ||
        !role.roles.includes('decision_owner')) return { role, state: 'missing' };
    const authority = role.authority;
    if (!authority || !['organisational', 'statutory'].includes(authority.type) ||
        !hasText(authority.reference) || !hasText(authority.scope) || !Array.isArray(authority.profileIds)) {
      return { role, state: 'missing' };
    }
    const allowedAlternative = !Array.isArray(authority.alternativeRefs) ||
      authority.alternativeRefs.some(reference => scopedSame(reference, action.alternativeRef));
    const allowedAction = !Array.isArray(authority.actionRefs) ||
      authority.actionRefs.some(reference => same(reference, action));
    return { role, state: authority.profileIds.includes(action.profileId) && allowedAlternative && allowedAction
      ? 'recorded' : 'outside_scope' };
  }

  function issue(code, message) {
    return { code, message };
  }

  function matchAlternative(graph, reference, projectId) {
    return reference === null || !!lookup(graph, 'alternatives', reference, projectId);
  }

  function matchClaimScope(graph, claim) {
    return claim && matchAlternative(graph, claim.alternativeRef, claim.projectId);
  }

  function activeEvidenceSupersession(graph, evidence, claim, asOf) {
    const current = currentRows(list(graph, 'supersessions'), notice =>
      notice?.projectId === claim.projectId && same(notice.evidenceRef, evidence) &&
      Array.isArray(notice.claimRefs) && notice.claimRefs.some(claimRef => same(claimRef, claim)));
    return {
      invalid: current.invalidRows.length > 0,
      notice: current.rows.find(notice => hasText(notice.reason) && calendarDate(notice.date) &&
        notice.date <= asOf && lookup(graph, 'evidence', notice.replacementRef, evidence.projectId)),
    };
  }

  function evidenceIssues(evidence, claim, asOf) {
    const issues = [];
    if (!evidence) return [issue('evidence_reference', 'The exact evidence revision is unavailable for this project.')];
    if (evidence.projectId !== claim.projectId) {
      issues.push(issue('project_mismatch', 'Evidence belongs to a different project and has no renewed assessment for this project.'));
    }
    if (evidence.alternativeRef && !scopedSame(evidence.alternativeRef, claim.alternativeRef)) {
      issues.push(issue('alternative_mismatch', 'Evidence is recorded for a different alternative or alternative revision.'));
    }
    if (!hasText(evidence.source) || !hasText(evidence.publisher) || !hasText(evidence.observationPeriod)) {
      issues.push(issue('source_details', 'Source, publisher and observation period are required.'));
    }
    if (!calendarDate(evidence.sourceDate) || evidence.sourceDate > asOf) {
      issues.push(issue('source_date', 'Source date is missing, invalid or after the assessment date.'));
    }
    if (evidence.effectiveFrom && (!calendarDate(evidence.effectiveFrom) || evidence.effectiveFrom > asOf)) {
      issues.push(issue('not_yet_effective', 'Evidence is outside its recorded effective period.'));
    }
    if (evidence.expiresOn && (!calendarDate(evidence.expiresOn) || evidence.expiresOn < asOf)) {
      issues.push(issue('expired', 'Evidence has expired or has an invalid expiry date.'));
    }
    if (!hasText(evidence.type) || (contextOnlyTypes.has(evidence.type) && !regionalKinds.has(claim.kind))) {
      issues.push(issue('inferential_scope', 'A mapped observation, estimate or regional proxy cannot establish this claim.'));
    }
    if (inputOnlyTypes.has(evidence.type) && !internalClaimKinds.has(claim.kind)) {
      issues.push(issue('input_scope', 'A project requirement or assumption cannot establish an external claim.'));
    }
    return issues;
  }

  function qualifyLink(link, evidence, claim, { graph, asOf, eligibleEvidenceTypes = [] } = {}) {
    if (!claim || !link || !calendarDate(asOf)) {
      return { eligible: false, stale: false, contextual: false, invalid: true,
        issues: [issue('invalid_input', 'A claim, argument and valid assessment date are required.')] };
    }
    const issues = evidenceIssues(evidence, claim, asOf);
    const contextual = link.relationship === 'contextualises';
    const invalidReference = !evidence || !same(link.claimRef, claim) || !same(link.evidenceRef, evidence) ||
      link.projectId !== claim.projectId || !relationships.has(link.relationship);
    if (invalidReference) issues.push(issue('argument_reference', 'The argument does not bind the exact project claim and evidence revisions.'));
    const reviewer = reviewerFor(graph, link.reviewerRef, claim.projectId);
    if (!reviewer || !calendarDate(link.reviewDate) || link.reviewDate > asOf ||
        (evidence && link.reviewDate < evidence.sourceDate)) {
      issues.push(issue('review_record', 'A qualified reviewer role and applicable review date are required.'));
    }
    if (!hasText(link.rationale)) issues.push(issue('inferential_argument', 'The relationship requires an explicit inferential argument.'));
    for (const dimension of qualificationDimensions) {
      if (!policyJudgementPasses(link.qualifications?.[dimension])) {
        issues.push(issue(dimension, link.qualifications?.[dimension]?.reason || 'Qualification is not recorded as passed.'));
      }
    }
    if (!policyJudgementPasses(link.adequacy)) {
      issues.push(issue('adequacy', link.adequacy?.reason || 'Link-level adequacy is unresolved.'));
    }
    if (!policyJudgementPasses(link.policyEligibility)) {
      issues.push(issue('policy_eligibility', link.policyEligibility?.reason || 'Policy eligibility is unresolved.'));
    }
    if (Array.isArray(eligibleEvidenceTypes) && eligibleEvidenceTypes.length &&
        !eligibleEvidenceTypes.includes(evidence?.type)) {
      issues.push(issue('obligation_evidence_type', 'This evidence type is outside the obligation eligibility rule.'));
    }
    const supersession = evidence && activeEvidenceSupersession(graph, evidence, claim, asOf);
    if (supersession?.invalid) issues.push(issue('supersession_lineage', 'The applicable source supersession revisions are ambiguous.'));
    if (supersession?.notice) issues.push(issue('superseded_evidence', supersession.notice.reason));
    const stale = Boolean(supersession?.notice) || issues.some(item => item.code === 'expired');
    return { eligible: !contextual && !issues.length, stale, contextual,
      invalid: invalidReference || supersession?.invalid === true, issues,
      reviewerAssertion: !!reviewer, independentlyAuthenticated: false,
      supersession: supersession?.notice ? ref(supersession.notice) : null };
  }

  function recordedCondition(graph, item, context, asOf) {
    const condition = item && typeof item === 'object' ? item : {};
    const evidence = lookup(graph, 'evidence', condition.evidenceRef, context.projectId);
    const owner = lookup(graph, 'roles', condition.ownerRef, context.projectId);
    const hasEvidence = !!evidence && !evidenceIssues(
      evidence, { ...context, kind: 'condition_fulfilment' }, asOf,
    ).length && hasText(condition.verificationRationale) && reviewerFor(graph, condition.reviewerRef, context.projectId) &&
      calendarDate(condition.reviewDate) && condition.reviewDate <= asOf && condition.reviewDate >= evidence.sourceDate;
    const complete = hasText(condition.description) && !!owner && hasText(owner.name) &&
      calendarDate(condition.deadline) && condition.deadline >= asOf &&
      hasText(condition.exposure) && hasText(condition.stopTrigger);
    return { description: condition.description || 'Unspecified condition',
      satisfied: condition.satisfied === true && !!hasEvidence,
      bounded: complete, legalOrSafety: condition.legalOrSafety === true || condition.nonWaivable === true,
      owner: owner ? ref(owner) : null, deadline: condition.deadline || null,
      exposure: condition.exposure || null, stopTrigger: condition.stopTrigger || null };
  }

  function materialContraCanMatter(argument) {
    if (argument.supersession) return false;
    if (argument.eligible) return argument.conditions.some(condition => !condition.satisfied);
    return !argument.issues.some(item => ['alternative_mismatch', 'project_mismatch'].includes(item.code)) &&
      argument.scopeCompatibility !== 'fail';
  }

  function classifyClaim(graph, claimRef, { asOf, eligibleEvidenceTypes = [] } = {}) {
    const projectId = graph?.project?.id;
    const claim = lookup(graph, 'claims', claimRef, projectId);
    if (!matchClaimScope(graph, claim) || !calendarDate(asOf)) {
      return { claimRef: claimRef ?? null, status: 'unresolved', label: labels.unresolved, invalid: true,
        arguments: [], conditions: [], findings: [issue('claim_context', 'Exact claim, alternative and assessment date are required.')] };
    }
    const current = currentRows(list(graph, 'links'), link => same(link?.claimRef, claim));
    const argumentsList = current.rows.concat(current.invalidRows).map(link => {
      const evidence = lookup(graph, 'evidence', link.evidenceRef, projectId);
      const quality = qualifyLink(link, evidence, claim, { graph, asOf, eligibleEvidenceTypes });
      const conditions = (Array.isArray(link.conditions) ? link.conditions : [])
        .map(condition => recordedCondition(graph, condition, claim, asOf));
      const invalidLineage = current.invalidRows.includes(link);
      if (invalidLineage) quality.issues.push(issue('argument_lineage', 'This exact claim argument has an ambiguous or invalid revision chain.'));
      return { linkRef: isRef(link) ? ref(link) : null, evidenceRef: link.evidenceRef, relationship: link.relationship,
        material: link.material === true, scopeCompatibility: link.qualifications?.geographic?.status,
        ...quality, conditions, invalid: quality.invalid || invalidLineage,
        eligible: quality.eligible && !invalidLineage };
    });
    const invalid = argumentsList.some(argument => argument.invalid);
    const grounds = argumentsList.filter(argument => argument.eligible && !argument.invalid);
    const supporting = grounds.filter(argument => argument.relationship === 'supports');
    const contradicted = grounds.some(argument => argument.relationship === 'contradicts' &&
      argument.conditions.every(condition => condition.satisfied));
    const contrary = argumentsList.filter(argument => argument.relationship === 'contradicts' &&
      (argument.material || argument.eligible) && materialContraCanMatter(argument));
    const pendingImpact = list(graph, 'changeImpacts').find(impact => impact?.projectId === projectId &&
      impact.state === 'pending' && Array.isArray(impact.claimRefs) &&
      impact.claimRefs.some(reference => same(reference, claim)) && hasText(impact.reason));
    const changeReason = claim.stale === true
      ? claim.staleReason || 'The claim context changed and requires review.'
      : pendingImpact?.reason;
    const staleBasis = !!changeReason || argumentsList.some(argument => argument.stale && !argument.contextual);
    const allConditional = supporting.length > 0 && supporting.every(argument =>
      argument.conditions.some(condition => !condition.satisfied));
    const conditions = allConditional ? supporting.flatMap(argument => argument.conditions) : [];
    let status = 'unresolved';
    if (invalid) status = 'unresolved';
    else if (changeReason) status = 'stale';
    else if (contradicted && supporting.length && !allConditional) status = 'conflicting';
    else if (contradicted) status = 'contradicted';
    else if (contrary.length && (supporting.length || contrary.some(argument => !argument.stale))) status = 'unresolved';
    else if (supporting.length) status = allConditional ? 'conditional' : 'supported';
    else if (staleBasis) status = 'stale';
    const findings = [];
    if (invalid) findings.push(issue('invalid_argument', 'An argument has an invalid or duplicate exact reference.'));
    if (contrary.length) findings.push(issue('unresolved_material_contrary', 'Material contrary evidence remains in the record and requires review.'));
    if (changeReason) findings.push(issue('change_impact', changeReason));
    if (staleBasis && !changeReason) {
      findings.push(issue('stale_basis', 'An earlier evidential basis has expired or been superseded.'));
    }
    if (!grounds.length && !invalid) findings.push(issue('no_eligible_arguments', 'No qualifying argument establishes this proposition.'));
    return { claimRef: ref(claim), status, label: labels[status], invalid, conditions, arguments: argumentsList, findings };
  }

  function obligationStatus(claims, aggregation) {
    const states = claims.map(claim => claim.status);
    if (aggregation === 'any' && states.includes('supported')) return 'supported';
    const contradiction = aggregation === 'any' ? states.every(state => state === 'contradicted') :
      states.includes('contradicted');
    if (contradiction) return 'contradicted';
    for (const status of ['conflicting', 'stale', 'unresolved', 'conditional']) {
      if (states.includes(status)) return status;
    }
    return 'supported';
  }

  function applicabilityAccepted(graph, record, action, asOf, protectedDuty) {
    const review = record.applicabilityReview;
    const reviewer = reviewerFor(graph, review?.reviewerRef, action.projectId);
    return record.applicability === 'not_applicable' && !protectedDuty &&
      !!reviewer && hasText(review?.reason) && calendarDate(review?.date) && review.date <= asOf;
  }

  function obligationScope(graph, obligation, claim, asOf) {
    const normalize = value => hasText(value) ? value.trim().toLowerCase().replace(/\s+/g, ' ') : null;
    const matching = (Array.isArray(obligation.claimScopeReviews) ? obligation.claimScopeReviews : [])
      .filter(review => same(review?.claimRef, claim));
    const review = matching.length === 1 ? matching[0] : null;
    const validReview = review && reviewerFor(graph, review.reviewerRef, claim.projectId) &&
      calendarDate(review.reviewDate) && review.reviewDate <= asOf;
    const verdict = (required, recorded, dimension) => {
      if (matching.length > 1) return false;
      if (review?.[dimension]) return Boolean(validReview && policyJudgementPasses(review[dimension]));
      return Boolean(hasText(required) && normalize(required) === normalize(recorded));
    };
    return {
      spatial: verdict(obligation.requiredSpatialScope, claim.spatialScope, 'spatial'),
      temporal: verdict(obligation.requiredTemporalScope, claim.temporalScope, 'temporal'),
    };
  }

  function evaluateObligation(graph, row, action, policy, asOf) {
    const findings = [];
    const requirement = lookup(graph, 'requirements', row.requirementRef, action.projectId);
    const refs = Array.isArray(row.claimRefs) ? row.claimRefs : [];
    const invalidAggregation = !['all', 'any'].includes(row.aggregation) ||
      (row.aggregation === 'any' && (!policy?.allowsAny || !hasText(row.alternativeRouteRationale)));
    const hasEvidenceRule = Array.isArray(row.eligibleEvidenceTypes) && row.eligibleEvidenceTypes.length > 0 &&
      row.eligibleEvidenceTypes.every(hasText);
    if (!requirement || !refs.length || invalidAggregation || !criticalities.has(row.criticality)) {
      findings.push(issue('obligation_configuration', 'The obligation requires a valid requirement, claim set, criticality and permitted aggregation.'));
    }
    if (!hasEvidenceRule || !hasText(row.requiredSpatialScope) || !hasText(row.requiredTemporalScope)) {
      findings.push(issue('obligation_eligibility', 'The obligation requires an eligibility rule and stated spatial and temporal scope.'));
    }
    if (refs.some((claimRef, index) => refs.findIndex(reference => same(reference, claimRef)) !== index)) {
      findings.push(issue('duplicate_claim_reference', 'The obligation repeats a claim reference.'));
    }
    const claims = refs.map(claimRef => {
      const claim = lookup(graph, 'claims', claimRef, action.projectId);
      const relationship = claim && Array.isArray(claim.requirementLinks) &&
        claim.requirementLinks.some(link => same(link.requirementRef, row.requirementRef) && hasText(link.part));
      const scopeMatches = claim && (action.alternativeRef === null || scopedSame(claim.alternativeRef, action.alternativeRef));
      if (!scopeMatches || !relationship) {
        findings.push(issue('claim_scope', 'A referenced claim lacks the exact requirement relationship or action alternative scope.'));
      }
      const result = classifyClaim(graph, claimRef, { asOf, eligibleEvidenceTypes: row.eligibleEvidenceTypes });
      if (!claim || result.invalid) return result;
      const scope = obligationScope(graph, row, claim, asOf);
      if (scope.spatial && scope.temporal) return { ...result, obligationScope: scope };
      return { ...result, propositionStatus: result.status, status: 'unresolved', label: labels.unresolved,
        obligationScope: scope,
        findings: result.findings.concat(issue('obligation_scope_fit',
          'The claim’s spatial or temporal coverage needs a qualified review for this obligation.')) };
    });
    const protectedDuty = row.nonWaivable === true || row.legalOrSafety === true ||
      requirement?.nonWaivable === true || requirement?.legalOrSafety === true;
    const applicable = !applicabilityAccepted(graph, row, action, asOf, protectedDuty);
    if (row.applicability === 'not_applicable' && applicable) {
      findings.push(issue('invalid_not_applicable', 'The disposition requires an appropriate review with reason and cannot waive a protected duty.'));
    }
    const conditions = (Array.isArray(row.conditions) ? row.conditions : [])
      .map(condition => recordedCondition(graph, condition, action, asOf));
    let status = 'unresolved';
    const invalid = findings.length > 0 || claims.some(claim => claim.invalid);
    if (!invalid) {
      status = applicable ? obligationStatus(claims, row.aggregation) : 'not_applicable';
      if (status === 'supported' && conditions.some(condition => !condition.satisfied)) status = 'conditional';
    }
    const activeConditions = conditions.concat(status === 'conditional'
      ? claims.filter(claim => claim.status === 'conditional').flatMap(claim => claim.conditions)
      : []);
    return {
      obligationRef: ref(row), requirementRef: row.requirementRef, rationale: row.rationale || null, status,
      criticality: row.criticality, aggregation: row.aggregation, nonWaivable: protectedDuty, applicable,
      invalid, findings, conditions: activeConditions, claims,
    };
  }

  function applyDependencies(rows, results) {
    function resolve(index, visiting) {
      const row = rows[index];
      const result = results[index];
      if (visiting.has(index)) {
        result.invalid = true;
        result.findings.push(issue('dependency_cycle', 'A dependency loop requires correction.'));
        return result;
      }
      if (visited.has(index)) return result;
      const dependencies = Array.isArray(row.dependencies) ? row.dependencies : [];
      for (const reference of dependencies) {
        const dependencyIndex = rows.findIndex(candidate => same(candidate, reference));
        const path = new Set(visiting).add(index);
        const dependency = dependencyIndex < 0 ? null : resolve(dependencyIndex, path);
        if (!dependency || dependency.invalid) {
          result.invalid = true;
          result.findings.push(issue('dependency_reference', 'A required obligation dependency is missing or invalid.'));
        } else if (!['supported', 'not_applicable'].includes(dependency.status)) {
          result.findings.push(issue('dependency_blocker', 'A required dependency has an unresolved outcome.'));
          if (result.status === 'supported' || result.status === 'conditional') result.status = 'unresolved';
        }
      }
      if (result.invalid) result.status = 'unresolved';
      visited.add(index);
      return result;
    }
    const visited = new Set();
    for (const [index] of rows.entries()) resolve(index, new Set());
  }

  function assess(graph, actionRef, { asOf } = {}) {
    const projectId = graph?.project?.id;
    const action = lookup(graph, 'actions', actionRef, projectId);
    const blockers = [];
    const profile = profiles.find(item => item.id === action?.profileId);
    const policy = action && lookup(graph, 'policies', action.policyRef, projectId);
    const authority = action ? authorityFor(graph, action) : { role: null, state: 'missing' };
    const validAction = !!action && !!profile && calendarDate(asOf) &&
      matchAlternative(graph, action.alternativeRef, projectId);
    if (!validAction) blockers.push(issue('action_scope', 'An exact action, valid alternative scope and assessment date are required.'));
    if (!policy || policy.profileId !== profile?.id ||
        typeof policy.allowsConditionalReview !== 'boolean' || typeof policy.allowsAny !== 'boolean') blockers.push(issue('policy', 'The exact applicable policy revision is missing or invalid.'));
    if (authority.state === 'missing') blockers.push(issue('authority', 'Documented authority or delegation is required for assessment.'));
    const outsideScope = profile?.external === true || authority.state === 'outside_scope' || policy?.outsideScope === true;
    const current = currentRows(list(graph, 'obligations'), item => same(item?.actionRef, action));
    const rows = current.rows.concat(current.invalidRows.filter(isRef));
    if (current.invalidRows.length) blockers.push(issue('obligation_identity', 'The action has ambiguous or invalid obligation revisions.'));
    const obligations = rows.map(row => {
      if (row.projectId === projectId) return evaluateObligation(graph, row, action, policy, asOf);
      return { obligationRef: ref(row), status: 'unresolved', applicable: true, invalid: true,
        findings: [issue('obligation_scope', 'An obligation belongs to a different project.')], conditions: [], claims: [] };
    });
    for (const obligation of obligations) obligation.beforeDependencies = obligation.status;
    applyDependencies(rows, obligations);
    const applicableMandatory = obligations.filter(item => item.criticality === 'mandatory' && item.applicable);
    if (!applicableMandatory.length) blockers.push(issue('mandatory_obligations', 'At least one applicable mandatory obligation is required.'));
    if (obligations.some(item => item.invalid)) blockers.push(issue('invalid_obligations', 'The obligation graph includes an unresolved or invalid reference or rule.'));
    const mandatoryContradicted = applicableMandatory.filter(item => item.status === 'contradicted');
    const mandatoryOpen = applicableMandatory.filter(item => item.status !== 'supported' && item.status !== 'contradicted');
    const conditionalOpen = obligations.filter(item => item.applicable && item.criticality === 'conditional' &&
      item.status !== 'supported');
    const unresolved = [...mandatoryOpen, ...conditionalOpen];
    const conditions = unresolved.flatMap(item => item.conditions.filter(condition => !condition.satisfied));
    const conditionalEligible = !!policy?.allowsConditionalReview && authority.state === 'recorded' &&
      authority.role?.authority?.allowsConditionalReview === true && unresolved.length > 0 &&
      unresolved.every(item => item.status === 'conditional' && !item.nonWaivable && item.conditions.length > 0) &&
      conditions.length > 0 && conditions.every(condition => condition.bounded && !condition.legalOrSafety);
    if (outsideScope) blockers.push(issue('outside_scope', 'This action requires referral to the relevant external or organisational authority.'));
    const invalid = blockers.some(item => item.code !== 'outside_scope');
    let status;
    if (invalid) status = 'not_assessable';
    else if (outsideScope) status = 'outside_scope_refer';
    else if (mandatoryContradicted.length) status = 'incompatibility_identified';
    else if (conditionalEligible) status = 'conditional_review_only';
    else if (unresolved.length) status = 'evidence_not_sufficient';
    else status = 'evidential_basis_supported_for_review';

    return {
      schemaVersion, policyVersion: version, actionRef: action ? ref(action) : actionRef ?? null,
      policyRef: policy ? ref(policy) : action?.policyRef ?? null, profileId: profile?.id ?? null,
      assessmentDate: asOf ?? null, status, label: labels[status], blockers, obligations,
      statusVector: {
        invalidContext: invalid, outsideScope, authorityState: authority.state,
        contradictedMandatory: mandatoryContradicted.map(item => item.obligationRef),
        unresolvedMandatory: mandatoryOpen.map(item => item.obligationRef),
        unresolvedConditional: conditionalOpen.map(item => item.obligationRef), conditionalEligible,
      },
      conditions, humanDecisionRequired: true, authorisedDecision: null,
    };
  }

  return Object.freeze({
    version, schemaVersion, profiles, labels, qualificationDimensions, qualifyLink, classifyClaim, assess,
  });
});
