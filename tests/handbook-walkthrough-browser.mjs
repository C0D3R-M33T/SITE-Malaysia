/* Capture actual 2.1.2 interaction states for the local training guide.
 * Usage: node tests/handbook-walkthrough-browser.mjs [build-directory] [guide-directory]
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {promises as fs} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {launchChrome, pause} from './helpers/chrome.mjs';
import {renderGuide} from './helpers/handbook-walkthrough.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const build = await fs.realpath(process.argv[2] || path.join(root, 'dist'));
const guide = path.resolve(process.argv[3] || path.join(root, 'public/handbook/walkthrough'));
const fixturePath = path.join(root, 'public/examples/fictional-rcea-cases.json');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const buildBytes = await fs.readFile(path.join(build, 'build-manifest.json'));
const metadata = JSON.parse(buildBytes);
const index = metadata.artifacts.find(item => item.path === 'index.html');
assert.equal(sha(await fs.readFile(path.join(build, 'index.html'))), index.sha256);
assert.equal(metadata.product_version, '2.1.2-alpha.1');
const scratch = await fs.mkdtemp(path.join(tmpdir(), 'site-handbook-capture-'));
const screens = path.join(scratch, 'screens');
await fs.mkdir(screens);
const c = await launchChrome(build, screens);
const startedAt = new Date().toISOString();
const frames = [];
let group;
const file = (slug) => String(frames.length + 1).padStart(2,'0') + '-' + slug + '.png';

async function nav(view, subview) {
  await c.click(`[data-product-view="${view}"]`);
  await c.waitFor(`ProductExperienceApp.getView()===${JSON.stringify(view)}`);
  if (subview) {
    await c.click(`#product-tab-${view}-${subview}`);
    await c.waitFor(`ProductExperienceApp.getSubview(${JSON.stringify(view)})===${JSON.stringify(subview)}`);
  }
}
async function reveal(selector) {
  await c.evaluate(`(()=>{const target=document.querySelector(${JSON.stringify(selector)});
    if(!target) throw new Error("Missing control "+${JSON.stringify(selector)});
    for(let node=target;node;node=node.parentElement)if(node.tagName==="DETAILS")node.open=true;})()`);
  await pause(50);
}
async function set(id,value,event='input') {
  await reveal('#'+id);
  await c.control(id,value,event);
}
async function formValue(selector,value) {
  await reveal(selector);
  await c.evaluate(`(()=>{const node=document.querySelector(${JSON.stringify(selector)});
    node.value=${JSON.stringify(value)};node.dispatchEvent(new Event('input',{bubbles:true}));})()`);
}
async function textHas(selector, text) {
  await c.waitFor(`document.querySelector(${JSON.stringify(selector)})?.textContent.includes(${JSON.stringify(text)})`);
}
async function shot(slug,title,steps,note,selector) {
  if (selector) {
    await reveal(selector);
    await c.evaluate(`(()=>{document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'start',behavior:'instant'});
      window.scrollBy(0,-18);})()`);
  } else {
    await c.evaluate('window.scrollTo(0,0)');
  }
  await pause(100);
  const filename = file(slug);
  await c.screenshot(filename);
  const dimensions = await c.evaluate('({width:innerWidth,height:innerHeight})');
  frames.push({group,filename,title,steps,note,...dimensions,
    sha256:sha(await fs.readFile(path.join(screens,filename)))});
  console.log('Captured '+filename);
}
async function download(selector,suffix) {
  const signatures = async () => {
    const files = (await fs.readdir(c.downloads)).filter(name=>name.endsWith(suffix));
    return Promise.all(files.map(async name=>{
      const stat=await fs.stat(path.join(c.downloads,name));
      return [name,stat.mtimeMs+':'+stat.size];
    }));
  };
  const old = new Map(await signatures());
  await reveal(selector);
  await c.click(selector);
  const deadline = Date.now()+8000;
  while(Date.now()<deadline) {
    const changed=(await signatures()).find(([name,signature])=>old.get(name)!==signature);
    if(changed) return path.join(c.downloads,changed[0]);
    await pause(80);
  }
  throw Error('Download unavailable: '+selector);
}
async function fresh() {
  await c.command('Page.navigate',{url:c.base+'/index.html'});
  await c.waitFor('!!window.ProductExperienceApp?.ready',40000);
  await c.waitFor('OperatorPlannerApp.getProjects().length===0');
}
async function record(type, identity) {
  await set('eatif-record-type',type,'change');
  if(identity) await set('eatif-record',identity,'change');
}
async function finalise(recommendation,rationale,count) {
  await set('eatif-reviewer','willow-reviewer/r1','change');
  await formValue('#product-content-reports textarea[name="recommendation"]',recommendation);
  await formValue('#product-content-reports textarea[name="rationale"]',rationale);
  if (count === 1) {
    await shot('finalise-form','Enter an EATIF recommendation',[
      'In Reports, pick Fictional training reviewer.',
      'Write the next action and the reason in the two separate boxes.',
      'Check the selected action in Compare before pressing Finalise selected action assessment.'
    ],'Use small, specific words. Here the judgement is about preparing questions.', '#eatif-reviewer');
  }
  await c.click('#product-content-reports .eatif-fields button[type="submit"]');
  await c.waitFor(`ProductExperienceApp.getRceaGraph().assessments.length===${count}`);
}

try {
  await fresh();
  group = 'Start with practice';
  await shot('welcome','Find your starting point',[
    'Use Create project to start empty.',
    'Use Open fictional examples to practice with editable made-up projects.',
    'Use Run fictional screening to watch a prepared comparison. Use Import workspace when you already have a saved file.'
  ],'The menu on the left is your map of the app. Handbook opens a guide in another tab.');
  await c.click('#planner-load-demos');
  await c.waitFor('OperatorPlannerApp.getProjects().length===3');
  await shot('fictional-projects','Switch between practice projects',[
    'Open Active project at the top and choose one of the three examples.',
    'Check the Fictional demonstration label before practising.'
  ],'Each project keeps its own inputs, areas and records.');
  await fresh();
  await c.click('#planner-create');
  await c.waitFor('OperatorPlannerApp.getProjects().length===1');
  await shot('blank','Start a blank project',[
    'Choose Create project from the welcome screen.',
    'Read the empty summary in Overview. Open Project brief to add known needs.',
    'Leave a field empty if you do not know its answer.'
  ],'Unknown answers should stay blank. A zero is a number you must choose deliberately.');

  group = 'Describe a project';
  await set('planner-field-identity-name','Practice intake · fictional example');
  await set('planner-field-identity-preferred_state','Johor','change');
  await shot('project-identity','Name the project and choose a region',[
    'In Overview → Project brief, expand Project identity.',
    'Enter Practice intake · fictional example, then set Preferred state to Johor.'
  ],'The map screens cover Johor and Negeri Sembilan. A state preference is a filter or description, not an approval.', '#planner-section-identity');
  await set('planner-field-electrical-it_design_load_mw','40');
  await set('planner-field-electrical-requested_grid_connection_mw','80');
  await set('planner-field-electrical-annual_average_utilisation_pct','50');
  await set('planner-field-electrical-annual_pue','1.2');
  await shot('power-inputs','Enter a power scenario',[
    'Open Electrical requirements.',
    'For this exercise use 40 MW IT design load, 80 MW requested grid connection, 50% annual-average utilisation, and PUE of 1.2.',
    'Leave peak facility power and contracted capacity blank unless separately documented.'
  ],'IT load belongs to computing equipment. A requested connection is the size the project is asking for.', '#planner-section-electrical');
  await set('planner-field-water-annual_wue_l_per_kwh','1.5');
  await shot('water-inputs','Enter a water assumption',[
    'Open Water requirements and put 1.5 into Annual WUE.',
    'Record average and peak water requirements separately when you have them.'
  ],'Water usage effectiveness (WUE) says how much on-site water is used per unit of IT electricity.', '#planner-section-water');
  await reveal('#planner-section-cooling summary');
  await c.evaluate(`['cooling','telecom','land'].forEach(name=>{ document.getElementById('planner-section-'+name).open=true; })`);
  await shot('other-inputs','Check cooling, connections and land',[
    'Read Cooling requirements, Connectivity requirements and Land & expansion.',
    'Enter the known equipment, routes, site area or phases. Leave the unknown ones open.'
  ],'A cooling choice alone cannot tell you how much water is available. Map cells cannot show available land.', '#planner-section-cooling');
  await c.click('#planner-add-phase');
  await shot('expansion-phase','Describe an expansion phase',[
    'In Land & expansion, choose Add development phase.',
    'Enter a phase label and any verified date, power or space assumptions. Keep missing values blank.'
  ],'This is a planning entry. It records a possible later stage.', '#planner-section-land');
  await nav('overview','estimates');
  assert.equal(await c.evaluate('OperatorPlannerApp.getCalculation().values.average_daily_water_m3'),720);
  await shot('estimates','Read the estimates and their units',[
    'Choose Resource estimates in Overview.',
    'Compare the example with about 175,200 MWh of IT electricity per year, 210,240 MWh facility electricity per year, and 720 m³ of average daily on-site water.'
  ],'These are simple average calculations for the entered values. Peak demand and provider availability require separate evidence.', '#planner-calculation-title');
  await nav('overview','brief');
  await c.click('#product-overview-brief .eatif-panel summary');
  await formValue('#product-overview-brief [name="objectives"]','Practise recording a regional screening question.');
  await formValue('#product-overview-brief [name="sponsor"]','Fictional workshop');
  await formValue('#product-overview-brief [name="scope"]','Questions for a training exercise only');
  await formValue('#product-overview-brief [name="timeHorizon"]','2027 classroom exercise');
  await shot('project-framing','Record the purpose before researching',[
    'Expand Define the project objective and scope.',
    'Write the purpose, named sponsor or owner, boundaries and time horizon. Press Save project framing.'
  ],'Use a separate fresh fictional project for the standalone Willow import later. A saved framing record counts as RCEA content.', '#product-overview-brief .eatif-panel');
  await c.click('#product-overview-brief .eatif-panel form button');
  await textHas('[data-eatif-overview]','Project framing recorded');
  await c.click('#product-automate');
  await c.waitFor('!document.getElementById("product-automation-result").hidden && !!document.getElementById("product-decision-brief").contentDocument?.querySelector("h1")');
  await shot('fictional-brief','Follow a prepared investigation',[
    'Choose Run fictional screening. The tool opens a separate fictional Harbour Learning DC project and its brief.',
    'Read the two area summaries and the caution about what still needs evidence. Use the links under Review the investigation to inspect its steps.'
  ],'The prepared brief is a training demonstration. Its recommendation concerns an investigation step.', '#product-automation-result');

  group = 'Explore the map and compare';
  await nav('explore','areas');
  assert.equal(await c.evaluate('document.getElementById("layer-basemap").checked'),false);
  await shot('map','Get your bearings on the map',[
    'Choose Explore → Areas. Use plus and minus to zoom, and drag to move around.',
    'Notice the study boundary and the A and B outlines.'
  ],'The starting map works without online tiles. Screening cells are boxes for regional analysis, not land lots.', '#product-explore-grid');
  await reveal('#layer-grid');
  await set('layer-grid', true, 'change');
  await set('layer-substations',true,'change');
  await set('layer-roads',true,'change');
  await set('layer-transmission',true,'change');
  await shot('layers','Turn map layers on and off',[
    'Open Map layers and tick only the layers you need. Try the screening colours, major roads, mapped substations and mapped high-voltage lines.',
    'Use the map legend to interpret the colour classes and the A and B outlines.'
  ],'Colours describe relative scores. Nearby infrastructure does not show spare capacity or a connection offer.', '#product-explore-grid');
  await set('layer-transmission',false,'change');
  await set('layer-roads',false,'change');
  await set('layer-substations',false,'change');
  await set('layer-grid',false,'change');
  await set('product-cell-search','JNS-00614');
  await c.click('.product-location-search button');
  await textHas('#product-cell-search-status','JNS-00614 centred');
  await shot('locate-cell','Look up a known area ID',[
    'Type JNS-00614 in Locate a screening area by ID.',
    'Choose Locate on map. To use that area, assign it to A or B separately.'
  ],'Locating an area only moves the map. It does not change the selected pair.', '#product-location-panel');
  await nav('explore','discovery');
  await set('discovery-scenario','road_priority','change');
  await set('discovery-substation-distance','2.5');
  await set('discovery-road-distance','1.5');
  await shot('shortlist-controls','Set a shortlist search',[
    'Choose Find candidates. Use the project region or select a covered region.',
    'Try the road-priority score preset and example limits of 2.5 km to a qualifying substation and 1.5 km to a major road.',
    'Read the separate historical flood product and evidence filter before pressing Find candidates.'
  ],'Try without a flood filter first. An unknown or incomplete source can change the shortlist without changing the index.', '#discovery-form');
  await c.click('#discovery-form button[type=submit]');
  await c.waitFor('document.querySelectorAll(".product-discovery-candidate").length>=2');
  await shot('shortlist-results','Read ranking, filter and source notes',[
    'Read Candidate shortlist, the count, the selected weights and the overlap with other presets.',
    'Open a result’s Score breakdown and flood evidence. Review conditions and the underlying support before assigning a cell.'
  ],'Scores help choose questions worth asking. A high score does not answer those questions.', '#discovery-results-title');
  await formValue('[name="floodFilter"]','supported');
  await c.click('#discovery-form button[type=submit]');
  await textHas('#discovery-summary','Exploratory flood evidence filter applied');
  await shot('flood-filter','Try one flood evidence filter',[
    'Select one Historical flood model and choose a flood evidence filter, then rerun Find candidates.',
    'Read how many areas lack enough evidence for the filter. Reset to Any source support or modelled exposure to include them in review.'
  ],'The filter is exploratory. Model support is different from flood depth, hazard or safety.', '#discovery-form');
  await formValue('[name="floodFilter"]','');
  await c.click('#discovery-form button[type=submit]');
  await c.waitFor('document.querySelectorAll(".product-discovery-candidate").length>=2');
  const ids=await c.evaluate('[...document.querySelectorAll(".product-discovery-candidate")].map(row=>row.dataset.candidateId)');
  const available=await c.evaluate('OperatorPlannerApp.getActiveProject().selected_cells');
  const choiceA=ids.find(id=>id!==available.B);
  const choiceB=ids.find(id=>id!==choiceA);
  await c.click(`[data-candidate-id="${choiceA}"] [data-candidate-slot="A"]`);
  await c.click(`[data-candidate-id="${choiceB}"] [data-candidate-slot="B"]`);
  await c.waitFor(`OperatorPlannerApp.getActiveProject().selected_cells.A===${JSON.stringify(choiceA)} && OperatorPlannerApp.getActiveProject().selected_cells.B===${JSON.stringify(choiceB)}`);
  await shot('assign-areas','Assign two different cells',[
    'Press Use as A on one shortlisted result, then Use as B on another.',
    'Use Compare A and B. You can instead assign specific cell IDs under Areas.'
  ],'Keep track of the exact ID, not just the rank number. The pair belongs to the active project.', '#discovery-results-title');
  await c.click('#discovery-compare');
  await c.waitFor("ProductExperienceApp.getView()==='compare'");
  await shot('area-comparison','Read the side-by-side area summary',[
    'In Compare → Area comparison, confirm the two cell IDs.',
    'Read the summary and the differences. Open Recorded indicators & score scenarios if you need exact values.'
  ],'A smaller distance has its own meaning. Check what was measured and what remains unverified.', '#product-compare-cells');
  await shot('flood-support','Keep the flood products separate',[
    'In Area comparison, scroll to Flood evidence at a glance.',
    'Read product, return period, support and exposure separately. Open the detailed flood results and bounds when needed.'
  ],'A modelled zero is a measured result from the model. Missing support is an unknown.', '#product-flood-comparison-title');
  await shot('flood-bounds','Read exposure and bounds when needed',[
    'Expand Modelled flood exposure & bounds. Read the valid-support and positive-only measures separately.',
    'Scroll wide tables sideways to keep A and B in context.'
  ],'Bounds display what follows from stated assumptions about missing coverage. They are not safety thresholds.', '#modelled-exposure');
  await nav('compare','requirements');
  await shot('requirements-evidence','Turn each requirement into a question',[
    'Choose Requirements & evidence. Expand the technical evidence matrix.',
    'Compare the recorded requirement with the type and limits of the evidence available.'
  ],'One example question is whether the utility can offer the exact requested connection at a defined location and time.', '#dd-technical-evidence');
  await nav('compare','scenarios');
  await shot('scenario-comparison','Compare assumptions between projects',[
    'Choose Project scenarios and expand the comparison.',
    'Check the displayed projects, assumptions and resource estimates before discussing differences.'
  ],'The comparison shows inputs and results side by side. It does not pick a winner.', '#planner-scenario-comparison');
  await nav('explore','facilities');
  await set('facility-search','AirTrunk');
  await c.waitFor('!!document.querySelector("#facility-results [data-open-facility]")');
  await shot('facility-search','Look up facility context',[
    'Choose Explore → Facility context. Try typing AirTrunk into the search.',
    'Check which locations and sources the registry reports.'
  ],'A registry record helps you research an existing industry location. Its status or coordinates can be approximate.', '#registry-panel');
  await c.click('#facility-results [data-open-facility]');
  await shot('facility-source','Open the original facility reference',[
    'Select a facility and read the source and evidence limits in its details.',
    'Use Show reference on map only when it is available.'
  ],'A regional dot or approximate locality does not establish an exact site or prove service availability.', '#facility-details');

  group = 'Record enquiries and evidence';
  await nav('investigate','enquiries');
  await reveal('#dd-suggestions summary');
  await c.evaluate('document.getElementById("dd-suggestions").open=true');
  await shot('suggested-enquiries','Choose which suggested questions matter',[
    'Choose Investigate → Enquiries and open Review suggested enquiries.',
    'Read a question, check its scope and add it only if your investigation needs it.'
  ],'A suggested question is a starting point. It is not a request sent to a provider.', '#dd-suggestions');
  await set('dd-manual-scope','A','change');
  await set('dd-manual-domain','electricity','change');
  await set('dd-manual-title','Fictional enquiry · verify the requested connection');
  await set('dd-manual-needed','Ask the electricity provider for location, capacity and earliest connection date for the stated project.');
  await shot('create-enquiry','Create a clearly scoped enquiry',[
    'Open Create a manual enquiry. Choose Location A and Electricity.',
    'Give the task a clear title and say exactly what evidence you need.',
    'Press Add manual enquiry.'
  ],'A task asks for evidence. Creating it does not verify the answer.', '#dd-manual');
  await c.click('#dd-manual-form button[type=submit]');
  await c.waitFor('!!document.getElementById("dd-edit-enquiry_status")');
  await set('dd-edit-enquiry_status','requested','change');
  await set('dd-edit-evidence_status','not_received','change');
  await shot('edit-enquiry','Separate task progress from review',[
    'Open the saved enquiry to edit it. Example: mark progress Requested and evidence Not received.',
    'Save your enquiry changes.'
  ],'Requested, closed or archived describes work progress. It does not say whether a claim has been established.', '#dd-edit-enquiry_status');
  await c.click('#dd-edit-form button[type=submit]');
  await set('product-enquiry-search','Fictional enquiry');
  await shot('filter-enquiries','Find and revisit your tasks',[
    'Use the enquiry filters or Search visible enquiries to find the task.',
    'Open it to review status, owners, notes and evidence references. Use archive and restore for records you need to keep out of the main list.'
  ],'A filter only changes the visible records. It does not delete work.', '#product-enquiry-search');
  await set('product-enquiry-search','');
  await nav('investigate','rcea');
  await reveal('#eatif-json-upload');
  await shot('rcea-import','Bring in the separate Willow practice file',[
    'Use a fictional project with no saved RCEA records or EATIF framing. This walkthrough uses Harbour Learning DC.',
    'Open Investigate → RCEA records → RCEA project file and manual worksheet.',
    'Choose the Willow practice JSON linked at the top of this guide.'
  ],'The imported file contains invented questions and sources. It is separate from the formal research cases.', '#eatif-json-upload');
  await c.upload('#eatif-json-upload',fixturePath);
  await c.waitFor('ProductExperienceApp.getRceaGraph()?.actions.some(action=>action.id==="willow-enquiries")');
  await reveal('#eatif-record-json');
  await c.evaluate(`const sec=document.querySelector('#product-investigate-rcea details');if(sec)sec.open=true`);
  await shot('record-order','Follow dependency order',[
    'Review Record entry order and authority. Start with alternatives, occupants of governance roles, and a policy.',
    'Then record requirements and claims, evidence and its links, followed by an action, obligations and tasks.',
    'Use save only when linked IDs and revisions are correct.'
  ],'In a fresh project, New record template creates the next record structure. The imported example already has linked records.', '#product-investigate-rcea .eatif-panel');
  const rcea = [
    ['alternatives','willow-site/r1','rcea-alternative','Name the alternative','Check a precise site reference and record its spatial precision. Willow is an invented indicative site.'],
    ['roles','willow-sponsor/r1','rcea-role','Record the responsible role','Read the role, scope and stated authority reference. A name alone gives nobody decision authority.'],
    ['policies','willow-policy/r1','rcea-policy','Read the applicable policy','Confirm what kind of action is allowed and whether alternative routes or conditional review are permitted.'],
    ['requirements','willow-questions/r1','rcea-requirement','Define what is required','Check the scope, requirement text and the version of the alternative it refers to.'],
    ['claims','willow-plan/r1','rcea-claim','State one testable proposition','A claim says exactly what someone proposes is true. Here it is that an enquiry plan exists and names its responders.'],
    ['evidence','willow-note/r1','rcea-evidence','Record what the source actually says','Check its publisher, date, site scope, method, limits and rights. This note assigns respondents. It does not state supply is available.'],
    ['links','willow-link/r1','rcea-link','Connect the source to one claim','Read the relationship, exact claim and evidence revisions, and the reviewer’s reasons and qualifications.'],
    ['actions','willow-enquiries/r1','rcea-action','Name the next action','The Willow action is to prepare training enquiries. It references the scoped alternative, authority and policy.'],
    ['obligations','willow-duty/r1','rcea-obligation','Link the duty to exact records','The obligation connects an exact action, requirement and claim. It names the evidence types and the scope that count.'],
    ['tasks','willow-task/r1','rcea-task','Add a verification task','Record who will collect and review evidence, what is needed, why it matters and when.'],
  ];
  for (const [type,identity,slug,title,instruction] of rcea) {
    await record(type,identity);
    await shot(slug,title,[
      `In RCEA records, change Record type and select ${identity} under Existing identity to revise.`,
      instruction
    ],'The editor prepares a successor draft when you select an existing record. Read it, and save only an intentional change.', '#product-investigate-rcea .eatif-fields');
  }
  await record('tasks');
  await c.click('#eatif-new-record');
  let draft=JSON.parse(await c.evaluate('document.getElementById("eatif-record-json").value'));
  Object.assign(draft,{id:'training-second-check',requestedEvidence:'Recheck who needs to answer the fictional questions.',materiality:'Check the enquiry list before filing it.',priorityRationale:'An optional quality check for practice.',verifierRef:{id:'willow-reviewer',revisionId:'r1'}});
  await set('eatif-record-json',JSON.stringify(draft,null,2));
  await c.click('#product-investigate-rcea form button[type=submit]');
  await c.waitFor('ProductExperienceApp.getRceaGraph().tasks.some(row=>row.id==="training-second-check")');
  await shot('record-saved','Save an intentional new record',[
    'For Tasks, use New record template. Fill a separate example ID, purpose, owner, due date, and matching claim and obligation references.',
    'Press Save exact revision and read the saved confirmation.'
  ],'To avoid a dangling reference, use a real ID and revision from this practice graph.', '#product-investigate-rcea .eatif-fields');

  group = 'Assess and explain the decision basis';
  await nav('compare','eatif');
  await set('eatif-action','willow-enquiries/r1','change');
  await textHas('[data-eatif-status]','EVIDENTIAL BASIS SUPPORTED FOR REVIEW');
  await shot('eatif-compare','Review one contemplated action',[
    'Choose Compare → EATIF assessment. Select willow-enquiries/r1.',
    'Read the status and scroll through each obligation. Confirm the exact evidence arguments supporting the claim.'
  ],'Supported for review applies only to preparing questions for Willow. It does not show utility supply or give permission to build.', '#product-compare-eatif .eatif-panel');
  await nav('reports');
  await finalise('Review the fictional enquiry list with the named responders.','The practice memo names who can respond. Provider capacity has not been established.',1);
  await shot('first-assessment','Read the saved assessment',[
    'Select the new saved assessment in Reports.',
    'Check the recorded status, recommendation and rationale. Use Download historical EATIF report (HTML) to save that snapshot.'
  ],'Finalisation records the exact version of the assessment. A person retains decision authority.', '#eatif-history');
  const earlierReport = await download('#eatif-historical-report','.html');
  const earlierHash = sha(await fs.readFile(earlierReport));
  await nav('investigate','rcea');
  await record('roles','willow-sponsor/r1');
  const sponsor=JSON.parse(await c.evaluate('document.getElementById("eatif-record-json").value'));
  assert.equal(sponsor.revisionId,'r2');
  Object.assign(sponsor,{roles:['sponsor'],authority:null,changeReason:'The fictional question-planning delegation ended.'});
  await set('eatif-record-json',JSON.stringify(sponsor,null,2));
  await shot('revise-authority','Practise a material change',[
    'In RCEA records, select Governance roles and willow-sponsor/r1.',
    'Keep the ID and predecessor. In the prepared r2, change roles to ["sponsor"], set authority to null, and record why the fictional delegation ended.',
    'Press Save exact revision.'
  ],'Use only the fictional practice graph for this example. An earlier report retains its own evidence.', '#product-investigate-rcea .eatif-fields');
  await c.click('#product-investigate-rcea form button[type=submit]');
  await c.waitFor('ProductExperienceApp.getRceaGraph().roles.some(row=>row.id==="willow-sponsor"&&row.revisionId==="r2")');
  await nav('compare','eatif');
  await set('eatif-action','willow-enquiries/r1','change');
  await textHas('[data-eatif-status]','NOT ASSESSABLE');
  await shot('live-blocker','Read the live blocker and the two revisions',[
    'Return to Compare → EATIF assessment and choose the same action.',
    'Read Not assessable and Current applicability. Identify the pinned record, new revision, reason and affected obligation.'
  ],'The prior pinned role remains in history. It cannot clear a withdrawn live delegation.', '#product-compare-eatif .eatif-panel');
  await nav('reports');
  const again = await download('#eatif-historical-report','.html');
  assert.equal(sha(await fs.readFile(again)),earlierHash);
  await shot('reassessment','Read earlier reasoning alongside new changes',[
    'In Reports, select the earlier saved assessment.',
    'Read the saved recommendation and the new reassessment marker. Expand Previous value and Current value in the changes table.'
  ],'Earlier historical report text stays the same. Current applicability updates beside it.', '#eatif-history');
  await finalise('Hold this fictional enquiry and ask for renewed authority.','The earlier role stayed on record, but its delegation was withdrawn.',2);
  await shot('successor','Save a successor with the current blocker',[
    'Select the earlier assessment as the predecessor in Reports.',
    'Write the new reason, name the reviewer, and finalise the same selected action.',
    'The new saved status shows Not assessable.'
  ],'The new record preserves the blocker. The earlier report remains available.', '#eatif-history');
  const liveReport=await download('#eatif-current-report','.html');
  assert.match(await fs.readFile(liveReport,'utf8'),/NOT ASSESSABLE/);

  await nav('investigate','rcea');
  const laterRecords = [
    ['supersessions','source-supersession','Record when a source is no longer current',[
      'Choose Source supersession and New record template.',
      'Specify the exact source, the replacement if there is one, the affected claims, the date and why the earlier source changed.'
    ],'Treat this as an example form. Saving a supersession can change the evidence basis for a live action.'],
    ['decisions','external-decision','Record a decision someone else made',[
      'Choose External decision records and New record template.',
      'Use the exact saved assessment and the authority identified in the external record. Copy its reference, date, decision, conditions and any dissent.'
    ],'This form records a real decision made outside the tool. Leave it unsaved in the exercise.'],
    ['reviews','change-review','Document a reviewed change',[
      'Choose Change reviews and New record template.',
      'Use the exact saved assessment, reviewer and changed dependency. Record what changed and why it matters.'
    ],'A review explains the effect of a change. It cannot make a revoked authority or unsupported mandatory claim favourable.'],
  ];
  for (const [type,slug,title,steps,note] of laterRecords) {
    await record(type);
    await c.click('#eatif-new-record');
    await shot(slug,title,steps,note,'#product-investigate-rcea .eatif-fields');
  }
  await nav('reports');

  group = 'Report and protect your work';
  await shot('report-choices','Choose the right report output',[
    'Use Download current EATIF report for the selected action today.',
    'Use Download historical EATIF report for the selected saved assessment.',
    'Keep the workspace JSON as the editable record.'
  ],'HTML reports are read-only output. The earlier screening memorandum uses its own earlier assessment format.', '#eatif-current-report');
  // Also show the existing (separate) earlier assessment and output workflows.
  await nav('investigate','assessments');
  await set('assessment-new-scope','A','change');
  await c.click('#assessment-create');
  await shot('earlier-assessment','Recognise the earlier assessment view',[
    'Choose Investigate → Assessments to see earlier analyst drafts and snapshots. Pick a scope and use Create blank assessment draft.',
    'Enter your role, evidence date and proposed next step. Record why, what is unresolved and when to reconsider. Review the links before using Save draft.'
  ],'This is the earlier screening record format. It does not include a full EATIF action history.', '#assessment-editor-title');
  const exerciseDate=await c.evaluate("new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())");
  const reasoning = {
    analyst_identifier:'Fictional workshop analyst',analyst_role:'Training exercise',assessment_date:exerciseDate,
    evidence_as_of:exerciseDate,disposition:'hold_pending_evidence',
    next_action:'Wait for the fictional electricity enquiry response.',
    rationale:'Map proximity leaves capacity and timing unanswered.',
    information_limitations:'The fictional exercise has no signed provider response.',
    unresolved_requirements:'Firm connection capacity and earliest service date.',
    reconsideration_conditions:'Revisit when a scoped response is available.',
  };
  for (const [key,value] of Object.entries(reasoning)) {
    await set('assessment-field-'+key,value,['assessment_date','evidence_as_of','disposition'].includes(key)?'change':'input');
  }
  await c.click('#assessment-save-draft');
  await c.click('#assessment-finalise');
  const earlierId=await c.evaluate('AnalystAssessmentApp.getSelectedId()');
  await c.waitFor(`AnalystAssessmentApp.getRecords().some(row=>row.assessment_id===${JSON.stringify(earlierId)}&&row.lifecycle==="finalised")`);
  await shot('earlier-finalised','Read the frozen earlier assessment',[
    'When the draft is ready, use its finalisation button. Check the scope, dates, disposition and saved wording.',
    'Go to Reports to prepare the memorandum from this snapshot.'
  ],'The memorandum follows the earlier assessment format. The separate Willow EATIF record is still available.', '#assessment-editor-title');
  await nav('reports');
  await reveal('#product-download-current-report');
  await shot('current-brief','Find the earlier brief and memorandum tools',[
    'Open the Current investigation brief section to download a snapshot of current inputs and open gaps.',
    'Use the separate screening memorandum controls with a finalised earlier assessment.',
    'Use the correct EATIF download controls if you need the full action and record history.'
  ],'Report names are meaningful. A current brief, a historical EATIF report, and a screening memorandum describe different records.', '#product-download-current-report');
  await set('management-report-assessment',earlierId,'change');
  await c.click('#management-report-generate');
  await c.click('#management-report-preview');
  await c.waitFor('document.getElementById("management-report-frame").contentDocument?.querySelector("h1")?.textContent.includes("Screening Memorandum")');
  await shot('memorandum-preview','Preview the earlier screening memorandum',[
    'Choose the finalised earlier assessment. Select Prepare memorandum from selected snapshot and Preview memorandum.',
    'Read the source assessment and its reasoning. Use the HTML, JSON or browser print options when you need a copy.'
  ],'A report is a readable output. Save an editable workspace separately.', '#management-report-preview');
  const editable = await download('#product-export-workspace','.json');
  const exported=JSON.parse(await fs.readFile(editable,'utf8'));
  assert.ok(exported.rcea_projects?.some(entry=>entry.graph.assessments.length===2));
  await nav('files');
  await shot('workspace-files','Export a complete editable workspace',[
    'Choose Workspace files and find the full workspace controls.',
    'Use Export workspace in the top bar for all projects, or choose the active project export.',
    'Keep the JSON file in a place you control.'
  ],'A full workspace includes project records and their histories. Earlier file formats retain less information.', '#assessment-files');
  await c.upload('#product-import-preview-file',editable);
  await c.waitFor('!document.getElementById("workspace-import-preview").hidden');
  await shot('import-preview','Preview an import before adding it',[
    'Choose the full workspace file in Workspace files.',
    'Read the count and types of projects in the preview. Press Add projects from file when the preview matches what you expect.'
  ],'The app imports projects as separate new entries. Cancel if you selected the wrong file.', '#workspace-import-preview');
  const previousProjectCount=await c.evaluate('OperatorPlannerApp.getProjects().length');
  await c.click('#workspace-import-confirm');
  await c.waitFor(`OperatorPlannerApp.getProjects().length===${previousProjectCount*2}`);
  await c.waitFor('ProductExperienceApp.getRceaGraph()?.assessments.length===2');
  await nav('files');
  await c.click('#workspace-backup-enable');
  await textHas('#workspace-backup-status','Saved in this browser');
  await shot('backup-enabled','Opt in to browser backup',[
    'In Workspace files, choose Enable browser backup and check the saved message.',
    'Use Save backup now for an explicit save. Download browser backup can make a portable copy.'
  ],'Browser storage belongs to this browser and address. Keep a separate export too.', '#workspace-backup-status');
  const backup=await download('#workspace-backup-download','.json');
  assert.ok(JSON.parse(await fs.readFile(backup,'utf8')).rcea_projects.some(entry=>entry.graph.assessments.length===2));
  const count=await c.evaluate('OperatorPlannerApp.getProjects().length');
  await c.command('Page.reload',{ignoreCache:true});
  await c.waitFor('!!window.ProductExperienceApp?.ready && !document.getElementById("workspace-backup-restore").hidden');
  await nav('files');
  await shot('backup-restore','Restore after reopening the app',[
    'Reopen the same app address in this browser profile.',
    'Go to Workspace files and choose Restore browser backup. Check the active project and saved assessment afterward.'
  ],'Nothing is restored into the active project list until you choose Restore.', '#workspace-backup-restore');
  await c.click('#workspace-backup-restore');
  await c.waitFor(`OperatorPlannerApp.getProjects().length===${count}`);
  await c.waitFor('ProductExperienceApp.getRceaGraph()?.assessments.length===2');
  await nav('files');
  await shot('restore-done','Check that recovery completed',[
    'Check the browser backup status and active project.',
    'Return to Compare or Reports and confirm your exact assessment and history are present.'
  ],'Delete browser backup affects the browser’s stored copy. Keep downloaded files as needed.', '#workspace-backup-status');
  await nav('methods');
  await shot('methods','Find the data and methods reader',[
    'Choose Data & Methods in the sidebar.',
    'Use the full reader and its evidence links to check dataset sources, formulas, limitations, policy and release details.'
  ],'Use the methods when you need to explain where a number came from or whether it fits a claim.');
  await nav('explore','areas');
  await c.viewport(390,844,true);
  await shot('mobile','Use the same workflow on a small screen',[
    'Use the five main views across the top. Scroll to the relevant section and open its tabs.',
    'Use a larger screen for wide evidence tables if that makes review easier.'
  ],'The workflow is the same. Horizontal scrolling is available on wide data tables.');
  await c.viewport(1440,1000,false);
  await c.command('Page.navigate',{url:c.base+'/eatif/rcea-worksheet.html'});
  await c.waitFor('document.querySelectorAll("details.section").length===11');
  await shot('manual-worksheet','Use the printable RCEA worksheet',[
    'Open the standalone printable RCEA worksheet from Investigate → RCEA records or from this guide.',
    'Fill the worksheet sections and download its JSON or print it. Read the file type before trying to import it.'
  ],'Worksheet JSON belongs to the worksheet. It is separate from a full SITE workspace or an application RCEA project file.');
} catch (error) {
  await c.screenshot('capture-failure.png').catch(()=>{});
  console.error('Capture stopped. Diagnostic screenshots are in '+screens);
  throw error;
} finally {
  const remote=c.requests.filter(request=>!request.url.startsWith(c.base) &&
    !request.url.startsWith('blob:') && !request.url.startsWith('data:'));
  const receipt={version:metadata.product_version, buildManifestSha256:sha(buildBytes), appSha256:index.sha256,
    browser:c.version.Browser, startedAt, completedAt:new Date().toISOString(), remoteRequests:remote.length,
    runtimeErrors:c.errors.length, consoleErrors:c.consoleErrors.length, frames};
  await fs.writeFile(path.join(scratch,'capture-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
  await c.close();
  assert.equal(receipt.remoteRequests,0);
  assert.equal(receipt.runtimeErrors,0);
  assert.equal(receipt.consoleErrors,0);
}
const receipt = JSON.parse(await fs.readFile(path.join(scratch,'capture-receipt.json'),'utf8'));
const publishedScreens = path.join(guide,'screens');
const publishedReceipt = path.join(guide,'capture-receipt.json');
const previousReceipt = await fs.readFile(publishedReceipt,'utf8').then(JSON.parse).catch(()=>null);
await fs.mkdir(publishedScreens,{recursive:true});
for (const frame of frames) {
  await fs.copyFile(path.join(screens,frame.filename),path.join(publishedScreens,frame.filename));
}
const publishedNames = new Set(frames.map(frame=>frame.filename));
for (const previous of previousReceipt?.frames || []) {
  if (publishedNames.has(previous.filename) || !/^\d{2}-[a-z\d-]+\.png$/.test(previous.filename)) continue;
  const image = path.join(publishedScreens,previous.filename);
  const bytes = await fs.readFile(image).catch(()=>null);
  if (bytes && sha(bytes)===previous.sha256) await fs.unlink(image);
}
await fs.copyFile(path.join(scratch,'capture-receipt.json'),publishedReceipt);
await fs.writeFile(path.join(guide,'index.html'),renderGuide(receipt));
await fs.rm(scratch,{recursive:true});
console.log('Saved',frames.length,'training screenshots.');
