/* Guided RCEA record entry and action assessment on the existing workspace. */
(function (root) {
  'use strict';
  const D = root.SiteEatifDomain;
  const P = root.SiteEatifPolicy;
  const document = root.document;
  const recordNames = {
    alternatives:'Alternatives', roles:'Governance roles', requirements:'Requirements', claims:'Claims',
    evidence:'Evidence register', links:'Claim–evidence arguments', policies:'Action policies', actions:'Contemplated actions',
    obligations:'Action obligations', tasks:'Verification tasks', supersessions:'Source supersession',
    decisions:'External decision records', reviews:'Change reviews',
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localDate = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const toId = row => row ? D.ref(row) : null;
  const option = (value,label) => '<option value="' + esc(value) + '">' + esc(label) + '</option>';
  const label = row => row.proposition || row.specification || row.purpose || row.source || row.siteReference ||
    row.name || row.requestedEvidence || row.disposition || row.rationale || row.id;

  function templates(graph) {
    const first = name => toId(D.latest(graph[name])[0]);
    const today = localDate();
    const id = graph.project.id;
    const alt = first('alternatives'), role = first('roles'), req = first('requirements');
    const claim = first('claims'), action = first('actions');
    const baselineClaim = D.resolves(graph.claims,claim);
    const review = Object.fromEntries(P.qualificationDimensions.map(dimension =>
      [typeof dimension === 'string' ? dimension : dimension.key,{status:'unknown',reason:'Awaiting review'}]));
    return {
      alternatives:{siteReference:'',spatialPrecision:'indicative_site',assumptions:''},
      roles:{name:'',roles:['coordinator'],conflicts:'',independenceLimits:'',expertise:'',authority:null},
      requirements:{specification:'',condition:'',units:'',effectiveDate:today,owner:'',changeReason:'Initial record',alternativeRefs:alt?[alt]:[],operatorField:''},
      claims:{proposition:'',kind:'site_serviceability',metric:'',spatialScope:'',temporalScope:'',assumptions:'',
        recordedStatus:'unresolved',statusRationale:'Unreviewed',alternativeRef:alt,requirementLinks:[{requirementRef:req,part:''}]},
      evidence:{source:'',publisher:'',sourceDate:today,observationPeriod:'',retrievedOn:null,geographicScope:'',projectScope:id,
        alternativeRef:alt,type:'documentary_statement',units:'',method:'',limitations:'',rights:'',reference:'',authenticationReference:''},
      links:{claimRef:claim,evidenceRef:first('evidence'),relationship:'contextualises',rationale:'',scopeCompatibility:'',reviewerRef:role,
        reviewDate:today,material:true,qualifications:review,adequacy:{status:'unknown',reason:'Awaiting review'},
        policyEligibility:{status:'unknown',reason:'Awaiting review'},conditions:[]},
      policies:{name:'',profileId:'A2',scope:'',rationale:'',allowsAny:false,allowsConditionalReview:false},
      actions:{profileId:'A2',alternativeRef:alt,policyRef:first('policies'),authorityRef:role,purpose:'',commitment:'',
        cost:'Unknown',reversibility:'Unknown',deadline:today},
      obligations:{actionRef:action,requirementRef:req,claimRefs:claim?[claim]:[],criticality:'mandatory',aggregation:'all',
        alternativeRouteRationale:'',applicability:'applicable',requiredSpatialScope:baselineClaim?.spatialScope || '',requiredTemporalScope:baselineClaim?.temporalScope || '',dueDate:today,
        eligibleEvidenceTypes:['documentary_statement'],rationale:'',nonWaivable:false,dependencies:[],conditions:[]},
      tasks:{ownerRef:role,verifierRef:role,claimRefs:claim?[claim]:[],obligationRefs:first('obligations')?[first('obligations')]:[],
        requestedEvidence:'',materiality:'',priority:'normal',priorityRationale:'',dueDate:today,progress:'open',reviewResult:'',
        estimatedCost:'Unknown',timing:'',reversibility:''},
      supersessions:{evidenceRef:first('evidence'),replacementRef:null,claimRefs:claim?[claim]:[],reason:'',date:today},
      decisions:{assessmentRef:first('assessments'),authorityRef:role,disposition:'',reason:'',reference:'',date:today,conditions:'',dissent:''},
      reviews:{assessmentRef:first('assessments'),reviewerRef:role,dependency:'',before:'',after:'',reason:'',date:today},
    };
  }

  function identityDefaults(graph, collection, data) {
    const tag = graph[collection].length + 1;
    return {id:collection + '-' + tag, revisionId:'r1', projectId:graph.project.id, ...data};
  }

  function download(text,type,name) {
    const url = root.URL.createObjectURL(new Blob([text],{type}));
    const link = document.createElement('a');
    link.href=url; link.download=name; link.click();
    root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);
  }

  function mount({ overview, compare, investigate, reports, planner, store, identity, onChange }) {
    let graph, projectId, signature, selection = '';
    const controls = {
      overview: overview.querySelector('[data-eatif-overview]'),
      status: compare.querySelector('[data-eatif-status]'),
      actions: compare.querySelector('#eatif-action'),
      history: reports.querySelector('#eatif-history'),
      historicalResult: reports.querySelector('[data-eatif-history-status]'),
      type: investigate.querySelector('#eatif-record-type'),
      record: investigate.querySelector('#eatif-record'),
      json: investigate.querySelector('#eatif-record-json'),
      validation: investigate.querySelector('[data-eatif-record-status]'),
      reviewer: reports.querySelector('#eatif-reviewer'),
    };
    controls.type.innerHTML = Object.entries(recordNames).map(([name,title])=>option(name,title)).join('');
    const currentOperator = () => planner.getActiveProject();
    const runtime = () => ({...identity,policy:P.version,operator:currentOperator()});
    const action = () => graph.actions.find(row=>identityOf(row)===controls.actions.value);
    const historical = () => graph.assessments.find(row=>identityOf(row)===controls.history.value);
    const identityOf = identityRef => identityRef && identityRef.id + '/' + identityRef.revisionId;
    const read = id => document.getElementById(id);
    const note = (region,message) => { region.textContent=message; };
    const safe = (region,run) => event => {
      event?.preventDefault();
      try { run(); } catch(error) { note(region,error.message); }
    };
    function commit(next) {
      if (!graph || !projectId) throw new Error('Create a project first.');
      D.validate(next,projectId);
      store.set(projectId,next);
      graph=next;
      signature=null;
      refresh();
      onChange();
    }
    function setSelect(select,rows,placeholder) {
      const value=select.value;
      select.innerHTML=option('',placeholder)+rows.map(row=>option(identityOf(row),identityOf(row) + ' · ' + label(row))).join('');
      if (rows.some(row=>identityOf(row)===value)) select.value=value;
    }
    function loadTemplate(record = null) {
      if (!graph) return;
      const type=controls.type.value;
      const data=record ? {
        ...record, previousRef:D.ref(record), revisionId:'r' + (graph[type].filter(row=>row.id===record.id).length + 1),
        changeReason:'',
      } : identityDefaults(graph,type,templates(graph)[type]);
      controls.json.value=JSON.stringify(data,null,2);
      controls.validation.textContent=record ? 'A new revision will be added to the record history.' : 'Complete the fields and retain exact reference IDs.';
    }

    function currentResult() {
      const selected = action();
      if (!selected) return null;
      return P.assess(D.evaluationGraph(graph,runtime()),D.ref(selected),{asOf:localDate()});
    }

    function renderStatus() {
      const result=currentResult();
      if (!result) {
        controls.status.innerHTML='<p>Select a recorded action to assess its requirements, evidence and authority.</p>';
        return;
      }
      const rows=result.obligations.map(row=>{
        const obligation=D.resolves(graph.obligations,row.obligationRef);
        const requirement=D.resolves(graph.requirements,row.requirementRef);
        return '<tr><th scope="row">'+esc(requirement?.specification || identityOf(row.obligationRef))+'</th><td>'+
          esc(row.criticality)+'</td><td>'+esc(row.status.replaceAll('_',' '))+'</td><td>'+
          (row.claims.length?'<ul>'+row.claims.map(claim=>{
            const proposition=D.resolves(graph.claims,claim.claimRef)?.proposition;
            return '<li>'+esc(proposition)+' · <strong>'+esc(claim.label)+'</strong>'+
              (claim.findings?.length?'<ul>'+claim.findings.map(f=>'<li>'+esc(f.message)+'</li>').join('')+'</ul>':'')+
              (claim.arguments?.length?'<details><summary>Review '+claim.arguments.length+' evidence argument(s)</summary><ul>'+
                claim.arguments.map(argument=>{
                  const source=D.resolves(graph.evidence,argument.evidenceRef);
                  const link=D.resolves(graph.links,argument.linkRef);
                  return '<li><strong>'+esc(argument.relationship)+'</strong> · '+esc(source?.source)+' · '+esc(link?.rationale)+
                    ' · '+esc(argument.eligible && !argument.invalid?'Eligible under this policy':'Context or review required')+'</li>';
                }).join('')+'</ul></details>':'')+'</li>';
          }).join('')+'</ul>':'No evaluated claims')+
          (row.findings.length?'<ul>'+row.findings.map(f=>'<li>'+esc(f.message)+'</li>').join('')+'</ul>':'')+
          (row.conditions.length?'<ul>'+row.conditions.map(c=>'<li>'+esc(c.description)+' · '+esc(c.satisfied?'Satisfied':'Open')+' · '+esc(c.deadline)+
            ' · Owner '+esc(D.resolves(graph.roles,c.owner)?.name || 'Unrecorded')+' · Exposure '+esc(c.exposure)+
            ' · Stop or review '+esc(c.stopTrigger)+'</li>').join('')+'</ul>':'')+
          '<p>'+esc(obligation?.rationale)+'</p></td></tr>';
      }).join('');
      const blockers = result.blockers.filter(blocker => !result.applicability?.some(item =>
        item.code === blocker.code && item.message === blocker.message));
      controls.status.innerHTML='<p class="eatif-result"><strong>'+esc(result.label)+'</strong> · Human review required</p>'+
        '<p>Authority record: '+esc(result.statusVector.authorityState.replaceAll('_',' '))+
        ' · Policy '+esc(identityOf(result.policyRef) || 'unrecorded')+'</p>'+
        (blockers.length?'<ul>'+blockers.map(b=>'<li>'+esc(b.message)+'</li>').join('')+'</ul>':'')+
        root.SiteEatifReport.renderApplicability(result,graph)+
        (rows?'<div class="eatif-scroll" role="region" aria-label="Action obligations" tabindex="0"><table><thead><tr><th>Requirement</th><th>Criticality</th><th>Status</th><th>Claims and evidence</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'');
    }

    function renderHistory() {
      const saved=historical();
      if (!saved) {
        controls.historicalResult.innerHTML='<p>Select a finalised assessment to view the saved context.</p>';
        return;
      }
      const impact=D.changeImpact(graph,saved,runtime(),localDate());
      const rows=impact.changes.map(change=>'<tr><th scope="row">'+esc(change.dependency)+'</th><td><details><summary>Previous value</summary><pre>'+
        esc(JSON.stringify(change.before,null,2))+'</pre></details></td><td><details><summary>Current value</summary><pre>'+
        esc(JSON.stringify(change.after,null,2))+'</pre></details></td><td>'+esc(change.reason)+
        (change.review?' · '+esc(change.review.reason):'')+'</td></tr>').join('');
      const decisions=D.latest(graph.decisions).filter(row=>identityOf(row.assessmentRef)===identityOf(saved));
      controls.historicalResult.innerHTML='<p class="eatif-result"><strong>'+esc(saved.snapshot.result.label)+'</strong> · Saved '+esc(saved.createdAt)+'</p>'+
        '<p><strong>Recorded recommendation</strong> '+esc(saved.recommendation)+'</p><p>'+esc(impact.requiresReassessment?
        'Review affected dependencies before carrying forward this assessment.':'No pending change in the tracked dependencies.')+'</p>'+
        '<p>Affected claims: '+esc(impact.affectedClaimIds.join(', ') || 'None recorded')+
        ' · Obligations: '+esc(impact.affectedObligationIds.join(', ') || 'None recorded')+
        ' · Enquiries: '+esc(impact.affectedTaskIds.join(', ') || 'None recorded')+'</p>'+
        root.SiteEatifReport.renderApplicability(impact,graph)+
        (rows?'<div class="eatif-scroll" role="region" aria-label="Changed dependencies" tabindex="0"><table><thead><tr><th>Dependency</th><th>Previous</th><th>Current</th><th>Reason</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'')+
        (decisions.length?'<h3>External documentary dispositions</h3><ul>'+decisions.map(d=>'<li>'+esc(d.disposition)+' · '+esc(d.reference)+'</li>').join('')+'</ul>':'');
    }

    function refresh() {
      const operator=currentOperator();
      if (!operator) {
        graph=null;projectId=null;signature=null;selection='';
        controls.overview.textContent='';controls.status.textContent='';controls.historicalResult.textContent='';
        for (const name of ['actions','history','record','reviewer']) controls[name].replaceChildren();
        controls.json.value='';
        return;
      }
      const switched=projectId!==operator.project_id;
      if (switched) {
        selection='';
        for (const name of ['actions','history','record','reviewer']) controls[name].replaceChildren();
      }
      projectId=operator.project_id;
      graph=store.get(projectId) || D.blank(projectId,{name:operator.identity.name,objectives:operator.identity.description,
        scope:operator.identity.preferred_state,timeHorizon:operator.identity.commissioning_year?.toString() || '',fictional:operator.fictional});
      const snapshot=JSON.stringify([graph,runtime().operator]);
      if (snapshot===signature) return;
      signature=snapshot;
      if (switched || !controls.overview.dataset.initialised) {
        for (const key of ['objectives','sponsor','scope','timeHorizon']) overview.querySelector('[name='+key+']').value=graph.project[key];
        controls.overview.dataset.initialised='true';
        loadTemplate();
      }
      const existingActions=D.latest(graph.actions);
      const locations=D.latest(graph.alternatives).map(row=>row.siteReference);
      const unresolved=new Set();
      const assessed = D.evaluationGraph(graph,runtime());
      for (const item of existingActions) {
        for (const result of P.assess(assessed,D.ref(item),{asOf:localDate()}).obligations) {
          if (result.criticality==='mandatory' && result.applicable && result.status!=='supported') {
            unresolved.add(D.resolves(graph.requirements,result.requirementRef)?.specification || identityOf(result.requirementRef));
          }
        }
      }
      controls.overview.innerHTML='<p><strong>Scoped alternatives</strong> '+esc(locations.join(', ') || 'None recorded')+
        '</p><p><strong>Contemplated actions</strong> '+esc(existingActions.map(row=>row.purpose).join(' · ') || 'None recorded')+
        '</p><p><strong>Unresolved mandatory requirements</strong> '+esc([...unresolved].join(' · ') || 'None identified for the recorded actions')+'</p>';
      const selected = action();
      const selectable = selected && !existingActions.some(item=>identityOf(item)===identityOf(selected)) ?
        [...existingActions,selected] : existingActions;
      setSelect(controls.actions,selectable,'Choose an action');
      if (!controls.actions.value && existingActions.length===1) controls.actions.value=identityOf(existingActions[0]);
      setSelect(controls.history,[...graph.assessments].reverse(),'Choose a saved assessment');
      setSelect(controls.reviewer,D.latest(graph.roles).filter(row=>row.roles.some(role=>['verifier','coordinator','challenger'].includes(role))),
        'Choose an investigator or reviewer');
      setSelect(controls.record,D.latest(graph[controls.type.value]),'Choose an existing record');
      if (switched) selection='';
      renderStatus();renderHistory();
    }

    overview.querySelector('form').addEventListener('submit',safe(controls.overview,()=>{
      const values=Object.fromEntries(new FormData(overview.querySelector('form')));
      commit({...graph,project:{...graph.project,...values}});
      note(controls.overview,'Project framing recorded. Define contemplated actions in Investigate.');
    }));
    controls.type.addEventListener('change',()=>{
      if (!graph) return;
      setSelect(controls.record,D.latest(graph[controls.type.value]),'Choose an existing record');
      loadTemplate(); selection='';
    });
    investigate.querySelector('#eatif-new-record').addEventListener('click',()=>{loadTemplate();selection='';});
    controls.record.addEventListener('change',()=> {
      const record=D.latest(graph[controls.type.value]).find(row=>identityOf(row)===controls.record.value);
      loadTemplate(record); selection=record?.id || '';
    });
    investigate.querySelector('form').addEventListener('submit',safe(controls.validation,()=>{
      if (controls.json.value.length>200000) throw new Error('This record exceeds the editing limit.');
      const row=JSON.parse(controls.json.value);
      if (selection && row.id!==selection) throw new Error('A revision must keep its record identity. Choose New record to add a different identity.');
      commit(D.append(graph,controls.type.value,row));
      note(controls.validation,'Recorded '+identityOf(row)+'. Earlier revisions remain in history.');
      selection='';
    }));
    investigate.querySelector('#eatif-json-download').addEventListener('click',safe(controls.validation,()=>{
      download(JSON.stringify(graph,null,2)+'\n','application/json;charset=utf-8','site-rcea-project.json');
    }));
    investigate.querySelector('#eatif-json-upload').addEventListener('change',async event=>{
      const file=event.target.files[0]; event.target.value='';
      if (!file || !graph) return;
      const target=projectId;
      try {
        if (store.has(target)) throw new Error('Import a structured RCEA file into a project without saved RCEA records.');
        if (file.size>10*1024*1024) throw new Error('RCEA project file exceeds the 10 MiB limit.');
        const imported=JSON.parse(await file.text());
        if (projectId!==target || store.has(target)) throw new Error('The active project changed. Select the file again.');
        if (imported.project?.fictional !== currentOperator().fictional) throw new Error('Fictional classification must match the active project. Use a fictional project for evaluation cases.');
        commit(D.remapProject(imported,target));
        note(controls.validation,'Imported a validated versioned RCEA project. Existing planner inputs retain their values.');
      } catch(error) { note(controls.validation,error.message); }
    });
    controls.actions.addEventListener('change',renderStatus);
    controls.history.addEventListener('change',renderHistory);
    reports.querySelector('form').addEventListener('submit',safe(controls.historicalResult,()=>{
      const selected=action();
      if (!selected) throw new Error('Choose a contemplated action in Compare first.');
      const form=reports.querySelector('form');
      const data=new FormData(form);
      const reviewer=graph.roles.find(row=>identityOf(row)===data.get('reviewer'));
      const prior=historical();
      if (prior && prior.actionRef.id!==selected.id) throw new Error('The predecessor belongs to a different action.');
      const next=D.finalise(graph,{ record:{id:root.crypto.randomUUID(),revisionId:'r1',projectId,
        predecessorRef:toId(prior)}, actionRef:D.ref(selected), reviewerRef:toId(reviewer), runtime:runtime(),
        rationale:data.get('rationale'),recommendation:data.get('recommendation'),evaluate:P.assess,
        recordedAt:new Date().toISOString(),asOf:localDate()});
      commit(next);
      controls.history.value=identityOf(next.assessments.at(-1));
      renderHistory();
    }));
    function report(now) {
      const record=now?null:historical();
      const selected=now?action():null;
      if (!record && !selected) throw new Error('Choose the action or saved assessment first.');
      const options=record?{assessment:record,decisions:D.latest(graph.decisions).filter(row=>identityOf(row.assessmentRef)===identityOf(record))}:
        {graph,actionRef:D.ref(selected),result:currentResult(),runtime:runtime()};
      download(root.SiteEatifReport.render(options),'text/html;charset=utf-8',now?'site-eatif-current.html':'site-eatif-historical.html');
    }
    reports.querySelector('#eatif-current-report').addEventListener('click',safe(controls.historicalResult,()=>report(true)));
    reports.querySelector('#eatif-historical-report').addEventListener('click',safe(controls.historicalResult,()=>report(false)));

    return Object.freeze({refresh, getGraph:()=>graph?JSON.parse(JSON.stringify(graph)):null});
  }

  root.SiteEatifWorkbench=Object.freeze({mount});
})(window);
