/* Current applicability for exact RCEA pins, with explicit versioned replay. */
(function (root, factory) {
  const node = typeof module !== 'undefined' && module.exports;
  const api = factory(node ? require('./eatif-policy-v1.js') : root.SiteEatifPolicy);
  if (node) module.exports = api;
  if (root) root.SiteEatifPolicy = api;
})(typeof window === 'undefined' ? null : window, function (recorded) {
  'use strict';

  const version = 'site.eatif.policy.provisional.v2';
  const { labels } = recorded;
  const list = (graph, collection) => Array.isArray(graph?.[collection]) ? graph[collection] : [];
  const hasText = value => typeof value === 'string' && value.trim().length > 0;
  const isRef = value => hasText(value?.id) && hasText(value?.revisionId);
  const ref = value => isRef(value) ? { id: value.id, revisionId: value.revisionId } : null;
  const same = (a, b) => isRef(a) && isRef(b) && a.id === b.id && a.revisionId === b.revisionId;
  const sameScope = (a, b) => (a === null && b === null) || same(a, b);
  const protectedDuty = row => row?.nonWaivable === true || row?.legalOrSafety === true;
  const materialObligation = row => row.criticality !== 'preference' || protectedDuty(row);

  function date(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  }

  // Find the head without relying on input order or on a sortable revision label.
  function lineage(graph, collection, pinnedRef) {
    if (!isRef(pinnedRef)) return null;
    const rows = list(graph, collection).filter(row => row?.id === pinnedRef.id);
    const byRevision = new Map(rows.map(row => [row.revisionId, row]));
    const pinned = byRevision.get(pinnedRef.revisionId);
    if (!pinned || byRevision.size !== rows.length ||
        rows.some(row => !isRef(row) || row.projectId !== graph?.project?.id)) return null;
    const successors = new Map();
    const roots = [];
    for (const row of rows) {
      if (row.previousRef == null) roots.push(row);
      else if (!isRef(row.previousRef) || row.previousRef.id !== row.id ||
          !byRevision.has(row.previousRef.revisionId) || successors.has(row.previousRef.revisionId)) return null;
      else successors.set(row.previousRef.revisionId, row);
    }
    if (roots.length !== 1) return null;
    let head = roots[0];
    for (let visited = 1; visited <= rows.length; visited++) {
      const successor = successors.get(head.revisionId);
      if (!successor) return visited === rows.length ? { pinned, head } : null;
      head = successor;
    }
    return null;
  }

  function delegationState(role, action) {
    const authority = role?.authority;
    if (!Array.isArray(role?.roles) || !role.roles.includes('decision_owner') || !hasText(role?.name) ||
        !['organisational', 'statutory'].includes(authority?.type) ||
        !hasText(authority.reference) || !hasText(authority.scope) || !Array.isArray(authority.profileIds)) {
      return 'missing';
    }
    if (!authority.profileIds.includes(action.profileId) ||
        (authority.alternativeRefs !== undefined && (!Array.isArray(authority.alternativeRefs) ||
          !authority.alternativeRefs.some(item => sameScope(item, action.alternativeRef)))) ||
        (authority.actionRefs !== undefined && (!Array.isArray(authority.actionRefs) ||
          !authority.actionRefs.some(item => same(item, action))))) return 'outside_scope';
    return 'recorded';
  }

  function continuation(pinned, head, action, authority, asOf) {
    if (!authority || !same(authority.pinned, authority.head) ||
        delegationState(authority.head, action) !== 'recorded' ||
        pinned.outsideScope === true || head.outsideScope === true ||
        head.profileId !== action.profileId || head.scope !== pinned.scope ||
        head.allowsAny !== pinned.allowsAny || head.allowsConditionalReview !== pinned.allowsConditionalReview ||
        !Array.isArray(head.continuations) || !date(asOf)) return null;
    const matching = head.continuations.filter(item => same(item?.policyRef, pinned) && same(item.actionRef, action));
    const approval = matching.length === 1 ? matching[0] : null;
    if (!approval || !same(approval.authorityRef, authority.head) ||
        !date(approval.approvedOn) || !date(approval.expiresOn) ||
        approval.approvedOn > asOf || approval.expiresOn < asOf ||
        !hasText(approval.reason) || !hasText(approval.reference)) return null;
    return approval;
  }

  function assess(graph, actionRef, { asOf } = {}) {
    const actionRevision = lineage(graph, 'actions', actionRef);
    const action = actionRevision?.pinned;
    const applicability = [];
    function finding(level, code, message, pinned, head, obligationRefs, approval) {
      applicability.push({ level, code, message, pinnedRef: ref(pinned), currentRef: ref(head),
        obligationRefs, changeReason: head?.changeReason || null, ...(approval ? { approval } : {}) });
    }
    const obligations = [];
    let authorityState;
    if (action) {
      const anchored = new Map(list(graph, 'obligations').filter(row => same(row?.actionRef, action))
        .map(row => [row.id, row]));
      for (const pin of anchored.values()) {
        const obligation = lineage(graph, 'obligations', pin);
        if (!obligation) {
          finding('invalid', 'obligation_reference', 'An action obligation has an invalid revision chain.', pin, null, [ref(pin)]);
        } else if (same(obligation.head.actionRef, action)) {
          obligations.push(obligation.head);
        } else if (materialObligation(pin) || protectedDuty(lineage(graph, 'requirements', pin.requirementRef)?.head)) {
          finding('invalid', 'obligation_reassigned', 'A material obligation was moved out of the pinned action scope.', pin, obligation.head, [ref(pin)]);
        }
      }
      const affected = [...anchored.values()].map(ref);
      if (!same(action, actionRevision.head)) {
        finding('invalid', 'action_superseded', 'This action revision was superseded. Assess the revised action explicitly.',
          action, actionRevision.head, affected);
      }
      const authority = lineage(graph, 'roles', action.authorityRef);
      if (!authority && action.authorityRef !== null && action.authorityRef !== undefined) {
        authorityState = 'missing';
        finding('invalid', 'authority_reference', 'The pinned authority revision cannot be verified.', action.authorityRef, null, affected);
      } else if (authority && !same(authority.pinned, authority.head)) {
        const state = delegationState(authority.head, action);
        authorityState = state === 'recorded' ? 'missing' : state;
        if (state === 'missing') {
          finding('invalid', 'authority_withdrawn', 'The current authority revision withdraws the recorded delegation.',
            authority.pinned, authority.head, affected);
        } else if (state === 'outside_scope') {
          finding('refer', 'authority_restricted', 'Current delegation excludes this action or alternative.',
            authority.pinned, authority.head, affected);
        } else {
          finding('invalid', 'authority_superseded', 'Authority has a newer revision. Review it and record an exact action reference.',
            authority.pinned, authority.head, affected);
        }
      }
      const policy = lineage(graph, 'policies', action.policyRef);
      if (!policy && action.policyRef !== null && action.policyRef !== undefined) {
        finding('invalid', 'policy_reference', 'The pinned policy revision cannot be verified.', action.policyRef, null, affected);
      } else if (policy && !same(policy.pinned, policy.head)) {
        const approval = continuation(policy.pinned, policy.head, action, authority, asOf);
        if (policy.head.outsideScope === true || policy.head.profileId !== action.profileId) {
          finding('refer', 'policy_outside_scope', 'The current policy excludes this action from scope.',
            policy.pinned, policy.head, affected);
        } else if (approval) {
          finding('recorded', 'policy_continuation_recorded', 'The current policy records bounded continued use of the pinned policy.',
            policy.pinned, policy.head, affected, approval);
        } else {
          finding('invalid', 'policy_superseded', 'The pinned policy was superseded without applicable approval to continue under it.',
            policy.pinned, policy.head, affected);
        }
      }
    } else if (isRef(actionRef)) {
      finding('invalid', 'action_reference', 'The pinned action has an invalid or missing revision chain.', actionRef, null, []);
    }

    const changeImpacts = [...list(graph, 'changeImpacts')];
    const protectedRefs = new Set();
    const claimChanges = [];
    for (const obligation of obligations) {
      const requirement = lineage(graph, 'requirements', obligation.requirementRef);
      if (!requirement) {
        finding('invalid', 'requirement_reference', 'The obligation requirement revision cannot be verified.',
          obligation.requirementRef, null, [ref(obligation)]);
      }
      if (protectedDuty(obligation) || protectedDuty(requirement?.pinned) || protectedDuty(requirement?.head)) {
        protectedRefs.add(obligation);
      }
      for (const claimRef of (Array.isArray(obligation.claimRefs) ? obligation.claimRefs : [])) {
        const claim = lineage(graph, 'claims', claimRef);
        if (!claim) {
          finding('invalid', 'claim_reference', 'The obligation claim revision cannot be verified.', claimRef, null, [ref(obligation)]);
        } else if (!same(claim.pinned, claim.head)) {
          const reason = 'The pinned claim was superseded. Reassess the affected obligation against the revised proposition and its own evidence.';
          // Keep a recorded adverse finding about the exact earlier proposition.
          // It remains visible alongside the applicability blocker for live use.
          const pinnedResult = recorded.classifyClaim(graph, claimRef, { asOf, eligibleEvidenceTypes:obligation.eligibleEvidenceTypes });
          if (!['contradicted', 'conflicting'].includes(pinnedResult.status)) {
            changeImpacts.push({ projectId: action.projectId, state: 'pending', claimRefs: [claimRef], reason });
          }
          claimChanges.push({ obligation, claim, reason });
        }
      }
    }

    const projection = {...graph, changeImpacts,
      obligations: list(graph, 'obligations').map(row => protectedRefs.has(row)
        ? {...row, criticality: 'mandatory', nonWaivable: true} : row)};
    const result = recorded.assess(projection, actionRef, { asOf });
    for (const {obligation, claim, reason} of claimChanges) {
      const evaluated = result.obligations.find(item => same(item.obligationRef, obligation));
      const material = evaluated?.applicable && ['mandatory', 'conditional'].includes(evaluated.criticality);
      finding(material ? 'evidence' : 'recorded', 'claim_superseded', reason, claim.pinned, claim.head, [ref(obligation)]);
      // An authorised ANY rule may identify another route, but revision change still
      // requires a review of the pinned material dependency before a favourable result.
      if (material && evaluated.status === 'supported') {
        evaluated.status = 'stale';
        evaluated.findings.push({code:'claim_superseded', message:reason});
        const open = evaluated.criticality === 'mandatory' ? 'unresolvedMandatory' : 'unresolvedConditional';
        result.statusVector[open].push(evaluated.obligationRef);
      }
    }
    const gating = applicability.filter(item => item.level !== 'recorded');
    const vector = result.statusVector;
    vector.invalidContext ||= gating.some(item => item.level === 'invalid');
    vector.outsideScope ||= gating.some(item => item.level === 'refer');
    if (authorityState) vector.authorityState = authorityState;
    if (gating.length) vector.conditionalEligible = false;
    const status = vector.invalidContext ? 'not_assessable' : vector.outsideScope ? 'outside_scope_refer' :
      vector.contradictedMandatory.length ? 'incompatibility_identified' :
      gating.length ? 'evidence_not_sufficient' : result.status;
    return {...result, status, label:labels[status], policyVersion:version, applicability,
      blockers:result.blockers.concat(gating.map(({code,message}) => ({code,message})))};
  }

  function classifyClaim(graph, claimRef, options) {
    const claim = lineage(graph, 'claims', claimRef);
    if (!claim) return {...recorded.classifyClaim(graph, claimRef, options), invalid:true,
      status:'unresolved', label:labels.unresolved, findings:[{code:'claim_reference',message:'The claim revision cannot be verified.'}]};
    if (same(claim.pinned, claim.head)) return recorded.classifyClaim(graph, claimRef, options);
    return recorded.classifyClaim({...graph, changeImpacts:[...list(graph, 'changeImpacts'),
      {projectId:claim.pinned.projectId,state:'pending',claimRefs:[claimRef],
        reason:'The claim has a newer revision. Review that proposition and its evidence independently.'}]}, claimRef, options);
  }

  function replay(captured, actionRef, { asOf, policyVersion } = {}) {
    if (policyVersion === recorded.version) return recorded.assess(captured, actionRef, { asOf });
    if (policyVersion === version) return assess(captured, actionRef, { asOf });
    throw new Error('The captured assessment uses an unsupported policy version.');
  }

  return Object.freeze({...recorded, version, assess, replay, classifyClaim});
});
