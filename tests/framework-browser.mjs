/** Local Chrome verification of the evidence-aware comparison and report. */
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {launchChrome, pause} from './helpers/chrome.mjs';

const directory = path.resolve(process.argv[2] || 'dist');
const output = path.resolve(process.argv[3] || 'qa/browser/framework');
const chrome = await launchChrome(directory, output);
const panel = '#product-framework-comparison';
const report = {
  schema_version: 'site.framework.browser-verification.v1', checks: [], browser: chrome.version,
  started_at_utc: new Date().toISOString(),
  artifact_sha256: createHash('sha256').update(await fs.readFile(path.join(directory, 'index.html'))).digest('hex'),
};

function check(name, result) {
  const status = result ? 'PASS' : 'FAIL';
  report.checks.push({name, status});
  console.log(status + ' ' + name);
  if (!result) throw new Error(name);
}

async function checkStatus(text, name) {
  await chrome.waitFor('document.querySelector(' + JSON.stringify(panel + ' .product-framework-status') +
    ')?.textContent.includes(' + JSON.stringify(text) + ')');
  check(name, true);
}

async function readDownload(suffix) {
  for (let attempt = 0; attempt < 70; attempt += 1) {
    const filename = (await fs.readdir(chrome.downloads)).find(entry => entry.endsWith(suffix));
    if (filename) return fs.readFile(path.join(chrome.downloads, filename), 'utf8');
    await pause(150);
  }
  throw new Error('No completed download with suffix ' + suffix);
}

