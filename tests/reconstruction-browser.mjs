import { promises as fs } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { launchChrome, pause } from './helpers/chrome.mjs';

const directory = path.resolve(process.argv[2] || 'dist');
const output = path.resolve(process.argv[3] || 'engineering_reconstruction_release/browser');
const examples = path.resolve(process.argv[4] || 'engineering_reconstruction_release/examples');
await fs.mkdir(examples, { recursive: true });
const c = await launchChrome(directory, output);
const evidence = {
  started_at_utc: new Date().toISOString(),
  browser: c.version.Browser,
  checks: [],
  timings_ms: {},
  screenshots: [],
  build_manifest_sha256: createHash('sha256').update(await fs.readFile(path.join(directory, 'build-manifest.json'))).digest('hex'),
};

async function check(name, expression) {
  const passed = Boolean(await c.evaluate(expression));
  evidence.checks.push({ name, status: passed ? 'PASS' : 'FAIL' });
  console.log(passed ? 'PASS' : 'FAIL', name);
  if (!passed) throw new Error(name);
}
async function nav(view, subview) {
  await c.evaluate(`ProductExperienceApp.navigate(${JSON.stringify(view)},${JSON.stringify(subview || null)})`);
  await pause(80);
}
async function shot(name) {
  await c.evaluate('window.scrollTo(0,0)');
  await pause(100);
  await c.screenshot(name);
  evidence.screenshots.push(name);
}
async function download(selector, suffix, sampleName) {
  const prior = new Map();
  for (const name of await fs.readdir(c.downloads)) {
    const stats = await fs.stat(path.join(c.downloads, name));
    prior.set(name, stats.mtimeMs + ':' + stats.size);
  }
  const started = performance.now();
  await c.click(selector);
  for (let attempt = 0; attempt < 60; attempt++) {
    const files = await fs.readdir(c.downloads);
    for (const result of files.filter(name => name.endsWith(suffix))) {
      const target = path.join(c.downloads, result);
      const stats = await fs.stat(target);
      if (prior.get(result) === stats.mtimeMs + ':' + stats.size) continue;
      const text = await fs.readFile(target, 'utf8');
      if (sampleName) await fs.writeFile(path.join(examples, sampleName), text);
      evidence.timings_ms[sampleName || result] = Math.round(performance.now() - started);
      return text;
    }
    await pause(80);
  }
  throw new Error('Download did not complete from ' + selector);
}

