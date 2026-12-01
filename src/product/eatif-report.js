/* Render recorded EATIF context without substituting current values. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SiteEatifReport = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const escape = v => String(v ?? 'Unknown').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const match = (rows, ref) => ref && rows.find(row=>row.id===ref.id && row.revisionId===ref.revisionId);
  const key = ref => ref ? ref.id + ' · ' + ref.revisionId : 'Unrecorded';
  const status = s => String(s ?? 'unknown').replaceAll('_',' ');
  function renderApplicability(result, graph, captured = false) {
    const findings = result.applicability || [];
    if (!findings.length) return '';
    return '<h3>' + (captured ? 'Applicability at assessment' : 'Current applicability') + '</h3><ul>' +
      findings.map(item => {
        const obligations = item.obligationRefs.map(reference => {
          const obligation = match(graph.obligations,reference);
          const requirement = match(graph.requirements,obligation?.requirementRef);
          return key(reference) + (requirement ? ' · ' + requirement.specification : '');
        });
        return '<li>' + escape(item.message) + ' Pinned ' + escape(key(item.pinnedRef)) +
          ' · Current ' + escape(key(item.currentRef)) +
          (item.changeReason ? '<p>Reason for change · ' + escape(item.changeReason) + '</p>' : '') +
          (obligations.length ? '<p>Affected obligations · ' + escape(obligations.join(' | ')) + '</p>' : '') +
          (item.approval ? '<p>Documentary reference · ' + escape(item.approval.reference) + ' · ' +
            escape(item.approval.reason) + ' · expires ' + escape(item.approval.expiresOn) + '</p>' : '') + '</li>';
      }).join('') + '</ul>';
  }

  function render({ graph, actionRef, result, runtime, assessment = null, decisions = [] }) {
    if (assessment) ({ graph, actionRef, result, runtime } = assessment.snapshot);
    const action = match(graph.actions,actionRef);
    const alternative = match(graph.alternatives,action?.alternativeRef);
    const authority = match(graph.roles,action?.authorityRef);
    const reviewer = match(graph.roles,assessment?.reviewerRef);
    const title = assessment ? 'Historical EATIF assessment' : 'Current EATIF investigation assessment';
    const row = (label,value) => '<dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd>';
    const stringList = values => '<ul>' + values.map(value=>'<li>'+escape(value)+'</li>').join('') + '</ul>';
    const conditionList = values => values.map(condition=>'<li>'+escape(condition.description)+' · '+escape(condition.satisfied?'satisfied':'open')+
      ' · Owner '+escape(match(graph.roles,condition.owner)?.name || key(condition.owner))+
      ' · Due '+escape(condition.deadline)+' · Exposure '+escape(condition.exposure)+' · Review or stop '+escape(condition.stopTrigger)+'</li>').join('');
    const blockers = result.blockers.filter(blocker => !result.applicability?.some(item =>
      item.code === blocker.code && item.message === blocker.message));
    const obligationHtml = result.obligations.map(observation=>{
      const obligation = match(graph.obligations,observation.obligationRef);
      const claimHtml = observation.claims.map(item=>{
        const claim = match(graph.claims,item.claimRef);
        const argumentHtml = graph.links.filter(link=>claim && link.claimRef.id===claim.id && link.claimRef.revisionId===claim.revisionId)
          .map(link=>{
            const evidence = match(graph.evidence,link.evidenceRef);
            const applied = item.arguments?.find(argument=>argument.linkRef?.id===link.id && argument.linkRef?.revisionId===link.revisionId);
            const eligibility = applied?.eligible && !applied.invalid ? 'Qualifies for this claim and obligation' :
              applied?.contextual ? 'Context only' : 'Qualification not established for this obligation';
            return '<li><strong>'+escape(link.relationship)+'</strong> · '+escape(key(link))+' · '+escape(key(evidence))+' · '+escape(evidence?.source)+
              ' · '+escape(evidence?.publisher)+' · '+escape(evidence?.sourceDate)+' · '+escape(evidence?.geographicScope)+
              '<p>'+escape(link.rationale)+'</p><p>'+escape(evidence?.limitations)+' · Rights '+escape(evidence?.rights)+
              '</p><p>Adequacy '+escape(link.adequacy?.status)+': '+escape(link.adequacy?.reason)+
              ' · Recorded policy review '+escape(link.policyEligibility?.status)+'</p><p>'+escape(eligibility)+'</p>'+
              (applied?.issues?.length ? stringList(applied.issues.map(issue=>issue.message || issue.code)) : '')+'</li>';
          }).join('');
        return '<li><strong>'+escape(claim?.proposition)+' · '+escape(status(item.status))+'</strong>'+
          '<p>'+escape(key(item.claimRef))+' · '+escape(claim?.spatialScope)+' · '+escape(claim?.temporalScope)+'</p>' +
          (argumentHtml?'<ul>'+argumentHtml+'</ul>':'<p>Eligible evidence and arguments are incomplete.</p>')+'</li>';
      }).join('');
      return '<article><h3>'+escape(match(graph.requirements,obligation?.requirementRef)?.specification || key(observation.obligationRef))+
        '</h3><p>'+escape(observation.criticality)+' · '+escape(status(observation.status))+
        ' · '+escape(key(observation.obligationRef))+'</p>'+
        (observation.findings?.length?stringList(observation.findings.map(f=>f.message || f.code)):'')+
        (claimHtml?'<ul>'+claimHtml+'</ul>':'')+
        (observation.conditions?.length?'<h4>Conditions</h4><ul>'+conditionList(observation.conditions)+'</ul>':'')+'</article>';
    }).join('');
    const relevantClaims = new Set(result.obligations.flatMap(o=>o.claims.map(c=>key(c.claimRef))));
    const tasks = [...new Map(graph.tasks.map(task=>[task.id,task])).values()]
      .filter(task=>task.claimRefs.some(ref=>relevantClaims.has(key(ref))));
    const scopedDecisions = assessment ? decisions.filter(decision=>(decision.assessmentRef?.id===assessment.id &&
      decision.assessmentRef?.revisionId===assessment.revisionId)) : [];
    const decisionText = scopedDecisions.length ? scopedDecisions.map(decision=>{
      const recordedAuthority = match(graph.roles,decision.authorityRef);
      return '<p>'+escape(decision.disposition)+' · '+escape(decision.date)+' · '+escape(recordedAuthority?.name || key(decision.authorityRef))+
        '</p><p>'+escape(decision.reason)+' · '+escape(decision.reference)+'</p>' +
        (decision.conditions ? '<p>Recorded conditions · '+escape(decision.conditions)+'</p>' : '') +
        (decision.dissent ? '<p>Recorded dissent · '+escape(decision.dissent)+'</p>' : '');
    }).join('') : '<p>No external disposition recorded for this assessment.</p>';

    return `<!doctype html>
<html lang="en-MY"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${escape(title)}</title><style>
body{margin:0;background:white;color:#17323b;font:15px/1.5 system-ui,sans-serif}main{max-width:840px;margin:auto;padding:28px 22px}
h1{border-top:4px solid #126459;padding-top:12px}h1,h2,h3{line-height:1.25}section{margin-top:24px}article{border-top:1px solid #cedbdb}
dl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:5px 14px}dd{margin:0;overflow-wrap:anywhere}p,li{overflow-wrap:anywhere}
.badge{padding:11px;background:#eaf2f4;border-left:3px solid #126459}small{color:#36545d}
</style></head><body><main>
<h1>${escape(title)}</h1><p>${escape(graph.project.name || graph.project.id)} · ${graph.project.fictional?'Fictional demonstration':'Project investigation'}</p>
<p class="badge"><strong>${escape(result.label)}</strong> · Human decision required</p>
<section><h2>Scope and identity</h2><dl>
${row('Project',graph.project.id)}${row('Action',key(actionRef))}${row('Purpose',action?.purpose)}${row('Commitment',action?.commitment)}
${row('Project objectives',graph.project.objectives)}${row('Sponsor',graph.project.sponsor)}${row('Project time horizon',graph.project.timeHorizon)}
${row('Alternative',alternative?.siteReference || 'Project scope')}${row('Spatial precision',alternative?.spatialPrecision)}
${row('Policy revision',key(result.policyRef))}${row('Policy engine',result.policyVersion)}${row('Assessment date',result.assessmentDate)}
${row('Software',runtime.software)}${row('Model',runtime.model)}${row('Dataset SHA-256',runtime.dataset)}
${row('Assessment',assessment && key(assessment))}${row('Reviewer',reviewer?.name)}${row('Authority record',authority?.authority?.reference)}
</dl></section>
<section><h2>Obligations and qualifying evidence</h2>
${blockers.length?stringList(blockers.map(item=>item.message || item.code)):'<p>Assess each obligation within the selected scope.</p>'}${renderApplicability(result,graph,Boolean(assessment))}
${obligationHtml || '<p>No obligation results recorded.</p>'}</section>
<section><h2>Verification plan</h2>${tasks.length?'<ul>'+tasks.map(task=>'<li>'+escape(task.requestedEvidence)+' · '+escape(key(task))+' · '+escape(task.priority)+' · '+
  escape(task.progress)+' · Due '+escape(task.dueDate)+' · '+escape(match(graph.roles,task.ownerRef)?.name)+'</li>').join('')+'</ul>':'<p>No linked verification tasks recorded.</p>'}</section>
<section><h2>Analyst recommendation</h2><p>${escape(assessment?.recommendation || 'An analyst recommendation has not been finalised for this view.')}</p>
${assessment?'<p>'+escape(assessment.rationale)+'</p>':''}</section>
<section><h2>Documentary decision record</h2>${decisionText}
<p><small>A recorded external reference describes a documentary assertion. This workspace does not authenticate delegation or give authority.</small></p></section>
</main></body></html>\n`;
  }
  return Object.freeze({ render, renderApplicability });
});
