/* Versioned project-scoped RCEA records and prospective assessment custody. */
(function (root, factory) {
  const getPolicy = typeof module !== 'undefined' && module.exports
    ? () => require('./eatif-policy.js') : () => root.SiteEatifPolicy;
  const api = factory(getPolicy);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SiteEatifDomain = api;
})(typeof window === 'undefined' ? null : window, function (getPolicy) {
  'use strict';

  const schemaVersion = 'site.eatif.rcea-project.v1';
  const collections = Object.freeze(['alternatives', 'roles', 'requirements', 'claims', 'evidence',
    'links', 'policies', 'actions', 'obligations', 'tasks', 'supersessions', 'assessments', 'decisions', 'reviews']);
  const types = Object.freeze(['direct_observation','documentary_statement','model_estimate','proxy',
    'assumption','user_requirement','external_review_assertion']);
  const roles = Object.freeze(['sponsor','decision_owner','coordinator','evidence_holder','verifier','challenger','steward']);
  const identityPattern = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,99}$/;
  const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  const same = (a, b) => canonical(a) === canonical(b);
  const ref = x => ({ id: x.id, revisionId: x.revisionId });
  const key = x => x.id + '/' + x.revisionId;
  const resolves = (rows, target) => target && rows.find(row => row.id === target.id && row.revisionId === target.revisionId);
  const latest = rows => [...new Map(rows.map(row => [row.id, row])).values()];
  const oneOf = (val, values, label) => { if (!values.includes(val)) throw new Error(label + ' has an unsupported value.'); };

  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (plain(value)) return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
    return JSON.stringify(value ?? null);
  }

  function safeTree(value, depth = 0) {
    if (depth > 64) throw new Error('RCEA record nesting exceeds the supported limit.');
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('RCEA numbers must be finite.');
    if (Array.isArray(value)) {
      if (value.length > 1200) throw new Error('RCEA record list exceeds the supported limit.');
      value.forEach(item => safeTree(item, depth + 1));
    } else if (plain(value)) {
      const prototype = Object.getPrototypeOf(value);
      if (prototype !== Object.prototype && prototype !== null) throw new Error('RCEA records must use plain JSON objects.');
      for (const [field, item] of Object.entries(value)) {
        if (['__proto__', 'prototype', 'constructor'].includes(field)) throw new Error('Reserved RCEA field name.');
        safeTree(item, depth + 1);
      }
    } else if (!['string', 'number', 'boolean'].includes(typeof value) && value !== null) {
      throw new Error('RCEA records must contain supported JSON values.');
    }
  }

  function text(value, label, required = true) {
    if (typeof value !== 'string' || value.length > 12000 || (required && !value.trim())) {
      throw new Error(label + ' must be ' + (required ? 'non-empty ' : '') + 'bounded text.');
    }
  }
  function id(value, label) { if (typeof value !== 'string' || !identityPattern.test(value)) throw new Error('Invalid ' + label + '.'); }
  function date(value, label) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value) throw new Error('Invalid ' + label + ' date.');
  }
  function list(value, label, minimum = 0) {
    if (!Array.isArray(value) || value.length < minimum) throw new Error(label + ' needs at least ' + minimum + ' entries.');
  }
  function fields(row, names) { for (const name of names) text(row[name], name); }
  function optionalText(row, names) { for (const name of names) if (row[name] !== undefined && row[name] !== null) text(row[name], name, false); }

  function blank(projectId, {name = '', objectives = '', sponsor = '', scope = '', timeHorizon = '', fictional = false} = {}) {
    id(projectId, 'project ID');
    return {schemaVersion, project: {id: projectId, name, objectives, sponsor, scope, timeHorizon, fictional},
      ...Object.fromEntries(collections.map(name => [name, []]))};
  }

  function validate(input, expectedId, {history = true} = {}) {
    safeTree(input);
    if (!plain(input) || input.schemaVersion !== schemaVersion || !plain(input.project)) throw new Error('Unsupported RCEA project schema.');
    const {project} = input;
    id(project.id, 'RCEA project ID');
    if (expectedId && expectedId !== project.id) throw new Error('RCEA graph project ownership does not match.');
    for (const f of ['name','objectives','sponsor','scope','timeHorizon']) text(project[f], f, false);
    if (typeof project.fictional !== 'boolean') throw new Error('The project must record its fictional status.');

    const indexes = {};
    for (const name of collections) {
      list(input[name], name);
      indexes[name] = new Map();
      const seen = new Map();
      for (const row of input[name]) {
        if (!plain(row) || row.projectId !== project.id) throw new Error(name + ' contains a row without matching project ownership.');
        id(row.id, name + ' identity'); id(row.revisionId, name + ' revision');
        if (indexes[name].has(key(row))) throw new Error(name + ' has a duplicate revision ' + key(row) + '.');
        const prior = seen.get(row.id);
        if (prior) {
          if (!same(row.previousRef, ref(prior))) throw new Error(name + ' revision must reference the immediately preceding revision.');
          text(row.changeReason, 'Revision reason');
        } else if (row.previousRef !== undefined && row.previousRef !== null) {
          throw new Error(name + ' initial revision cannot reference a predecessor.');
        }
        indexes[name].set(key(row), row);
        seen.set(row.id, row);
      }
    }

    function resolve(target, collection, optional = false) {
      if (optional && (target === null || target === undefined)) return null;
      if (!plain(target)) throw new Error('Missing exact ' + collection + ' reference.');
      id(target.id, collection + ' reference ID'); id(target.revisionId, collection + ' reference revision');
      const item = indexes[collection].get(key(target));
      if (!item) throw new Error('Unresolved exact ' + collection + ' reference ' + key(target) + '.');
      return item;
    }
    function resolveList(items, collection, minimum = 0) {
      list(items, collection, minimum);
      if (new Set(items.map(item => item && key(item))).size !== items.length) throw new Error('Duplicate ' + collection + ' references.');
      return items.map(item => resolve(item, collection));
    }
    function referenceScope(a, b, label) {
      if (a && b && !same(a, b)) throw new Error(label + ' must refer to the same alternative and revision.');
    }
    function conditions(items = []) {
      list(items, 'conditions');
      for (const item of items) {
        fields(item, ['description','exposure','stopTrigger']);
        if (typeof item.satisfied !== 'boolean') throw new Error('A condition requires explicit satisfaction state.');
        resolve(item.ownerRef, 'roles'); date(item.deadline, 'condition deadline');
        if (item.satisfied) {
          resolve(item.evidenceRef, 'evidence'); resolve(item.reviewerRef, 'roles');
          date(item.reviewDate, 'condition review'); fields(item, ['verificationRationale']);
        }
      }
    }

    for (const row of input.alternatives) {
      fields(row, ['siteReference','spatialPrecision']);
      oneOf(row.spatialPrecision, ['regional_cell','indicative_site','parcel','project_scope'], 'Spatial precision');
      optionalText(row, ['name','assumptions','regionalCellId']);
      if (row.spatialPrecision === 'regional_cell' && !/^JNS-\d{5}$/.test(row.siteReference)) {
        throw new Error('A regional cell reference requires a study cell ID.');
      }
    }
    for (const row of input.roles) {
      fields(row, ['name']);
      list(row.roles, 'recorded roles', 1);
      row.roles.forEach(role => oneOf(role, roles, 'Governance role'));
      optionalText(row, ['conflicts','independenceLimits','expertise']);
      if (row.authority !== undefined && row.authority !== null) {
        oneOf(row.authority.type, ['organisational','statutory'], 'Authority basis');
        fields(row.authority, ['reference','scope']);
        list(row.authority.profileIds, 'delegated profiles', 1);
        row.authority.profileIds.forEach(profile => oneOf(profile, ['A1','A2','A3','A4','A5','A6','A7'], 'Action profile'));
        if (row.authority.alternativeRefs) {
          list(row.authority.alternativeRefs,'delegated alternatives',1);
          row.authority.alternativeRefs.forEach(item=>resolve(item,'alternatives',true));
        }
        if (row.authority.actionRefs) resolveList(row.authority.actionRefs,'actions',1);
      }
    }
    for (const row of input.requirements) {
      fields(row, ['specification','owner','changeReason']); date(row.effectiveDate, 'requirement effective');
      if ((typeof row.condition !== 'string' && typeof row.condition !== 'number') || row.condition === '') throw new Error('A requirement needs a threshold or qualitative condition.');
      optionalText(row, ['units','operatorField']);
      if (row.operatorField && !/^(identity|electrical|water|cooling|telecom|land)\.[a-z0-9_]+$/.test(row.operatorField)) throw new Error('Unknown operator requirement field syntax.');
      resolveList(row.alternativeRefs, 'alternatives');
    }
    for (const row of input.claims) {
      fields(row, ['proposition','kind','metric','spatialScope','temporalScope','statusRationale']);
      optionalText(row, ['assumptions','recordedStatus']);
      const alternative = resolve(row.alternativeRef, 'alternatives', true);
      list(row.requirementLinks, 'requirement links', 1);
      for (const link of row.requirementLinks) {
        fields(link, ['part']);
        const requirement = resolve(link.requirementRef, 'requirements');
        if (requirement.alternativeRefs.length && !requirement.alternativeRefs.some(item => same(item, row.alternativeRef))) {
          throw new Error('Claim scope is outside the linked requirement scope.');
        }
      }
      if (!alternative && row.spatialScope.toLowerCase() === 'parcel') throw new Error('A parcel claim needs an identified alternative.');
    }
    for (const row of input.evidence) {
      fields(row, ['source','publisher','observationPeriod','geographicScope','projectScope','method','limitations','rights']);
      oneOf(row.type, types, 'Evidence type');
      date(row.sourceDate, 'source');
      if (row.retrievedOn) date(row.retrievedOn, 'retrieval');
      if (row.effectiveFrom) date(row.effectiveFrom, 'evidence effective');
      if (row.expiresOn) date(row.expiresOn, 'evidence expiry');
      if (row.expiresOn && row.expiresOn < (row.effectiveFrom || row.sourceDate)) throw new Error('Evidence expiry precedes its effective date.');
      optionalText(row, ['units','reference','contentHash','authenticationReference']);
      resolve(row.alternativeRef, 'alternatives', true);
    }
    const qualifications = ['authority','provenance','currency','geographic','project','metric','method','completeness','relevance','review','rights'];
    function judgement(item, field) {
      if (!plain(item)) throw new Error(field + ' needs a recorded judgement.');
      oneOf(item.status, ['pass','fail','unknown'], field);
      text(item.reason, field + ' reason');
    }
    for (const row of input.links) {
      const claim = resolve(row.claimRef, 'claims'), evidence = resolve(row.evidenceRef, 'evidence');
      oneOf(row.relationship, ['supports','contradicts','contextualises'], 'Argument relationship');
      fields(row, ['rationale','scopeCompatibility']); resolve(row.reviewerRef, 'roles'); date(row.reviewDate, 'argument review');
      if (typeof row.material !== 'boolean') throw new Error('Argument materiality must be recorded.');
      if (!plain(row.qualifications)) throw new Error('Argument qualification register is missing.');
      for (const q of qualifications) judgement(row.qualifications[q], q);
      judgement(row.adequacy, 'Argument adequacy'); judgement(row.policyEligibility, 'Policy eligibility');
      if (evidence.alternativeRef && !same(claim.alternativeRef, evidence.alternativeRef) &&
          row.qualifications.geographic.status === 'pass' && row.relationship !== 'contextualises') {
        throw new Error('A mismatched alternative cannot qualify as substantive evidence.');
      }
      conditions(row.conditions);
    }
    for (const [index,row] of input.policies.entries()) {
      fields(row, ['name','scope','rationale']);
      oneOf(row.profileId, ['A1','A2','A3','A4','A5','A6','A7'], 'Policy profile');
      for (const flag of ['allowsAny','allowsConditionalReview']) if (typeof row[flag] !== 'boolean') throw new Error(flag + ' must be explicit.');
      if (row.outsideScope !== undefined && typeof row.outsideScope !== 'boolean') throw new Error('Policy scope exclusion must be Boolean.');
      if (row.continuations !== undefined) {
        list(row.continuations, 'policy continuations');
        for (const approval of row.continuations) {
          const earlier = resolve(approval.policyRef, 'policies');
          if (earlier.id !== row.id || input.policies.indexOf(earlier) >= index) {
            throw new Error('Continued use must identify an earlier revision of the same policy.');
          }
          resolve(approval.actionRef, 'actions'); resolve(approval.authorityRef, 'roles');
          fields(approval, ['reason','reference']);
          date(approval.approvedOn, 'continuation approval'); date(approval.expiresOn, 'continuation expiry');
          if (approval.expiresOn < approval.approvedOn) throw new Error('Policy continuation expires before approval.');
        }
      }
    }
    for (const row of input.actions) {
      fields(row, ['purpose','commitment','cost','reversibility']); date(row.deadline, 'action deadline');
      oneOf(row.profileId, ['A1','A2','A3','A4','A5','A6','A7'], 'Action profile');
      resolve(row.alternativeRef, 'alternatives', true); resolve(row.authorityRef, 'roles', true);
      const policy = resolve(row.policyRef, 'policies', true);
      if (policy && policy.profileId !== row.profileId) throw new Error('The action and policy refer to different profiles.');
    }
    for (const row of input.obligations) {
      const action = resolve(row.actionRef, 'actions');
      resolve(row.requirementRef, 'requirements');
      const claims = resolveList(row.claimRefs, 'claims', 1);
      for (const claim of claims) {
        referenceScope(action.alternativeRef, claim.alternativeRef, 'Action and claim');
        if (action.alternativeRef && !claim.alternativeRef) throw new Error('An alternative-specific obligation requires scoped claims.');
        if (!claim.requirementLinks.some(link => same(link.requirementRef, row.requirementRef))) throw new Error('Obligation claim does not bind the exact requirement revision.');
      }
      oneOf(row.criticality, ['mandatory','conditional','preference'], 'Obligation criticality');
      oneOf(row.aggregation, ['all','any'], 'Claim aggregation');
      oneOf(row.applicability, ['applicable','not_applicable'], 'Obligation applicability');
      fields(row, ['rationale','requiredSpatialScope','requiredTemporalScope']); date(row.dueDate, 'obligation due');
      if (typeof row.nonWaivable !== 'boolean') throw new Error('State whether the obligation is non-waivable.');
      if (row.aggregation === 'any') fields(row, ['alternativeRouteRationale']);
      if (row.claimScopeReviews) {
        list(row.claimScopeReviews,'claim scope reviews');
        for (const review of row.claimScopeReviews) {
          const claim = resolve(review.claimRef,'claims');
          if (!row.claimRefs.some(item=>same(item,ref(claim)))) throw new Error('Scope review must bind an obligation claim.');
          resolve(review.reviewerRef,'roles'); date(review.reviewDate,'scope review');
          judgement(review.spatial,'Spatial scope'); judgement(review.temporal,'Temporal scope');
        }
      }
      if (row.applicability === 'not_applicable') {
        if (row.nonWaivable) throw new Error('A non-waivable obligation cannot be marked not applicable.');
        resolve(row.applicabilityReview?.reviewerRef, 'roles'); fields(row.applicabilityReview, ['reason']); date(row.applicabilityReview.date, 'applicability review');
      }
      list(row.eligibleEvidenceTypes,'eligible evidence types',1);
      row.eligibleEvidenceTypes.forEach(type => oneOf(type, types, 'Evidence eligibility type'));
      for (const dependency of resolveList(row.dependencies || [], 'obligations')) {
        if (!same(dependency.actionRef, row.actionRef)) throw new Error('An obligation dependency must bind the same action revision.');
      }
      conditions(row.conditions);
    }
    const visited = new Set();
    const visiting = new Set();
    function visit(obligation, depth = 0) {
      const k = key(obligation);
      if (visiting.has(k)) throw new Error('Obligation dependency cycle.');
      if (visited.has(k)) return;
      if (depth > 96) throw new Error('Obligation dependency chain exceeds the supported limit.');
      visiting.add(k);
      for (const dependency of obligation.dependencies || []) visit(resolve(dependency,'obligations'), depth + 1);
      visiting.delete(k);
      visited.add(k);
    }
    input.obligations.forEach(item => visit(item));
    for (const row of input.tasks) {
      resolve(row.ownerRef,'roles'); resolve(row.verifierRef,'roles');
      resolveList(row.claimRefs,'claims',1); resolveList(row.obligationRefs,'obligations',1);
      fields(row,['requestedEvidence','materiality','priority','priorityRationale','progress']);
      optionalText(row,['reviewResult','estimatedCost','timing','reversibility']);
      date(row.dueDate,'verification due');
    }
    for (const row of input.supersessions) {
      resolve(row.evidenceRef,'evidence'); resolve(row.replacementRef,'evidence');
      resolveList(row.claimRefs,'claims',1); fields(row,['reason']); date(row.date,'source supersession');
      if (same(row.evidenceRef,row.replacementRef)) throw new Error('Evidence cannot supersede itself.');
    }
    for (const row of input.assessments) {
      fields(row,['rationale','recommendation','createdAt']);
      const historicalAction = resolve(row.actionRef,'actions');
      resolve(row.reviewerRef,'roles');
      const predecessor = resolve(row.predecessorRef,'assessments',true);
      if (predecessor && (predecessor.actionRef.id !== row.actionRef.id || predecessor.createdAt >= row.createdAt)) {
        throw new Error('An assessment successor requires a prior record of the same action.');
      }
      date(row.assessedOn || row.createdAt.slice(0,10),'assessment recorded scope');
      if (!plain(row.snapshot) || !plain(row.snapshot.graph) || !plain(row.snapshot.result) || !plain(row.snapshot.runtime) ||
          !same(row.snapshot.actionRef,row.actionRef) || !same(row.snapshot.reviewerRef,row.reviewerRef) ||
          row.snapshot.recommendation !== row.recommendation || row.snapshot.rationale !== row.rationale ||
          row.snapshot.recordedAt !== row.createdAt) {
        throw new Error('Incomplete or inconsistent prospective assessment snapshot.');
      }
      if (row.snapshot.result.authorisedDecision !== null || row.snapshot.result.humanDecisionRequired !== true ||
          !same(row.snapshot.result.actionRef,row.actionRef) || !same(row.snapshot.result.policyRef,historicalAction.policyRef) ||
          !Array.isArray(row.snapshot.result.obligations)) {
        throw new Error('Historical readiness must preserve the separate decision boundary.');
      }
      if (history) {
        if (!['assessments','decisions','reviews'].every(name => row.snapshot.graph[name]?.length === 0)) throw new Error('Nested historical assessments are not supported.');
        validate(row.snapshot.graph,project.id,{history:false});
        if (!same(resolves(row.snapshot.graph.actions,row.actionRef),resolve(row.actionRef,'actions')) ||
            !same(resolves(row.snapshot.graph.roles,row.reviewerRef),resolve(row.reviewerRef,'roles'))) {
          throw new Error('Historical assessed action or reviewer identity was changed.');
        }
        for (const name of collections.filter(name=>!['assessments','decisions','reviews'].includes(name))) {
          for (const captured of row.snapshot.graph[name]) {
            if (!same(captured,resolve(ref(captured),name))) {
              throw new Error('A historical ' + name + ' revision differs from its retained original.');
            }
          }
        }
        const policy = getPolicy();
        const asOf = row.assessedOn || row.createdAt.slice(0,10);
        const expected = policy.replay(evaluationGraph(row.snapshot.graph,row.snapshot.runtime),row.actionRef,{
          asOf, policyVersion:row.snapshot.result.policyVersion,
        });
        if (!same(expected,row.snapshot.result)) {
          throw new Error('Historical assessment results do not reproduce from the captured records and policy.');
        }
      }
    }
    for (const row of input.decisions) {
      const assessment = resolve(row.assessmentRef,'assessments');
      const authority = resolve(row.authorityRef,'roles');
      const action = resolve(assessment.actionRef,'actions'), delegation = authority.authority;
      if (!authority.roles.includes('decision_owner') || !delegation ||
          !delegation.profileIds.includes(action.profileId) ||
          (delegation.alternativeRefs && !delegation.alternativeRefs.some(item=>same(item,action.alternativeRef))) ||
          (delegation.actionRefs && !delegation.actionRefs.some(item=>same(item,ref(action))))) {
        throw new Error('A recorded disposition requires a documented applicable authority reference.');
      }
      fields(row,['disposition','reason','reference']); optionalText(row,['conditions','dissent']);
      date(row.date,'decision'); 
      if (row.date < (assessment.assessedOn || assessment.createdAt.slice(0,10))) throw new Error('The disposition predates the assessment.');
    }
    for (const row of input.reviews) {
      resolve(row.assessmentRef,'assessments'); resolve(row.reviewerRef,'roles');
      fields(row,['dependency','before','after','reason']); date(row.date,'change review');
    }
    return input;
  }

  function append(graph, collection, data) {
    oneOf(collection, collections, 'RCEA collection');
    const next = clone(graph);
    next[collection].push(clone(data));
    return validate(next, graph.project.id);
  }

  function evaluationGraph(graph, runtime) {
    const current = clone(graph);
    const operator = runtime?.operator || {};
    const latestRefs = Object.fromEntries(['alternatives','requirements','evidence','roles'].map(name =>
      [name,new Map(latest(graph[name]).map(row=>[row.id,ref(row)]))]));
    current.changeImpacts = [];
    for (const claim of current.claims) {
      const reasons = [];
      if (claim.alternativeRef && !same(latestRefs.alternatives.get(claim.alternativeRef.id),claim.alternativeRef)) {
        reasons.push('The alternative or site scope has a newer revision.');
      }
      for (const link of claim.requirementLinks) {
        const requirement = resolves(current.requirements,link.requirementRef);
        if (!requirement) continue;
        if (!same(latestRefs.requirements.get(requirement.id),link.requirementRef)) reasons.push('Requirement ' + requirement.id + ' has a newer revision.');
        if (!requirement.operatorField) continue;
        const [group,field] = requirement.operatorField.split('.');
        const value = operator[group]?.[field] ?? null;
        if (!same(value,requirement.condition)) {
          reasons.push(requirement.operatorField + ' changed from ' + canonical(requirement.condition) + ' to ' + canonical(value) + '.');
        }
      }
      for (const link of latest(current.links).filter(row=>same(row.claimRef,ref(claim)))) {
        if (!same(latestRefs.evidence.get(link.evidenceRef.id),link.evidenceRef)) reasons.push('Evidence ' + link.evidenceRef.id + ' has a newer revision.');
        if (!same(latestRefs.roles.get(link.reviewerRef.id),link.reviewerRef)) reasons.push('The reviewer record ' + link.reviewerRef.id + ' has a newer revision.');
        const evidence = resolves(current.evidence,link.evidenceRef);
        if (evidence?.sourceIdentity && Object.entries(evidence.sourceIdentity).some(([field,value])=>runtime[field]!==value)) {
          reasons.push('Recorded model or dataset identity changed for evidence ' + evidence.id + '.');
        }
      }
      if (reasons.length) current.changeImpacts.push({projectId:graph.project.id,state:'pending',claimRefs:[ref(claim)],reason:reasons.join(' ')});
    }
    return current;
  }

  function finalise(graph, {record, actionRef, reviewerRef, recommendation, rationale, runtime, evaluate = getPolicy().assess, recordedAt, asOf}) {
    validate(graph,graph.project.id);
    text(recommendation,'Analyst recommendation'); text(rationale,'Assessment rationale');
    if (!resolves(graph.actions,actionRef)) throw new Error('Select an exact contemplated action revision.');
    const reviewer = resolves(graph.roles,reviewerRef);
    if (!reviewer || !reviewer.roles.some(role=>['verifier','challenger','coordinator'].includes(role))) {
      throw new Error('Select an investigation coordinator, verifier or challenger for this assessment.');
    }
    date(recordedAt?.slice(0,10),'assessment timestamp');
    const assessedOn = asOf || recordedAt.slice(0,10);
    date(assessedOn,'assessment date');
    fields(runtime,['software','model','dataset']); 
    const policy = getPolicy();
    const captureRuntime = {...runtime,policy:policy.version};
    const assessed = evaluationGraph(graph,captureRuntime);
    assessed.assessments = []; assessed.decisions = []; assessed.reviews = [];
    const result = evaluate(assessed,actionRef,{asOf:assessedOn});
    if (!result || result.policyVersion !== policy.version || result.authorisedDecision !== null) {
      throw new Error('New assessments must use the current policy and preserve the human decision boundary.');
    }
    const snapshot = {graph:assessed, actionRef:clone(actionRef), reviewerRef:clone(reviewerRef), runtime:clone(captureRuntime),
      result:clone(result), recommendation, rationale, recordedAt};
    return append(graph,'assessments',{...record, actionRef, reviewerRef, recommendation, rationale, createdAt:recordedAt, assessedOn, snapshot});
  }

  function changeImpact(graph, assessment, runtime, asOf) {
    const previous = assessment.snapshot.graph;
    const action = resolves(previous.actions,assessment.actionRef);
    const obligations = previous.obligations.filter(row => same(row.actionRef, assessment.actionRef));
    const claimIds = new Set(obligations.flatMap(row => row.claimRefs.map(item => item.id)));
    const affectedClaimIds = [...claimIds];
    const findings = previous.links.filter(row => claimIds.has(row.claimRef.id));
    const evidenceIds = new Set(findings.map(row=>row.evidenceRef.id));
    const changes = [];
    const add = (dependency,before,after,reason) => {
      if (!same(before,after)) changes.push({dependency,before:before ?? null,after:after ?? null,reason});
    };
    function compare(name, ids) {
      const old = new Map(latest(previous[name]).filter(row=>ids.has(row.id)).map(row=>[row.id,row]));
      const now = new Map(latest(graph[name]).filter(row=>ids.has(row.id)).map(row=>[row.id,row]));
      for (const id of ids) {
        const before = old.get(id), after = now.get(id);
        const reason = after?.changeReason && before?.revisionId !== after.revisionId ?
          after.changeReason : 'Recorded dependency or revision changed.';
        add(name + '/' + id,before,after,reason);
      }
    }
    compare('actions',new Set([action.id]));
    compare('alternatives',new Set(action.alternativeRef ? [action.alternativeRef.id] : []));
    compare('roles',new Set([action.authorityRef?.id,assessment.reviewerRef.id,...findings.map(row=>row.reviewerRef.id)].filter(Boolean)));
    compare('policies',new Set(action.policyRef ? [action.policyRef.id] : []));
    compare('claims',claimIds);
    compare('requirements',new Set(obligations.map(row=>row.requirementRef.id)));
    const related = graph.obligations.filter(row=>row.actionRef.id===action.id);
    compare('obligations',new Set([...obligations,...related].map(row=>row.id)));
    compare('links',new Set([...findings,...graph.links.filter(row=>claimIds.has(row.claimRef.id))].map(row=>row.id)));
    compare('evidence',evidenceIds);
    compare('supersessions',new Set([...previous.supersessions,...graph.supersessions].filter(row=>row.claimRefs.some(item=>claimIds.has(item.id))).map(row=>row.id)));
    compare('tasks',new Set([...previous.tasks,...graph.tasks].filter(row=>row.claimRefs.some(item=>claimIds.has(item.id))).map(row=>row.id)));
    for (const e of previous.evidence.filter(row=>evidenceIds.has(row.id))) {
      if (e.expiresOn && (assessment.assessedOn || assessment.createdAt.slice(0,10))<=e.expiresOn && asOf>e.expiresOn) {
        add('expiry/'+e.id,'Within validity window','Expired after '+e.expiresOn,'Qualified evidence expired after this assessment.');
      }
    }
    for (const field of ['policy','model','dataset','transmission']) add('runtime/'+field,assessment.snapshot.runtime[field],runtime[field],'Analytical or policy identity changed.');
    for (const req of previous.requirements.filter(row=>obligations.some(item=>same(item.requirementRef,ref(row))) && row.operatorField)) {
      const [group,field] = req.operatorField.split('.');
      add('operator/'+req.operatorField,assessment.snapshot.runtime.operator?.[group]?.[field],runtime.operator?.[group]?.[field],'A linked project requirement changed.');
    }
    const reviewed = graph.reviews.filter(row=>same(row.assessmentRef,ref(assessment)));
    const reviewedChanges = changes.map(change => ({...change, review:reviewed.find(row=>row.dependency===change.dependency &&
      row.before===canonical(change.before) && row.after===canonical(change.after)) || null}));
    const policy = getPolicy();
    const current = policy.assess(evaluationGraph(graph,runtime),assessment.actionRef,{asOf});
    const applicability = current.applicability.filter(item=>item.level!=='recorded');
    return {changes:reviewedChanges, applicability,
      requiresReassessment:applicability.length > 0 || reviewedChanges.some(change=>!change.review), affectedClaimIds,
      affectedObligationIds:related.map(row=>row.id), affectedTaskIds:graph.tasks.filter(row=>row.claimRefs.some(item=>claimIds.has(item.id))).map(row=>row.id)};
  }

  function remapProject(graph,newId) {
    validate(graph,graph.project.id);
    id(newId,'imported project ID');
    function remap(input) {
      const originId = input.project.id;
      input.project.id=newId;
      if (!input.project.originId) input.project.originId=originId;
      for (const impact of input.changeImpacts || []) impact.projectId=newId;
      for (const name of collections) for(const row of input[name]) {
        row.projectId=newId;
        if (name==='assessments') {
          remap(row.snapshot.graph);
          if(row.snapshot.runtime.operator?.project_id) row.snapshot.runtime.operator.project_id=newId;
        }
      }
      return input;
    }
    return validate(remap(clone(graph)),newId);
  }

  return Object.freeze({schemaVersion,collections,types,roles,blank,validate,append,ref,latest,resolves,canonical,
    evaluationGraph,finalise,changeImpact,remapProject});
});