try {
  const readyStart = performance.now();
  await c.command('Page.navigate', { url: c.base + '/index.html' });
  await c.waitFor('!!window.ProductExperienceApp?.ready', 30000);
  evidence.timings_ms.initial_ready_wall = Math.round(performance.now() - readyStart);
  await check('Blank session and vector-first map', 'OperatorPlannerApp.getProjects().length===0 && !document.getElementById("layer-basemap").checked');
  await c.click('#product-import-start');
  await c.upload('#product-import-preview-file', 'public/examples/fictional_assessment_workspace.json');
  await c.waitFor('!document.getElementById("workspace-import-preview").hidden');
  await check('Legacy import previews before creating projects', 'OperatorPlannerApp.getProjects().length===0 && document.getElementById("workspace-import-details").textContent.includes("assessments")');
  await c.click('#workspace-import-confirm');
  await c.waitFor('OperatorPlannerApp.getProjects().length>0');
  await check('Imported scenarios and preserved history are fictional', 'OperatorPlannerApp.getProjects().every(project=>project.fictional) && AnalystAssessmentApp.getWorkspace().projects.some(entry=>entry.assessments.length)');
  await nav('overview', 'brief');
  await shot('desktop-intelligence-dashboard.png');
  await nav('explore', 'areas');
  await c.control('product-cell-search', 'JNS-00614', 'input');
  await c.click('.product-location-search button');
  await check('Map search locates a cell without changing selection', 'document.getElementById("product-cell-search-status").textContent.includes("JNS-00614 centred")');
  await c.control('planner-cell-B', '');
  await c.control('planner-cell-A', 'JNS-00614');
  await c.control('planner-cell-B', 'JNS-01113');
  await c.control('layer-transmission', true);
  await check('Shared A/B selection records both requested cells', 'OperatorPlannerApp.getActiveProject().selected_cells.A==="JNS-00614" && OperatorPlannerApp.getActiveProject().selected_cells.B==="JNS-01113"');
  await check('Mapped transmission overlay is visibly enabled', 'SiteExplorerV4App.map.getPane("transmissionContextPane").querySelectorAll("path").length > 100 && Number.isFinite(SiteTransmissionContext.distanceFor("JNS-00614"))');
  await c.control('layer-transmission', false);
  await nav('compare', 'cells');
  await c.waitFor('!!document.getElementById("framework-stage")');
  await c.control('framework-stage', 'formal_review');
  await check('Formal review requires evidence and scoped sites independently of the rank', 'document.querySelector(".product-framework").textContent.toLowerCase().includes("formal management review") && !document.querySelector(".product-framework").textContent.includes("Approval granted")');
  await c.control('framework-target-A', 'Fictional QA parcel A', 'input');
  await c.click('[data-framework-target="A"] button');
  const enquiryId = await c.evaluate(`DueDiligenceApp.createManual({
    scope:"A", domain:"electricity", requirement_key:"framework.v1/electricity",
    title:"Fictional utility response for QA parcel A", information_needed:"Confirm the requested connection."
  }).task_id`);
  await c.waitFor(`Array.from(document.querySelector('[data-framework-find="A"] select[name="linkedEnquiryId"]').options).some(option=>option.value===${JSON.stringify(enquiryId)})`);
  await c.evaluate(`(()=>{
    const form=document.querySelector('[data-framework-find="A"]');
    form.closest("details").open=true;
    form.elements.outcome.value="conditional";
    form.elements.classification.value="source_reported";
    form.elements.linkedEnquiryId.value=${JSON.stringify(enquiryId)};
    form.elements.spatialScope.value="Fictional QA parcel A";
    form.elements.basis.value="Fictional response captured for restore testing.";
    form.requestSubmit();
  })()`);
  await c.waitFor('document.querySelector("#product-framework-comparison [role=status]").textContent.includes("Finding recorded")');
  await check('All four historical flood products appear in comparison', 'document.querySelector("#product-flood-comparison-title").parentElement.querySelectorAll("tbody tr").length===4');
  await shot('desktop-evidence-comparison.png');
  await c.viewport(390, 844, true);
  await check('Mobile comparison fits page width', 'document.documentElement.scrollWidth <= innerWidth');
  await c.evaluate('document.getElementById("product-framework-comparison").scrollIntoView({block:"start",behavior:"instant"})');
  await pause(100);
  await c.screenshot('mobile-evidence-comparison.png');
  evidence.screenshots.push('mobile-evidence-comparison.png');
  await c.viewport(1440, 1000);
  await nav('reports');
  const reportText = await download('#product-download-current-report', '.html', 'fictional-current-investigation-brief.html');
  if (!reportText.includes('formal management review') || !reportText.includes('Human review required') || !reportText.includes('Fictional example')) {
    throw new Error('Current report did not preserve fictional identity and the selected stage');
  }
  evidence.checks.push({ name: 'Report export includes stage, review state and fictional classification', status: 'PASS' });
  await nav('files');
  const exported = await download('#product-export-workspace', '.json', 'fictional-evidence-aware-workspace.json');
  const transport = JSON.parse(exported);
  if (transport.schema_version !== 'site.engineering.workspace.v1' || !transport.framework_settings.some(item => item.state.stage === 'formal_review')) {
    throw new Error('Workspace did not retain the selected stage');
  }
  evidence.checks.push({ name: 'Portable workspace includes linked framework settings', status: 'PASS' });
  await c.click('#workspace-backup-enable');
  await c.waitFor('document.getElementById("workspace-backup-status").textContent.startsWith("Saved in this browser")');
  const counts = await c.evaluate('JSON.stringify(AnalystAssessmentApp.getWorkspace().projects.map(entry=>[entry.register.tasks.length,entry.assessments.length]))');
  await c.command('Page.reload', { ignoreCache: true });
  await c.waitFor('!!window.ProductExperienceApp?.ready && !document.getElementById("workspace-backup-restore").hidden');
  await check('Reload leaves saved data pending explicit restore', 'OperatorPlannerApp.getProjects().length===0');
  await nav('files');
  await c.click('#workspace-backup-restore');
  await c.waitFor('OperatorPlannerApp.getProjects().length>0');
  await check('Browser recovery restores project, enquiry and assessment counts', `JSON.stringify(AnalystAssessmentApp.getWorkspace().projects.map(entry=>[entry.register.tasks.length,entry.assessments.length]))===${JSON.stringify(counts)}`);
  await nav('compare', 'cells');
  await check('Browser recovery remaps finding-to-enquiry references', `(()=>{
    const form=document.querySelector('[data-framework-find="A"]');
    const destination=DueDiligenceApp.getTasks().find(task=>task.title==="Fictional utility response for QA parcel A");
    return form && destination && destination.task_id!==${JSON.stringify(enquiryId)} &&
      document.querySelector('#product-framework-comparison').textContent.includes('Fictional response captured for restore testing.');
  })()`);
  await nav('files');
  const downloadedBackup = await download('#product-export-workspace', '.json');
  const restoredFinding = JSON.parse(downloadedBackup).framework_settings.flatMap(item => item.state.findings)
    .find(finding => finding.basis === 'Fictional response captured for restore testing.');
  const destinationId = await c.evaluate('DueDiligenceApp.getTasks().find(task=>task.title==="Fictional utility response for QA parcel A").task_id');
  if (!restoredFinding || restoredFinding.linkedEnquiryId !== destinationId) throw new Error('Imported finding lost its enquiry reference');
  evidence.checks.push({name:'Re-exported finding points to the restored enquiry ID', status:'PASS'});
  await nav('compare', 'cells');
  await check('Recovery restores the selected evidence action', 'document.getElementById("framework-stage").value==="formal_review"');
  await nav('files');
  await c.upload('#product-import-preview-file', path.join(examples, 'fictional-evidence-aware-workspace.json'));
  await c.waitFor('!document.getElementById("workspace-import-preview").hidden');
  await c.click('#workspace-import-cancel');
  await check('Cancelled preview leaves current records intact', `JSON.stringify(AnalystAssessmentApp.getWorkspace().projects.map(entry=>[entry.register.tasks.length,entry.assessments.length]))===${JSON.stringify(counts)}`);
  const invalid = path.join(c.temp, 'bad-workspace.json');
  await fs.writeFile(invalid, '{"schema_version":"unsupported"}');
  await c.upload('#product-import-preview-file', invalid);
  await c.waitFor('document.getElementById("workspace-backup-status").textContent.startsWith("Import rejected")');
  await check('Rejected import does not mutate the current workspace', `JSON.stringify(AnalystAssessmentApp.getWorkspace().projects.map(entry=>[entry.register.tasks.length,entry.assessments.length]))===${JSON.stringify(counts)}`);
  await c.waitFor('!document.getElementById("workspace-backup-remove").disabled');
  await c.click('#workspace-backup-remove');
  await c.waitFor('document.getElementById("workspace-backup-status").textContent.startsWith("Browser backup disabled")');
  await check('Deleting the opted-in backup does not delete the live projects', 'OperatorPlannerApp.getProjects().length > 0');
  await check('Stale indexed backup revisions are rejected atomically', `(async()=>{const s1=await SiteWorkspaceRecovery.openStore(indexedDB),s2=await SiteWorkspaceRecovery.openStore(indexedDB);const first=await s1.write(null,"first");try{await s2.write(null,"stale");return false;}catch(error){const stored=await s1.read();await s1.write(first.revision,null);return error.message.includes("Another tab") && stored.text==="first";}})()`);
  evidence.external_requests = c.requests.filter(request => !request.url.startsWith(c.base) && !request.url.startsWith('blob:') && !request.url.startsWith('data:')).length;
  evidence.non_get_requests = c.requests.filter(request => request.method !== 'GET').length;
  evidence.runtime_errors = c.errors.length;
  evidence.console_errors = c.consoleErrors.length;
  evidence.passed = [evidence.external_requests, evidence.non_get_requests, evidence.runtime_errors, evidence.console_errors].every(value => value === 0);
} catch (error) {
  evidence.passed = false;
  evidence.error = error.message;
  try {
    evidence.boot_error = await c.evaluate('window.ProductBootError || null');
    await c.screenshot('reconstruction-failure.png');
  } catch {}
} finally {
  evidence.completed_at_utc = new Date().toISOString();
  await fs.writeFile(path.join(output, 'reconstruction-browser.json'), JSON.stringify(evidence, null, 2) + '\n');
  await c.close();
}
console.log(JSON.stringify(evidence));
if (!evidence.passed) process.exitCode = 1;
