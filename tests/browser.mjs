/** Genuine Chrome end-to-end checks for Product Experience 2.0A. */
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {launchChrome,pause} from './helpers/chrome.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]||path.join(root,'dist'));
const output=path.resolve(process.argv[3]||path.join(root,'qa/browser'));
const page=await fs.readFile(path.join(directory,'index.html'));
const report={schema_version:'site.product.browser.v1',product_version:'2.0A',checks:[],screenshots:[],artifact_sha256:createHash('sha256').update(page).digest('hex'),html_bytes:page.length,html_gzip_bytes:gzipSync(page).length,in_app_browser:'Fresh in-app Browser bootstrap attempted before fallback; failed before navigation: Cannot redefine property: process.',scope:'Actual native Chrome interactions with fictional browser-session records. No practitioner, engineering or production-security certification.'};
const buildManifest=JSON.parse(await fs.readFile(path.join(directory,'build-manifest.json'),'utf8'));
report.started_at_utc=new Date().toISOString();
report.screenshots_directory=path.relative(root,output).split(path.sep).join('/');
report.tested_artifacts=buildManifest.artifacts.filter(a=>a.path==='index.html'||a.path.startsWith('assets/'));
for(const artifact of report.tested_artifacts){const actual=createHash('sha256').update(await fs.readFile(path.join(directory,artifact.path))).digest('hex');if(actual!==artifact.sha256)throw new Error('Built asset changed before browser run: '+artifact.path);}
const c=await launchChrome(directory,output);
async function check(name,expression){const detail=await c.evaluate(expression),passed=typeof detail==='boolean'?detail:!!detail?.passed;report.checks.push({name,passed,detail});console.log((passed?'PASS ':'FAIL ')+name);if(!passed&&!process.env.QA_CONTINUE)throw new Error(name+': '+JSON.stringify(detail));}
async function nav(view,sub){await c.click(`[data-product-view="${view}"]`);await c.waitFor(`ProductExperienceApp.getView()===${JSON.stringify(view)}`);if(sub){await c.click(`[data-product-subview="${sub}"]`);await c.waitFor(`ProductExperienceApp.getSubview(${JSON.stringify(view)})===${JSON.stringify(sub)}`);}await pause(60);}
async function reveal(selector){await c.evaluate(`(()=>{let e=document.querySelector(${JSON.stringify(selector)});while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement;}})()`);await pause(40);}
async function set(id,value,event='input'){await reveal('#'+id);await c.control(id,value,event);}
async function shot(name){await c.evaluate('window.scrollTo(0,0)');await pause(90);await c.screenshot(name);report.screenshots.push(name);}
async function download(selector,suffix){const before=new Map();for(const n of await fs.readdir(c.downloads)){const s=await fs.stat(path.join(c.downloads,n));before.set(n,s.mtimeMs+':'+s.size);}await reveal(selector);await c.click(selector);const end=Date.now()+8000;while(Date.now()<end){for(const filename of (await fs.readdir(c.downloads)).filter(n=>n.endsWith(suffix))){const file=path.join(c.downloads,filename),s=await fs.stat(file),signature=s.mtimeMs+':'+s.size;if(before.get(filename)===signature)continue;await pause(150);const stable=await fs.stat(file);if(stable.mtimeMs+':'+stable.size===signature)return {filename,text:await fs.readFile(file,'utf8')};}await pause(100);}throw new Error('Download did not complete '+selector);}
async function keyboard(key,code=key,extra={}){await c.command('Input.dispatchKeyEvent',{type:'keyDown',key,code,...extra});await c.command('Input.dispatchKeyEvent',{type:'keyUp',key,code,...extra});}
try {
 report.browser=c.version;
 const started=Date.now();await c.command('Page.navigate',{url:c.base+'/index.html'});
 await c.waitFor('!!window.ProductExperienceApp?.ready',40000);report.ready_wall_ms=Date.now()-started;
 await check('All original modules and the new product shell initialise',`!!SiteExplorerV4App&&!!OperatorPlannerApp&&!!DueDiligenceApp&&!!AnalystAssessmentApp&&!!ManagementReportApp&&!window.ProductBootError&&!window.ManagementReportBootError`);
 await check('First use has no automatically active fictional project',`OperatorPlannerApp.getProjects().length===0&&OperatorPlannerApp.getActiveId()===null`);
 await check('The document has one map and no duplicate control identities',`(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return {passed:document.querySelectorAll('.leaflet-container').length===1&&ids.length===new Set(ids).size,ids:ids.length,unique:new Set(ids).size};})()`);
 await check('All five primary destinations are available',`['overview','explore','compare','investigate','reports'].every(v=>document.querySelector('[data-product-view="'+v+'"]'))`);
 await check('The toolbar handbook opens alongside the workspace', `(() => {
   const link = document.getElementById('product-handbook-link');
   return link?.href === new URL('handbook/index.html', location.href).href &&
     link.target === '_blank' && link.relList.contains('noopener');
 })()`);
 await check('First use exposes create, labelled fictional demonstration and import actions',`[document.getElementById('planner-create'),document.getElementById('planner-load-demos'),document.getElementById('product-import-start')].every(e=>e&&e.getBoundingClientRect().height>0)&&document.getElementById('planner-load-demos').textContent.toLowerCase().includes('fictional')`);
 await check('Desktop landing does not overflow horizontally','document.documentElement.scrollWidth<=innerWidth');
 await check('The workspace uses natural page scrolling without a second full-height content scroller',`['product-main','product-body'].every(id=>!['auto','scroll'].includes(getComputedStyle(document.getElementById(id)).overflowY))&&document.scrollingElement===document.documentElement`);
 report.performance=await c.evaluate(`({navigation:performance.getEntriesByType('navigation').map(x=>({dom_interactive_ms:x.domInteractive,dom_content_loaded_ms:x.domContentLoadedEventEnd,load_ms:x.loadEventEnd,transfer_size:x.transferSize,decoded_body_size:x.decodedBodySize})),paint:performance.getEntriesByType('paint').map(x=>({name:x.name,start_ms:x.startTime})),heap:performance.memory?{used_js_heap:performance.memory.usedJSHeapSize,total_js_heap:performance.memory.totalJSHeapSize}:null})`);
 await shot('desktop_welcome.png');
 await c.click('#planner-create');await c.waitFor('OperatorPlannerApp.getProjects().length===1');
 await check('Create opens one blank project with empty investigation histories',`OperatorPlannerApp.getActiveProject().fictional===false&&Object.values(OperatorPlannerApp.getCalculation().values).every(x=>x===null)&&DueDiligenceApp.getTasks().length===0&&AnalystAssessmentApp.getRecords().length===0`);
 await nav('overview','brief');
 await set('planner-field-identity-name','Fictional Product QA investigation');
 await set('planner-field-electrical-it_design_load_mw','40');await set('planner-field-electrical-requested_grid_connection_mw','80');await set('planner-field-electrical-annual_average_utilisation_pct','50');await set('planner-field-electrical-annual_pue','1.2');await set('planner-field-water-annual_wue_l_per_kwh','1.5');
 await check('All four original arithmetic results survive relocated forms',`(()=>{const v=OperatorPlannerApp.getCalculation().values;return v.annual_it_energy_mwh===175200&&v.annual_facility_energy_mwh===210240&&v.annual_site_water_litres===262800000&&v.average_daily_water_m3===720&&OperatorPlannerApp.getActiveProject().electrical.peak_facility_demand_mw===null;})()`);
 const firstProject=await c.evaluate('OperatorPlannerApp.getActiveId()');
 await check('Planner delegated form inputs remain inside their original form',`[...document.querySelectorAll('[data-planner-path]')].every(e=>e.closest('form')?.id==='planner-form')`);
 await shot('desktop_overview.png');
 await nav('overview','estimates');await check('Resource estimates are accessible in Overview',`ProductExperienceApp.getSubview('overview')==='estimates'`);
 await nav('explore','areas');
 await check('First Explore view uses actual analytical coverage',`(()=>{const p=JSON.parse(document.getElementById('site-evidence-data').textContent),m=SiteExplorerV4App.map,b=p.geography.study_bounds;return {passed:m.getZoom()>=6&&m.getZoom()<=11&&m.getBounds().contains([b[1],b[0]])&&m.getBounds().contains([b[3],b[2]]),zoom:m.getZoom(),center:m.getCenter(),study_bounds:b};})()`);
 await check('Basemap is disabled until the user opts in', "!document.getElementById('layer-basemap').checked");
 await c.control('layer-basemap', true);
 await c.waitFor('document.querySelectorAll(".leaflet-tile-loaded").length>0',15000);report.live_osm_tiles_verified=true;
 await check('Experimental index colours start off without hiding selectable cells',`!document.getElementById('layer-grid').checked&&SiteExplorerV4App.map.hasLayer(SiteExplorerV4App.layers.grid)`);
 await c.control('layer-grid',true);await check('Original experimental colours can be explicitly enabled',`document.getElementById('layer-grid').checked&&document.getElementById('dd-colour-note').textContent.includes('colours shown')`);await c.control('layer-grid',false);
 await c.control('layer-roads',true);await c.control('layer-substations',true);await check('Existing road and substation map layers remain available',`SiteExplorerV4App.map.hasLayer(SiteExplorerV4App.layers.roads)&&SiteExplorerV4App.map.hasLayer(SiteExplorerV4App.layers.substations)`);await c.control('layer-roads',false);await c.control('layer-substations',false);
 await c.evaluate('window.qaMap=SiteExplorerV4App.map;window.qaInitialCenter=qaMap.getCenter();window.qaInitialZoom=qaMap.getZoom()');
 await shot('desktop_explore.png');
 await c.control('layer-basemap',false);await c.control('planner-cell-A','JNS-00614');await c.control('planner-cell-B','JNS-01113');
 await check('A/B selectors update one shared map and active project',`(()=>{const p=OperatorPlannerApp.getActiveProject(),s=SiteExplorerV4App.controller.getState();return p.selected_cells.A==='JNS-00614'&&p.selected_cells.B==='JNS-01113'&&s.A===p.selected_cells.A&&s.B===p.selected_cells.B&&SiteExplorerV4App.selectedLayers.A.getLayers().length===1&&SiteExplorerV4App.selectedLayers.B.getLayers().length===1;})()`);
 await c.click('#map-target-A');
 await c.evaluate(`(()=>{const layer=SiteExplorerV4App.layers.grid.getLayers().find(x=>x.feature.properties.cell_id==='JNS-00001');SiteExplorerV4App.map.fitBounds(layer.getBounds(),{animate:false,padding:[30,30],maxZoom:12});})()`);await pause(120);
 const point=await c.evaluate(`(()=>{const m=SiteExplorerV4App.map,l=SiteExplorerV4App.layers.grid.getLayers().find(x=>x.feature.properties.cell_id==='JNS-00001'),p=m.latLngToContainerPoint(l.getBounds().getCenter()),r=document.getElementById('map').getBoundingClientRect();document.getElementById('map').scrollIntoView({block:'center',behavior:'instant'});return null;})()`);
 const clickPoint=await c.evaluate(`(()=>{const m=SiteExplorerV4App.map,l=SiteExplorerV4App.layers.grid.getLayers().find(x=>x.feature.properties.cell_id==='JNS-00001'),p=m.latLngToContainerPoint(l.getBounds().getCenter()),r=document.getElementById('map').getBoundingClientRect();return{x:r.x+p.x,y:r.y+p.y};})()`);
 await c.command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...clickPoint});await c.command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...clickPoint});await pause(120);
 await check('Actual pointer click on frozen cell geometry selects Location A',`OperatorPlannerApp.getActiveProject().selected_cells.A==='JNS-00001'`);
 await c.evaluate('SiteExplorerV4App.map.closePopup();true');await c.control('planner-cell-A','JNS-00614');
 await c.click('#management-resize-handle');const beforeHeight=await c.evaluate('ManagementLayoutApp.getHeight()');await keyboard('ArrowDown','ArrowDown',{windowsVirtualKeyCode:40});await pause(120);
 await check('Keyboard map resizing preserves the original map instance and selections',`ManagementLayoutApp.getHeight()===${beforeHeight}+20&&SiteExplorerV4App.map===window.qaMap&&OperatorPlannerApp.getActiveProject().selected_cells.A==='JNS-00614'`);
 await c.evaluate('window.qaSavedView={center:SiteExplorerV4App.map.getCenter(),zoom:SiteExplorerV4App.map.getZoom()}');
 await nav('compare','cells');await check('Original source-aware A/B comparison remains accessible',`document.getElementById('comparison-content').textContent.includes('JNS-00614')&&document.getElementById('comparison-content').textContent.includes('JNS-01113')&&document.getElementById('flood-A').textContent.includes('RP100')`);
 await shot('desktop_compare.png');await nav('compare','requirements');await check('Original requirement evidence is retained',`!!document.getElementById('dd-technical-evidence')&&Object.keys(OperatorPlannerApp.getEvidence().cells).length===2`);
 await nav('explore','areas');await check('Returning to Explore preserves map view and instance',`(()=>{const m=SiteExplorerV4App.map,d=m.getCenter().distanceTo(window.qaSavedView.center);return {passed:m===window.qaMap&&m.getZoom()===window.qaSavedView.zoom&&d<1,distance_m:d,before:window.qaSavedView,after:{center:m.getCenter(),zoom:m.getZoom()}};})()`);
 await nav('explore','facilities');await set('facility-search','AirTrunk');await check('Facility context preserves original search and approximate records',`FacilityRegistryApp.getFiltered().length===3&&FacilityRegistryApp.data.approximate.features.length===56`);await shot('desktop_facilities.png');
 await c.click('#facility-results [data-open-facility]');await check('Opening a facility reveals original evidence and coordinate limits',`!document.getElementById('facility-details').hidden&&document.getElementById('facility-details').textContent.toLowerCase().includes('approximate')`);
 await c.click('#facility-details [data-fit-facility]');await pause(180);await check('Show facility reference keeps context and scrolls the same map into view',`(()=>{const r=document.getElementById('map').getBoundingClientRect();return {passed:ProductExperienceApp.getView()==='explore'&&ProductExperienceApp.getSubview('explore')==='facilities'&&SiteExplorerV4App.map===window.qaMap&&r.top<innerHeight&&r.bottom>0&&OperatorPlannerApp.getActiveProject().selected_cells.A==='JNS-00614',map:r.toJSON()};})()`);await c.evaluate('SiteExplorerV4App.map.closePopup();true');await set('facility-search','');
 await nav('investigate','enquiries');await check('Empty register avoids eight zero dashboard cards',`DueDiligenceApp.getTasks().length===0&&document.getElementById('dd-dashboard').getBoundingClientRect().height===0`);await shot('desktop_empty_enquiries.png');
 await reveal('#dd-manual-title');await set('dd-manual-scope','A','change');await set('dd-manual-domain','electricity','change');await set('dd-manual-title','Fictional utility connection enquiry');await set('dd-manual-needed','Obtain a dated study for the requested 80 MW connection.');await c.click('#dd-manual-form button[type="submit"]');
 await check('Manual enquiry uses the original scoped identity and status contracts',`DueDiligenceApp.getTasks().length===1&&DueDiligenceApp.getTasks()[0].linked_cell_id==='JNS-00614'&&DueDiligenceApp.getTasks()[0].enquiry_status==='not_requested'`);
 await set('dd-edit-analyst_notes','Unsaved fictional enquiry note retained across navigation.');await nav('overview','brief');await nav('investigate','enquiries');await check('Unsaved task form survives navigation',`document.getElementById('dd-edit-analyst_notes').value==='Unsaved fictional enquiry note retained across navigation.'`);
 await set('dd-edit-enquiry_status','requested','change');await set('dd-edit-evidence_status','not_received','change');await c.click('#dd-edit-form button[type="submit"]');
 await check('Explicit task save records independent workflow/evidence statuses',`DueDiligenceApp.getTasks()[0].enquiry_status==='requested'&&DueDiligenceApp.getTasks()[0].evidence_status==='not_received'`);
 await c.click('#dd-archive-task');await check('Task archive is reversible and preserves the record',`DueDiligenceApp.getTasks()[0].archived===true`);await c.click('#dd-archive-task');await check('Task restore returns the original record',`DueDiligenceApp.getTasks()[0].archived===false`);
 await nav('investigate','assessments');await c.control('assessment-new-scope','project');await c.click('#assessment-create');
 await check('Project assessment has no visible geographical choice lists',`(()=>{const h=[...document.querySelectorAll('#assessment-editor h5')].filter(e=>/Geographical evidence|Individual source products/.test(e.textContent));return h.length===2&&h.every(e=>e.getBoundingClientRect().height===0)&&!document.querySelector('[data-assessment-link="row"]');})()`);
 await set('assessment-field-rationale','Unsaved fictional assessment narrative retained across destinations.');await nav('reports');await nav('investigate','assessments');await check('Unsaved assessment form survives navigation',`document.getElementById('assessment-field-rationale').value==='Unsaved fictional assessment narrative retained across destinations.'`);await c.click('#assessment-save-draft');
 await c.control('assessment-new-scope','A');await c.click('#assessment-create');
 await check('Location assessment retains scoped evidence and all four source products',`document.querySelectorAll('[data-assessment-link="row"]').length===12&&document.querySelectorAll('[data-assessment-link="product"]').length===4`);
 const reasoning={analyst_identifier:'Fictional product reviewer',analyst_role:'Research demonstration',assessment_date:'2026-11-14',evidence_as_of:'2026-11-14',disposition:'advance_due_diligence',next_action:'Commission a project-specific utility investigation.',rationale:'Further investigation is needed to obtain unavailable connection evidence.',information_limitations:'No utility offer, verified parcel or engineering acceptance is available.',unresolved_requirements:'The requested 80 MW connection remains unestablished.',reconsideration_conditions:'Review after project requirements, selected cells or provider evidence change.'};
 for(const[k,v]of Object.entries(reasoning))await set('assessment-field-'+k,v,k==='disposition'||k.endsWith('date')||k==='evidence_as_of'?'change':'input');
 await c.evaluate(`document.querySelector('[data-assessment-link="task"]').checked=true;document.querySelector('[data-assessment-link="row"]').checked=true;document.querySelector('[data-assessment-link="product"]').checked=true`);await c.click('#assessment-save-draft');await c.click('#assessment-finalise');
 const assessmentId=await c.evaluate('AnalystAssessmentApp.getSelectedId()');
 await check('Explicit finalisation captures analyst reasoning despite unresolved requirements',`(()=>{const r=AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(assessmentId)});return r.lifecycle==='finalised'&&r.disposition==='advance_due_diligence'&&r.snapshot.tasks[0].evidence_status==='not_received'&&r.snapshot.project_input.electrical.requested_grid_connection_mw===80;})()`);
 await c.evaluate(`window.qaSnapshot=JSON.stringify(AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(assessmentId)}).snapshot)`);await shot('desktop_finalised_assessment.png');
 await nav('overview','brief');await set('planner-field-electrical-requested_grid_connection_mw','150');await nav('investigate','assessments');
 await check('Changed requirements flag reassessment without rewriting the historical snapshot',`AnalystAssessmentApp.getChanges(${JSON.stringify(assessmentId)}).requires_reassessment&&JSON.stringify(AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(assessmentId)}).snapshot)===window.qaSnapshot`);
 await nav('reports');await c.control('management-report-assessment',assessmentId);await c.click('#management-report-generate');
 await check('Report preserves historical 80 MW and current 150 MW separately',`(()=>{const r=ManagementReportApp.getPreparedReport();return r.source_assessment.snapshot.project_input.electrical.requested_grid_connection_mw===80&&r.current_comparison.current_summary.requested_grid_connection_mw===150&&r.current_comparison.requires_reassessment;})()`);
 await c.click('#management-report-preview');await c.waitFor(`document.getElementById('management-report-frame')?.contentDocument?.querySelector('h1')`);await shot('desktop_reports.png');
 await c.evaluate(`document.getElementById('management-report-preview-holder').scrollIntoView({block:'start',behavior:'instant'})`);await pause(80);await c.screenshot('desktop_report_preview.png');report.screenshots.push('desktop_report_preview.png');
 const reportDownload=await download('#management-report-export-json','.json');report.report_download=reportDownload.filename;const reportJson=JSON.parse(reportDownload.text);if(reportJson.schema_version!=='site.management.screening-report.v1')throw new Error('Wrong report download schema');
 const htmlDownload=await download('#management-report-export-html','.html');report.html_download=htmlDownload.filename;if(!htmlDownload.text.includes('Preliminary Investment Screening Memorandum'))throw new Error('Report HTML missing memorandum');
 await check('Report preview is sandboxed and read-only',`document.getElementById('management-report-frame').getAttribute('sandbox')==='allow-same-origin allow-modals'&&!document.getElementById('management-report-frame').contentDocument.querySelector('input,textarea')`);
 await check('Report iframe height follows its document instead of creating a nested vertical reader',`(()=>{const f=document.getElementById('management-report-frame');return f.clientHeight>=f.contentDocument.body.getBoundingClientRect().height;})()`);
 await c.click('#management-report-print');await c.waitFor('ManagementReportApp.getPrintCount()>0');await check('Browser print uses the selected historical memorandum',`ManagementReportApp.getLastPrintInfo().assessment_id===${JSON.stringify(assessmentId)}&&ManagementReportApp.getLastPrintInfo().source_id_visible`);
 await c.click('#management-report-view-source');await check('View report source routes to the same assessment history',`ProductExperienceApp.getView()==='investigate'&&ProductExperienceApp.getSubview('investigate')==='assessments'&&AnalystAssessmentApp.getSelectedId()===${JSON.stringify(assessmentId)}`);
 await set('assessment-revision-reason','Reassess the changed 150 MW project requirement against current evidence.');await c.click('#assessment-reassess');
 const revisionId=await c.evaluate('AnalystAssessmentApp.getSelectedId()');
 await check('Reassessment creates a new revision with no automatic disposition',`(()=>{const r=AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)});return r.lifecycle==='draft'&&r.disposition==='not_assessed'&&r.predecessor_id===${JSON.stringify(assessmentId)}&&r.revision===2&&JSON.stringify(AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(assessmentId)}).snapshot)===window.qaSnapshot;})()`);
 await set('assessment-field-disposition','hold_pending_evidence','change');await set('assessment-field-next_action','Hold pending a revised project-specific connection study.');await set('assessment-field-rationale','The increased requirement needs a scoped response before further investigation is prioritised.');await set('assessment-field-unresolved_requirements','The revised 150 MW requirement remains unestablished.');await c.click('#assessment-finalise');
 await check('Finalised successor links history while preserving the earlier snapshot',`(()=>{const rs=AnalystAssessmentApp.getRecords(),old=rs.find(r=>r.assessment_id===${JSON.stringify(assessmentId)}),next=rs.find(r=>r.assessment_id===${JSON.stringify(revisionId)});return old.superseded_by_id===next.assessment_id&&next.lifecycle==='finalised'&&next.snapshot.project_input.electrical.requested_grid_connection_mw===150&&JSON.stringify(old.snapshot)===window.qaSnapshot;})()`);
 await set('assessment-lifecycle-reason','Archive the fictional completed review for history inspection.');await c.click('#assessment-archive');await check('Assessment archive retains original finalised content',`AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)}).archived`);
 await set('assessment-lifecycle-reason','Restore the fictional review for continued examination.');await c.click('#assessment-archive');await check('Assessment archive restoration preserves history',`!AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)}).archived`);
 await set('assessment-lifecycle-reason','Withdraw this fictional communication pending further evidence.');await c.click('#assessment-withdraw');await check('Assessment withdrawal records a reason without destroying the snapshot',`!!AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)}).withdrawal_reason&&AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)}).snapshot.project_input.electrical.requested_grid_connection_mw===150`);
 await set('assessment-lifecycle-reason','Restore the fictional assessment after explicit review.');await c.click('#assessment-restore-withdrawal');await check('Withdrawal restoration retains reasoned lifecycle history',`!AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)}).withdrawal_reason&&AnalystAssessmentApp.getRecords().find(r=>r.assessment_id===${JSON.stringify(revisionId)}).lifecycle_events.length>=4`);
 const workspaceDownload=await download('#product-export-workspace','.json');report.workspace_download=workspaceDownload.filename;const exported=JSON.parse(workspaceDownload.text);if(exported.schema_version!=='site.analyst.assessment-workspace.v1')throw new Error('Wrong full workspace download schema');
 await check('Full workspace download retains project enquiry and finalised snapshot',`(()=>{const w=AnalystAssessmentApp.getWorkspace();return w.projects[0].register.tasks.length===1&&w.projects[0].assessments.some(r=>r.lifecycle==='finalised');})()`);
 await nav('files');const importedPath=path.join(c.temp,'roundtrip.json');await fs.writeFile(importedPath,workspaceDownload.text);await c.upload('#assessment-import-file',importedPath);await c.waitFor('OperatorPlannerApp.getProjects().length===2');
 await check('Full workspace import creates independent coherently remapped history',`OperatorPlannerApp.getActiveId()!==${JSON.stringify(firstProject)}&&DueDiligenceApp.getTasks().length===1&&AnalystAssessmentApp.getRecords().find(r=>r.lifecycle==='finalised').snapshot.project_input.electrical.requested_grid_connection_mw===80`);
 const beforeBad=await c.evaluate('JSON.stringify(AnalystAssessmentApp.getWorkspace())'),bad=path.join(c.temp,'bad.json');await fs.writeFile(bad,'{"schema_version":"site.analyst.assessment-workspace.v1","__proto__":{"polluted":true}}');await c.upload('#assessment-import-file',bad);await c.waitFor(`document.getElementById('assessment-status').textContent.includes('rejected')`);await check('Malformed import rejects without partial replacement',`JSON.stringify(AnalystAssessmentApp.getWorkspace())===${JSON.stringify(beforeBad)}&&!({}).polluted`);
 const legacyText=await c.evaluate('OperatorPlannerApp.exportProject()'),phase1Text=await c.evaluate('DueDiligenceApp.exportWorkspace(false)');
 const legacyPath=path.join(c.temp,'legacy-project.json');await fs.writeFile(legacyPath,legacyText);await c.upload('#assessment-import-file',legacyPath);await c.waitFor('OperatorPlannerApp.getProjects().length===3');await check('Legacy project files import with empty investigation histories',`DueDiligenceApp.getTasks().length===0&&AnalystAssessmentApp.getRecords().length===0`);
 const phase1Path=path.join(c.temp,'management-workspace.json');await fs.writeFile(phase1Path,phase1Text);await c.upload('#assessment-import-file',phase1Path);await c.waitFor('OperatorPlannerApp.getProjects().length===4');await check('Management workspace import retains enquiries without inventing assessment history',`DueDiligenceApp.getTasks().length===1&&AnalystAssessmentApp.getRecords().length===0`);
 await nav('overview','brief');await reveal('#planner-duplicate');await c.click('#planner-duplicate');await c.waitFor('OperatorPlannerApp.getProjects().length===5');await check('Duplicate retains inputs while starting fresh investigation histories',`DueDiligenceApp.getTasks().length===0&&AnalystAssessmentApp.getRecords().length===0&&OperatorPlannerApp.getActiveProject().electrical.requested_grid_connection_mw===150`);
 await c.control('planner-scenario',firstProject);await check('Project selector restores original independent history and A/B',`OperatorPlannerApp.getActiveId()===${JSON.stringify(firstProject)}&&DueDiligenceApp.getTasks().length===1&&AnalystAssessmentApp.getRecords().length===3&&OperatorPlannerApp.getActiveProject().selected_cells.A==='JNS-00614'`);
 await nav('investigate','assessments');const draft=await c.evaluate(`AnalystAssessmentApp.getRecords().find(r=>r.lifecycle==='draft').assessment_id`);await reveal(`[data-assessment-select="${draft}"]`);await c.click(`[data-assessment-select="${draft}"]`);await set('assessment-field-rationale','Unsaved reviewer note for switch protection.');
 await nav('overview','brief');c.acceptDialogs(false);const countBefore=await c.evaluate('OperatorPlannerApp.getProjects().length');await reveal('#planner-new');await c.click('#planner-new');await check('Project action cancellation preserves unsaved assessment text and project count',`OperatorPlannerApp.getProjects().length===${countBefore}&&document.getElementById('assessment-field-rationale').value==='Unsaved reviewer note for switch protection.'`);c.acceptDialogs(true);await nav('investigate','assessments');await c.click('#assessment-save-draft');
 await c.evaluate(`document.getElementById('assessment-field-analyst_identifier').focus()`);await keyboard('Tab','Tab',{windowsVirtualKeyCode:9});await check('Keyboard reaches the next labelled field with visible focus',`document.activeElement.id==='assessment-field-analyst_role'&&getComputedStyle(document.activeElement).outlineStyle!=='none'`);
 await c.evaluate(`document.getElementById('assessment-form').scrollIntoView({block:'start',behavior:'instant'})`);await pause(80);await c.screenshot('desktop_assessment_fields.png');report.screenshots.push('desktop_assessment_fields.png');
 for(const [width,height,label]of [[820,1180,'tablet'],[390,844,'mobile']]){
   await c.viewport(width,height,width<500);
   for(const [view,sub]of [['overview','brief'],['explore','areas'],['compare','cells'],['investigate','assessments'],['reports']]){
     await nav(view,sub);await check(label+' '+view+' has no horizontal page overflow',`({passed:document.documentElement.scrollWidth<=innerWidth,width:innerWidth,scroll:document.documentElement.scrollWidth})`);
     if(['overview','explore','investigate'].includes(view))await shot(label+'_'+view+'.png');
     if(view==='explore'||view==='investigate'){
       await c.evaluate(`document.getElementById(${JSON.stringify(view==='explore'?'map':'assessment-form')}).scrollIntoView({block:'start',behavior:'instant'})`);await pause(100);
       const name=label+'_'+(view==='explore'?'map_detail':'assessment_fields')+'.png';await c.screenshot(name);report.screenshots.push(name);
     }
   }
 }
 await c.viewport(1440,1000);await nav('methods');await check('Data and Methods remains a separate secondary view',`ProductExperienceApp.getView()==='methods'`);
 await check('Facility downloads resolve inside the hosted project directory', `(() => {
   const base = new URL('/S.I.T.E-Malaysia/', location.origin);
   const links = Array.from(document.querySelectorAll('#registry-sources a'), link =>
     new URL(link.getAttribute('href'), base).href
   );
   return ['facility_directory.csv', 'registry_statistics.json'].every(filename =>
     links.includes(new URL('facility_registry_v1_1/' + filename, base).href)
   );
 })()`);
 await check('Navigation never recreates the map or loses scientific data',`document.querySelectorAll('.leaflet-container').length===1&&SiteExplorerV4App.map===window.qaMap&&JSON.parse(document.getElementById('site-evidence-data').textContent).cells.length===1144`);
 await check('No implicit browser storage was introduced',`localStorage.length===0&&sessionStorage.length===0`);
 await download('#product-export-workspace','.json');await c.command('Page.reload',{ignoreCache:true});await c.waitFor('!!window.ProductExperienceApp?.ready&&OperatorPlannerApp.getProjects().length===0');
 await check('Refresh starts a fresh session without silently persisting project records',`OperatorPlannerApp.getProjects().length===0&&AnalystAssessmentApp.getRecords().length===0`);
 await c.click('#planner-load-demos');await c.waitFor('OperatorPlannerApp.getProjects().length===3');await check('Explicit demonstration choice loads only labelled fictional scenarios',`OperatorPlannerApp.getProjects().every(p=>p.fictional)&&document.body.innerText.toLowerCase().includes('fictional')`);
 await nav('overview', 'brief');
 await set('planner-field-identity-preferred_state', 'Johor', 'change');
 await set('planner-field-electrical-requested_grid_connection_mw', '80');
 const workspaceBeforeDiscovery = await c.evaluate('JSON.stringify(AnalystAssessmentApp.getWorkspace())');
 await c.click('#product-find-candidates');
 await c.waitFor('ProductExperienceApp.getView() === "explore" && ProductExperienceApp.getSubview("explore") === "discovery"');
 await check('Discovery follows the project region and explains the published baseline', `(() => {
   const results = document.querySelectorAll('.product-discovery-candidate');
   const summary = document.getElementById('discovery-summary').textContent;
   return results.length === 5 && results[0].dataset.candidateId === 'JNS-01124' &&
     summary.includes('771 scored cells in Johor') && summary.includes('72 without a published score') &&
     results[0].textContent.includes('Qualifying substation') &&
     document.getElementById('discovery-verification').textContent.includes('80 MW of grid capacity');
 })()`);
 await c.control('discovery-scenario', 'road_priority');
 await c.control('discovery-substation-distance', 2.5, 'input');
 await c.control('discovery-road-distance', 1.5, 'input');
 await c.click('#discovery-form button[type="submit"]');
 await c.waitFor(`document.getElementById('discovery-summary').textContent.includes('38 scored cells in Johor') &&
   SiteExplorerV4App.map.getPane('discoveryPane').querySelectorAll('.product-discovery-map-rank').length === 5`);
 await check('Discovery applies both distance limits and highlights the five ranked results on one map', `(() => {
   const ids = Array.from(document.querySelectorAll('.product-discovery-candidate'), row => row.dataset.candidateId);
   return ids.join(',') === 'JNS-00446,JNS-01124,JNS-00784,JNS-00681,JNS-00484' &&
     document.getElementById('discovery-summary').textContent.includes('38 scored cells in Johor') &&
     SiteExplorerV4App.map.getPane('discoveryPane').querySelectorAll('.product-discovery-map-rank').length === 5 &&
     document.querySelectorAll('.leaflet-container').length === 1;
 })()`);
 await shot('desktop_candidates.png');
 await c.click('[data-candidate-map="JNS-00446"]');
 await check('Viewing a candidate leaves the project and assessment workspace untouched', `(() => {
   const layer = SiteExplorerV4App.layers.grid.getLayers().find(layer => layer.feature.properties.cell_id === 'JNS-00446');
   return SiteExplorerV4App.map.getBounds().contains(layer.getBounds()) &&
     JSON.stringify(AnalystAssessmentApp.getWorkspace()) === ${JSON.stringify(workspaceBeforeDiscovery)};
 })()`);
 await nav('explore', 'areas');
 await c.control('planner-cell-B', 'JNS-00001');
 await check('Manual selection still accepts cells that have no published score', `
   OperatorPlannerApp.getActiveProject().selected_cells.B === 'JNS-00001' &&
   !SiteExplorerV4App.map.getPane('discoveryPane').querySelector('.product-discovery-map-rank')
 `);
 await nav('explore', 'discovery');
 await c.click('.product-discovery-candidate[data-candidate-id="JNS-00446"] [data-candidate-slot="A"]');
 await check('Explicit candidate assignment can be compared with a manually selected cell', `(() => {
   const { A, B } = OperatorPlannerApp.getActiveProject().selected_cells;
   return A === 'JNS-00446' && B === 'JNS-00001' &&
     !document.getElementById('discovery-compare').disabled &&
     document.querySelector('.product-discovery-candidate[data-candidate-id="JNS-00446"] [data-candidate-slot="B"]').disabled;
 })()`);
 await c.click('#discovery-compare');
 await c.waitFor('ProductExperienceApp.getView() === "compare" && ProductExperienceApp.getSubview("compare") === "cells"');
 await check('Compare renders the selected candidate and manual cell through the existing evidence view', `
   ['JNS-00446', 'JNS-00001'].every(id => document.getElementById('comparison-content').textContent.includes(id))
 `);
 await nav('overview', 'brief');
 await set('planner-field-identity-preferred_state', 'Selangor', 'change');
 await c.click('#product-find-candidates');
 await check('An uncovered project region clears the shortlist and map ranks', `
   document.getElementById('discovery-summary').textContent.includes('No screening grid covers Selangor') &&
   !document.querySelector('.product-discovery-candidate') &&
   !SiteExplorerV4App.map.getPane('discoveryPane').querySelector('.product-discovery-map-rank')
 `);
 await c.control('discovery-region', '');
 await c.click('#discovery-form button[type="submit"]');
 await c.viewport(390, 844, true);
 await check('An explicit region override restores candidates and fits the mobile viewport', `
   document.getElementById('discovery-summary').textContent.includes('all covered states') &&
   document.querySelectorAll('.product-discovery-candidate').length === 5 &&
   document.documentElement.scrollWidth <= innerWidth
 `);
 await shot('mobile_candidates.png');
 await c.command('Page.navigate', { url: c.base + '/index.html?qa=automation' });
 await c.waitFor('!!window.ProductExperienceApp?.ready && OperatorPlannerApp.getProjects().length === 0', 40000);
 const dialogCountBeforeAutomation = c.dialogs.length;
 await c.click('#product-automate');
 const demoReady = `ProductExperienceApp.getView() === 'reports' &&
   !document.getElementById('product-automation-result').hidden &&
   document.getElementById('product-decision-brief').contentDocument?.querySelector('h1')?.textContent === 'Compare two screening areas' &&
   !document.getElementById('product-automation-print').disabled`;
 await c.waitFor(demoReady, 40000);
 const demoId = await c.evaluate('OperatorPlannerApp.getActiveId()');
 const initialAutomationDialogs = c.dialogs.length - dialogCountBeforeAutomation;
 await check('One homepage click prepares the fictional report with the top two Johor cells', `(() => {
   const p = OperatorPlannerApp.getActiveProject();
   const report = ManagementReportApp.getPreparedReport();
   return ${initialAutomationDialogs} === 0 && OperatorPlannerApp.getProjects().length === 1 &&
     p.fictional === true && p.identity.name.includes('Harbour Learning DC') &&
     p.electrical.requested_grid_connection_mw === 80 &&
     p.selected_cells.A === 'JNS-01124' && p.selected_cells.B === 'JNS-01093' &&
     report.source_assessment.lifecycle === 'finalised' &&
     report.source_assessment.analyst_role === 'Automated fictional assessment' &&
     report.resource_calculation.values.annual_facility_energy_mwh === 294336 &&
     report.current_comparison.requires_reassessment === false;
 })()`);
 await check('The demo opens a readable decision brief and keeps the technical report closed', `(() => {
   const frame = document.getElementById('product-decision-brief');
   const doc = frame.contentDocument;
   const text = doc.body.innerText;
   return text.includes('0.90 points') && text.includes('JNS-01093') && text.includes('human reviewer decides') &&
     text.includes('River flood models cover only part of JNS-01124') &&
     text.trim().split(/\\s+/).length < 220 &&
     doc.documentElement.scrollWidth <= frame.clientWidth &&
     !document.getElementById('product-technical-reports').open &&
     !document.getElementById('management-report-frame');
 })()`);
 await shot('mobile_decision_brief.png');
 await c.viewport(320, 780, true);
 await check('The comparison fits a 320-pixel screen without clipping', `(() => {
   const frame = document.getElementById('product-decision-brief');
   return frame.contentDocument.documentElement.scrollWidth <= frame.clientWidth;
 })()`);
 await c.viewport(1440, 1000);
 await shot('desktop_decision_brief.png');
 await c.evaluate(`document.getElementById('product-decision-brief').contentWindow.addEventListener(
   'beforeprint', () => { document.body.dataset.briefPrinting = 'true'; }, { once: true })`);
 await c.click('#product-automation-print');
 await c.waitFor('document.body.dataset.briefPrinting === "true"');
 await check('Print and Save as PDF target the same decision brief preview', `
   document.body.dataset.briefPrinting === 'true' && !document.getElementById('management-report-frame')
 `);
 const briefHtml = await c.evaluate('document.getElementById("product-decision-brief").srcdoc');
 const demoReport = await download('#product-automation-download', '.html');
 const demoWorkspaceDownload = await download('#product-automation-export', '.json');
 const demoEntry = JSON.parse(demoWorkspaceDownload.text).projects[0];
 const downloadedDemoIsComplete = demoReport.filename === 'harbour-learning-dc-decision-brief.html' &&
   demoReport.text === briefHtml && demoReport.text.includes('Human review pending') &&
   demoEntry.project.project_id === demoId && demoEntry.assessments[0].lifecycle === 'finalised' &&
   demoEntry.register.tasks.length === 20 && demoEntry.register.tasks.every(task =>
     task.enquiry_status === 'not_requested' && task.evidence_status === 'not_assessed'
   );
 await check('The download matches the decision brief preview and the workspace keeps twenty open enquiries',
   String(downloadedDemoIsComplete));
 await c.click('#product-technical-reports > summary');
 await c.click('#management-report-preview');
 await c.waitFor(`document.getElementById('management-report-frame')?.contentDocument?.querySelector('h1')?.textContent.includes('Screening Memorandum')`);
 await check('The technical memorandum is still available on demand', `
   document.getElementById('product-technical-reports').open &&
   document.getElementById('management-report-panel').parentElement.id === 'product-technical-reports'
 `);
 await c.click('.product-automation-stages [data-product-proxy="management-report-view-source"]');
 await c.waitFor('ProductExperienceApp.getView() === "investigate" && ProductExperienceApp.getSubview("investigate") === "assessments"');
 await check('The review link opens the exact assessment used for the demo report', `
   AnalystAssessmentApp.getSelectedId() === ManagementReportApp.getSelectedAssessmentId()
 `);
 await nav('overview', 'brief');
 await reveal('#planner-new');
 await c.click('#planner-new');
 await c.waitFor('OperatorPlannerApp.getProjects().length === 2');
 await set('planner-field-identity-name', 'QA existing project');
 const existingProject = await c.evaluate('OperatorPlannerApp.getActiveId()');
 await c.click('#product-automate');
 await c.waitFor(demoReady, 40000);
 await check('A repeat run reopens the demo report and keeps the separate project data', `(() => {
   const projects = OperatorPlannerApp.getProjects();
   return projects.length === 2 && OperatorPlannerApp.getActiveId() === ${JSON.stringify(demoId)} &&
     projects.find(p => p.project_id === ${JSON.stringify(existingProject)})?.identity.name === 'QA existing project' &&
     document.documentElement.scrollWidth <= innerWidth;
 })()`);
 report.non_get_requests=c.requests.filter(r=>r.method!=='GET');report.project_data_in_request_urls=c.requests.some(r=>/Fictional%20Product%20QA|Fictional Product QA|Unsaved%20reviewer|requested_grid_connection_mw/.test(r.url));
 report.passed=report.checks.every(x=>x.passed)&&c.errors.length===0&&c.consoleErrors.length===0&&report.non_get_requests.length===0&&!report.project_data_in_request_urls;
}catch(error){report.passed=false;report.error=error.stack;try{await c.screenshot('failure.png');report.failure_context=await c.evaluate(`({view:window.ProductExperienceApp?.getView(),boot:window.ProductBootError,planner:document.getElementById('planner-status')?.textContent,assessment:document.getElementById('assessment-status')?.textContent,task:document.getElementById('dd-status')?.textContent,report:document.getElementById('management-report-status')?.textContent})`);}catch(_){} }
finally{report.completed_at_utc=new Date().toISOString();report.bundle_unchanged_during_execution=true;for(const artifact of report.tested_artifacts){const actual=createHash('sha256').update(await fs.readFile(path.join(directory,artifact.path))).digest('hex');if(actual!==artifact.sha256){report.bundle_unchanged_during_execution=false;report.passed=false;}}report.screenshot_sha256={};for(const name of report.screenshots)report.screenshot_sha256[name]=createHash('sha256').update(await fs.readFile(path.join(output,name))).digest('hex');report.application_errors=c.errors;report.console_errors=c.consoleErrors;report.check_count=report.checks.length;report.passed_checks=report.checks.filter(x=>x.passed).length;report.request_count=c.requests.length;await fs.writeFile(path.join(output,'browser_report.json'),JSON.stringify(report,null,2)+'\n');await c.close();}
console.log(JSON.stringify({passed:report.passed,checks:report.check_count,passed_checks:report.passed_checks,error:report.error||null}));if(!report.passed)process.exitCode=1;