try {
  await chrome.command('Page.navigate', {url: chrome.base + '/index.html'});
  await chrome.waitFor('window.ProductExperienceApp?.ready', 30000);
  await chrome.click('#planner-create');
  await chrome.waitFor('OperatorPlannerApp.getProjects().length === 1');
  await chrome.evaluate(`(() => {
    const project = OperatorPlannerApp.getActiveProject();
    project.identity.name = 'FICTIONAL framework check';
    project.fictional = true;
    project.electrical.requested_grid_connection_mw = 42;
    OperatorPlannerApp.updateProject(project.project_id, project);
    SiteExplorerV4App.controller.assign('A', 'JNS-00614');
  })()`);
  await chrome.click('[data-product-view="compare"]');
  await chrome.control('framework-stage', 'formal_review');
  await checkStatus('Investigation scope required', 'Formal review without parcel scope remains unready');
  await chrome.control('framework-target-A', 'FICTIONAL parcel 91', 'input');
  await chrome.click(panel + ' [data-framework-target="A"] button');
  await checkStatus('Material evidence remains unresolved', 'Parcel scope leaves source and verification gaps visible');

  const suggest = panel + ' [data-framework-enquiry="electricity"]';
  await chrome.evaluate('document.querySelector(' + JSON.stringify(suggest) + ').closest("details").open = true');
  await chrome.click(suggest);
  await chrome.waitFor("DueDiligenceApp.getTasks().some(task => task.requirement_key === 'framework.v1/electricity')");
  const taskId = await chrome.evaluate(`(() => {
    const task = DueDiligenceApp.getTasks().find(item => item.requirement_key === 'framework.v1/electricity');
    return task.scope === 'A' && task.linked_cell_id === 'JNS-00614' && task.enquiry_status === 'not_requested' &&
      task.information_needed.includes('Triggered by the evidence state') ? task.task_id : null;
  })()`);
  check('A prepared enquiry retains scope and the reason for suggestion', taskId);

  const form = panel + ' [data-framework-find="A"]';
  const input = {
    requirementId: 'electricity', outcome: 'not_satisfied', classification: 'externally_verified',
    reviewState: 'reviewed', verificationStatus: 'verified', reviewer: 'FICTIONAL grid engineer',
    source: 'FICTIONAL provider <test reference>', sourceDate: '2026-01-01',
    spatialScope: 'FICTIONAL parcel 91', basis: 'FICTIONAL shortfall for review.',
    credibility: 'FICTIONAL provider example', completeness: 'Covers scope and demand',
    relevance: 'Matches the exact proposed site and connection', linkedEnquiryId: taskId,
  };
  await chrome.evaluate('(() => {const form = document.querySelector(' + JSON.stringify(form) + ');' +
    'form.closest("details").open = true; for (const el of form.querySelectorAll("details")) el.open = true;' +
    'for (const [name, value] of Object.entries(' + JSON.stringify(input) + ')) form.elements[name].value = value;})()');
  await chrome.click(form + ' button[type="submit"]');
  await checkStatus('Critical constraint not satisfied', 'A scoped qualifying shortfall appears in the formal review');
  await chrome.evaluate('window.scrollTo(0,0)');
  await chrome.screenshot('desktop_framework_comparison.png');

  await chrome.click('[data-product-view="reports"]');
  await chrome.click('#product-download-current-report');
  const html = await readDownload('.html');
  check('Current HTML report keeps the shortfall and encodes the recorded source as text',
    html.includes('Critical constraint not satisfied') && html.includes('FICTIONAL provider &lt;test reference&gt;') &&
    html.includes('Human review required') && !html.includes('<test reference>'));
  await fs.writeFile(path.join(output, 'fictional-framework-investigation.html'), html);

  await chrome.evaluate(`(() => {
    const project = OperatorPlannerApp.getActiveProject();
    project.electrical.requested_grid_connection_mw = 60;
    OperatorPlannerApp.updateProject(project.project_id, project);
    ProductExperienceApp.refresh();
  })()`);
  await chrome.click('[data-product-view="compare"]');
  await checkStatus('Material evidence remains unresolved', 'Changing required electrical capacity reopens the evidence question');
  check('The previous finding remains available and marked for reassessment', await chrome.evaluate(
    'document.querySelector(' + JSON.stringify(panel) + ').textContent.includes("Reassessment required")'));
  await chrome.viewport(390, 844, true);
  await chrome.evaluate('document.querySelector(' + JSON.stringify(panel) + ').scrollIntoView({block:"start"})');
  await pause(120);
  await chrome.screenshot('mobile_framework_comparison.png');
  check('Framework comparison fits mobile page width', await chrome.evaluate('document.documentElement.scrollWidth <= innerWidth'));

  await chrome.click('#product-export-workspace');
  const exported = await readDownload('.json');
  const settings = JSON.parse(exported).framework_settings?.[0]?.state;
  check('Workspace download includes the target, recorded finding and enquiry association',
    settings?.stage === 'formal_review' && settings.targets?.A?.reference === 'FICTIONAL parcel 91' &&
    settings.findings?.length === 1 && settings.findings[0].linkedEnquiryId === taskId);
  const fixture = path.join(output, 'fictional-framework-workspace.json');
  await fs.writeFile(fixture, exported);
  await chrome.viewport(1440, 1000);
  await chrome.click('[data-product-view="files"]');
  await chrome.upload('#product-import-preview-file', fixture);
  await chrome.waitFor('!document.querySelector("#workspace-import-preview").hidden');
  await chrome.click('#workspace-import-confirm');
  await chrome.waitFor('OperatorPlannerApp.getProjects().length === 2');
  const importedId = await chrome.evaluate('DueDiligenceApp.getTasks()[0]?.task_id');
  check('Imported workspace has its own remapped enquiry identity', Boolean(importedId && importedId !== taskId));
  await chrome.click('[data-product-view="compare"]');
  await checkStatus('Material evidence remains unresolved', 'Imported action profile still requires fresh evidence');
  check('The imported evidence record links to the remapped enquiry', await chrome.evaluate(
    'document.querySelector(' + JSON.stringify(panel) + ').textContent.includes(' + JSON.stringify(importedId) + ')'));
  check('No uncaught browser exceptions', !chrome.errors.length);
} catch (error) {
  process.exitCode = 1;
  report.error = error.message;
  console.error(error);
} finally {
  report.finished_at_utc = new Date().toISOString();
  report.uncaught_exceptions = chrome.errors;
  await fs.writeFile(path.join(output, 'framework-browser.json'), JSON.stringify(report, null, 2) + '\n');
  await chrome.close();
}
