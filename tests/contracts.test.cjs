/** Independent critical-contract checks for the extracted, unchanged engine. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const Operator=require('../src/legacy/operator_planner_v1/core.js');
const Diligence=require('../src/legacy/due_diligence_register_v1/core.js');
const Assessment=require('../src/legacy/analyst_assessment_v1/core.js');
const Report=require('../src/legacy/management_report_v1/core.js');
const Evidence=require('../src/legacy/operator_planner_v1/evidence.js');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const data=read('data/public/site-evidence-data.json');
const cells=data.cells.map(c=>c.cell_id);
const clone=x=>JSON.parse(JSON.stringify(x));
function example(){const p=Operator.blankProject('calculation-check');p.electrical.it_design_load_mw=10;p.electrical.annual_average_utilisation_pct=50;p.electrical.annual_pue=1.4;p.water.annual_wue_l_per_kwh=.2;return p;}

test('blank project does not add numerical engineering assumptions',()=>{
  const p=Operator.blankProject('blank');
  for(const group of ['electrical','water','cooling','telecom','land'])for(const value of Object.values(p[group]))assert.notEqual(typeof value,'number');
  assert.equal(p.fictional,false);assert.deepEqual(p.selected_cells,{A:null,B:null});
  assert.ok(Object.values(Operator.calculateProject(p).values).every(x=>x===null));
});
test('annual IT energy follows MW times 8760 hours times utilisation fraction',()=>assert.equal(Operator.calculateProject(example()).values.annual_it_energy_mwh,43800));
test('annual facility energy uses annual PUE on IT energy',()=>assert.ok(Math.abs(Operator.calculateProject(example()).values.annual_facility_energy_mwh-61320)<1e-8));
test('annual water uses IT-energy WUE boundary and litres per kWh',()=>assert.equal(Operator.calculateProject(example()).values.annual_site_water_litres,8760000));
test('daily average water converts litres to cubic metres over 365 days',()=>assert.equal(Operator.calculateProject(example()).values.average_daily_water_m3,24));
test('explicit zero is preserved without treating missing inputs as zero',()=>{
  const p=example();p.electrical.it_design_load_mw=0;assert.equal(Operator.calculateProject(p).values.annual_it_energy_mwh,0);
  p.electrical.it_design_load_mw=null;assert.equal(Operator.calculateProject(p).values.annual_it_energy_mwh,null);
});
test('renewables and contracted capacity do not offset the four arithmetic results',()=>{
  const p=example(),before=Operator.calculateProject(p).values;
  p.electrical.onsite_renewable_capacity_mw=500;p.electrical.onsite_renewable_annual_mwh=900000;p.electrical.contracted_utility_capacity_mw=50;
  assert.deepEqual(Operator.calculateProject(p).values,before);
});
test('out-of-range utilisation remains invalid',()=>{
  const p=example();p.electrical.annual_average_utilisation_pct=101;assert.equal(Operator.validateProject(p,cells).valid,false);
});
test('legacy project roundtrip keeps independent user inputs',()=>{
  const p=example();p.identity.name='Independent roundtrip';const parsed=Operator.parseProject(Operator.exportProject(p));assert.deepEqual(parsed.project||parsed,p);
});
test('malformed or prototype-polluting input rejects without mutation',()=>{
  assert.throws(()=>Operator.parseProject('{"__proto__":{"polluted":true}}'));
  assert.throws(()=>Assessment.parseWorkspace('{broken',cells));assert.equal({}.polluted,undefined);
});
test('scenario comparison produces no attractiveness ranking',()=>assert.equal(Operator.compareScenarios([example(),Operator.blankProject('other')]).rankings_created,false));
test('frozen evidence contains all 1144 unique original screening cells',()=>{assert.equal(cells.length,1144);assert.equal(new Set(cells).size,1144);});
test('frozen experimental weight sets are unchanged',()=>{
  assert.deepEqual(data.baseline.weights,{baseline:{population:.35,power:.4,road:.25},population_priority:{population:.55,power:.25,road:.2},power_priority:{population:.2,power:.6,road:.2},road_priority:{population:.2,power:.25,road:.55}});
});
test('flood source products stay distinct by type and return period',()=>assert.deepEqual(data.products.map(p=>p.product_id).sort(),['coastal_rp100','coastal_rp50','riverine_rp100','riverine_rp50']));
test('all four modelled exposure records remain attached to every cell',()=>{for(const c of data.cells)assert.deepEqual(Object.keys(c.exposure).sort(),['coastal_rp100','coastal_rp50','riverine_rp100','riverine_rp50']);});
test('public facility context retains its approximate marker limitation',()=>{
  const f=read('data/public/facility-registry-data.json');assert.equal(f.facilities.length,59);assert.equal(f.approximate.features.length,56);assert.equal(f.map_eligible.features.length,0);
});
test('enquiry workflow and evidence-review status remain separate contracts',()=>{
  assert.ok(Diligence.ENQUIRY_STATES.includes('closed'));assert.ok(Diligence.EVIDENCE_STATES.includes('reviewed_insufficient'));
  assert.ok(!Diligence.ENQUIRY_STATES.includes('verified_feasible'));
});
test('assessment dispositions remain analyst actions, without investment approval',()=>assert.deepEqual([...Assessment.DISPOSITIONS].sort(),['advance_due_diligence','deprioritise','hold_pending_evidence','not_assessed']));
const workspace=read('public/examples/fictional_assessment_workspace.json');
test('full assessment workspace validates with exact frozen cell identities',()=>assert.equal(Assessment.validateWorkspace(workspace,cells).valid,true));
test('workspace export/import preserves finalised historical snapshots',()=>{
  const parsed=Assessment.parseWorkspace(Assessment.exportWorkspace(workspace,cells),cells);
  assert.deepEqual(parsed.workspace||parsed,workspace);
});
test('independent import remaps project and assessment ownership coherently',()=>{
  const source=workspace.projects[2],result=Assessment.cloneEntry(source).entry;
  assert.notEqual(result.project.project_id,source.project.project_id);
  assert.equal(result.register.project_id,result.project.project_id);
  for(const record of result.assessments){assert.equal(record.project_id,result.project.project_id);assert.notEqual(record.assessment_id,source.assessments[0].assessment_id);}
  assert.equal(result.assessments[0].snapshot.project_input.electrical.requested_grid_connection_mw,80);
});
test('management report retains historical 80 MW with current 150 MW separately',()=>{
  const e=clone(workspace.projects[2]),before=JSON.stringify(e);
  const r=Report.buildReportData(e.assessments[0],{generated_at:'2026-11-14T00:00:00Z',report_id:'independent-qa-report',allowed_cell_ids:cells,current_context:{project:e.project,register:e.register,evidence:Evidence.buildEvidence(e.project,data,read('data/public/facility-registry-data.json'))}});
  assert.equal(r.source_assessment.snapshot.project_input.electrical.requested_grid_connection_mw,80);
  assert.equal(r.current_comparison.current_summary.requested_grid_connection_mw,150);
  assert.equal(r.current_comparison.requires_reassessment,true);
  assert.equal(JSON.stringify(e),before);
});
test('a draft cannot become the authoritative report source',()=>assert.throws(()=>Report.buildReportData(Assessment.createDraft(example(),'project'),{generated_at:'2026-11-14T00:00:00Z'})));
test('editing finalised judgement without a revision is rejected',()=>{
  const r=clone(workspace.projects[0].assessments[0]);r.rationale='Replaced without an explicit revision';assert.equal(Assessment.validateAssessment(r,cells).valid,false);
});
test('project-level assessment options do not imply geographical evidence links',()=>{
  const p=example(),ev=Evidence.buildEvidence(p,data,read('data/public/facility-registry-data.json'));
  const options=Assessment.evidenceOptions(p,Diligence.blankRegister(p.project_id),ev,'project');
  assert.equal(options.rows.length,0);assert.equal(options.source_products.length,0);
});
