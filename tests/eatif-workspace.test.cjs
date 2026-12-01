const assert = require('node:assert/strict');
const {test} = require('node:test');
const domain = require('../src/product/eatif-domain.js');
const policy = require('../src/product/eatif-policy.js');
const transport = require('../src/product/workspace-recovery.js');
const sample = require('../EATIF_FRAMEWORK_ALIGNMENT_RELEASE/oracle/fictional-rcea-cases.json');

const runtime = {software:'2.1.1-alpha.1',model:'1.1',dataset:'dataset-pin',policy:policy.version,
  operator:{project_id:sample.project.id,electrical:{requested_grid_connection_mw:120}}};
const clone = value => JSON.parse(JSON.stringify(value));
const actionRef = {id:'C-6',revisionId:'r1'};
const reviewerRef = {id:'verifier',revisionId:'r1'};

function completedGraph() {
  const source = clone(sample);
  return domain.finalise(source,{record:{id:'saved-C',revisionId:'r1',projectId:source.project.id,predecessorRef:null},
    actionRef,reviewerRef,rationale:'Preserve the two conflicting documents.',recommendation:'Refer to a utility verifier.',
    runtime,recordedAt:'2026-11-25T18:45:00Z',asOf:'2026-11-26'});
}

test('RCEA history reproduces exact scope and cannot import a forged readiness result',()=>{
  const graph = completedGraph();
  const saved = graph.assessments[0];
  assert.equal(saved.snapshot.result.status,'evidence_not_sufficient');
  assert.equal(saved.snapshot.result.assessmentDate,'2026-11-26');
  const corrupted = clone(graph);
  corrupted.assessments[0].snapshot.result.status='evidential_basis_supported_for_review';
  assert.throws(()=>domain.validate(corrupted),/do not reproduce/);
  const altered = clone(graph);
  altered.assessments[0].snapshot.graph.evidence[0].source = 'Another source';
  assert.throws(()=>domain.validate(altered),/differs from its retained original/);
  const updated = {...runtime,operator:{electrical:{requested_grid_connection_mw:80}}};
  const impact = domain.changeImpact(graph,saved,updated,'2026-11-27');
  assert.ok(impact.changes.some(item=>item.dependency==='operator/electrical.requested_grid_connection_mw' && item.before===120 && item.after===80));
  assert.ok(impact.affectedClaimIds.includes('C-power'));
  assert.equal(saved.snapshot.runtime.operator.electrical.requested_grid_connection_mw,120);
});

test('validated transport preserves legacy compatibility and remaps an exact historical RCEA graph',()=>{
  const previous = JSON.stringify({schema_version:'earlier',projects:[{project:{project_id:sample.project.id}}]});
  const graph = completedGraph();
  const txt = transport.encode(previous,{},x=>x,{[graph.project.id]:graph},domain.validate);
  assert.equal(JSON.parse(txt).schema_version,'site.eatif.workspace.v1');
  const result = transport.decode(txt,JSON.parse,x=>x,domain.validate);
  const imported = domain.remapProject(result.graphs.get(graph.project.id),'new-local-project');
  assert.equal(imported.project.originId,graph.project.id);
  assert.equal(imported.assessments[0].snapshot.graph.project.originId,graph.project.id);
  assert.deepEqual(imported.assessments[0].snapshot.result,graph.assessments[0].snapshot.result);
  const duplicate = JSON.parse(txt);
  duplicate.rcea_projects.push(duplicate.rcea_projects[0]);
  assert.throws(()=>transport.decode(JSON.stringify(duplicate),JSON.parse,x=>x,domain.validate),/unique projects/);
  assert.equal(transport.decode(previous,JSON.parse,x=>x,domain.validate).graphs.size,0);
});

test('a documentary decision requires an exact applicable delegation',()=>{
  const graph = completedGraph();
  const sponsor=graph.roles.find(row=>row.id==='sponsor');
  const scope=graph.alternatives.find(row=>row.id!==graph.actions.find(row=>row.id==='C-6').alternativeRef.id);
  const restricted=domain.append(graph,'roles',{...sponsor,revisionId:'r2',previousRef:domain.ref(sponsor),changeReason:'Delegation narrowed',
    authority:{...sponsor.authority,alternativeRefs:[domain.ref(scope)]}});
  const record={id:'external-1',revisionId:'r1',projectId:graph.project.id,assessmentRef:domain.ref(graph.assessments[0]),
    authorityRef:{id:'sponsor',revisionId:'r2'},disposition:'Deferred',reason:'Capacity evidence was incomplete',
    reference:'Fictional recorded meeting',date:'2026-11-27'};
  assert.throws(()=>domain.append(restricted,'decisions',record),/applicable authority/);
  assert.equal(graph.decisions.length,0);
  const accepted=domain.append(graph,'decisions',{...record,authorityRef:domain.ref(sponsor)});
  assert.equal(accepted.decisions[0].disposition,'Deferred');
  assert.equal(accepted.assessments[0].snapshot.result.authorisedDecision,null);
});
