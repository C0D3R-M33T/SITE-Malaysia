/* Real Chrome verification of the aligned application, including history and migration. */
import { promises as fs } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { launchChrome, pause } from './helpers/chrome.mjs';

const build = path.resolve(process.argv[2] || 'dist');
const output = path.resolve(process.argv[3] || 'EATIF_FRAMEWORK_ALIGNMENT_RELEASE/test-evidence/browser');
const expectedVersion = JSON.parse(await fs.readFile(path.join(build,'build-manifest.json'),'utf8')).product_version;
const inputs = path.resolve('EATIF_FRAMEWORK_ALIGNMENT_RELEASE/oracle/fictional-rcea-cases.json');
const browser = await launchChrome(build,output);
const receipt = {browser:browser.version.Browser,startedAt:new Date().toISOString(),
  buildManifestSha256:createHash('sha256').update(await fs.readFile(path.join(build,'build-manifest.json'))).digest('hex'),checks:[]};
async function assert(name,expression) {
  const pass = Boolean(await browser.evaluate(expression));
  receipt.checks.push({name,status:pass?'PASS':'FAIL'});
  console.log(pass?'PASS':'FAIL',name);
  if (!pass) throw new Error(name);
}
async function nav(view,sub) {
  await browser.evaluate(`ProductExperienceApp.navigate(${JSON.stringify(view)},${JSON.stringify(sub || null)})`);
  await pause(90);
}
async function save(selector,ext,example) {
  const seen = new Map();
  for (const name of await fs.readdir(browser.downloads)) {
    const stat = await fs.stat(path.join(browser.downloads,name));
    seen.set(name,stat.mtimeMs+':'+stat.size);
  }
  await browser.click(selector);
  for (let attempt=0;attempt<80;attempt++) {
    for (const name of (await fs.readdir(browser.downloads)).filter(filename=>filename.endsWith(ext))) {
      const source=path.join(browser.downloads,name), stat=await fs.stat(source);
      if (seen.get(name)===stat.mtimeMs+':'+stat.size) continue;
      const content=await fs.readFile(source,'utf8');
      if (example) await fs.writeFile(path.join(output,example),content);
      return content;
    }
    await pause(50);
  }
  throw new Error('Download incomplete at '+selector);
}
try {
  await browser.command('Page.navigate',{url:browser.base+'/index.html'});
  await browser.waitFor('!!window.ProductExperienceApp?.ready || !!window.ProductBootError',25000);
  await assert('Aligned version boots with blank workspace', `ProductExperienceApp.version===${JSON.stringify(expectedVersion)} && OperatorPlannerApp.getProjects().length===0`);
  await browser.click('#planner-load-demos');
  await browser.waitFor('OperatorPlannerApp.getActiveProject()?.fictional');
  await browser.control('planner-field-electrical-requested_grid_connection_mw','120','input');
  await nav('investigate','rcea');
  await browser.evaluate(`document.getElementById('eatif-json-upload').closest('details').open=true`);
  await browser.upload('#eatif-json-upload',inputs);
  await browser.waitFor('ProductExperienceApp.getRceaGraph()?.actions.length===5');
  await assert('Fictional RCEA project imports into the active project without a synthetic score', `(()=>{const g=ProductExperienceApp.getRceaGraph();return g.project.fictional && g.project.id===OperatorPlannerApp.getActiveId() && g.project.originId==='fictional-eatif-worked-cases' && !('score' in g);})()`);
  await nav('compare','eatif');
  await browser.control('eatif-action','A-2/r1');
  await assert('Case A supports framing information gathering without approving investment', `document.querySelector('[data-eatif-status]').textContent.includes('EVIDENTIAL BASIS SUPPORTED FOR REVIEW')`);
  await browser.control('eatif-action','A-6/r1');
  await assert('Case A has insufficient commitment evidence despite the screening context', `document.querySelector('[data-eatif-status]').textContent.includes('EVIDENCE NOT SUFFICIENT')`);
  await browser.control('eatif-action','B-6/r1');
  await assert('Case B retains conditional power and water support as separate claim results', `(()=>{const t=document.querySelector('[data-eatif-status]').textContent;return t.includes('CONDITIONAL') && t.includes('SUPPORTED') && t.includes('EVIDENCE NOT SUFFICIENT') && t.includes('Stop or review');})()`);
  await browser.screenshot('desktop-conditional-action.png');
  await browser.viewport(390,844,true);
  await assert('EATIF assessment fits the mobile viewport', 'document.documentElement.scrollWidth<=innerWidth');
  await browser.evaluate(`document.getElementById('eatif-action').scrollIntoView({block:'start'})`);
  await browser.screenshot('mobile-conditional-action.png');
  await browser.viewport(1440,1000,false);
  await browser.control('eatif-action','C-6/r1');
  await assert('Case C keeps opposing documents and reports conflict', `document.querySelector('[data-eatif-status]').textContent.includes('CONFLICTING') && document.querySelector('[data-eatif-status] summary')?.textContent.includes('2 evidence argument')`);
  await nav('reports');
  await browser.control('eatif-reviewer','verifier/r1');
  await browser.evaluate(`(()=>{const form=document.querySelector('#eatif-reviewer').form;form.elements.recommendation.value='Refer the fictional documents for an independent utility review.';form.elements.rationale.value='The documents conflict on the 120 MW scoped proposition.';})()`);
  await browser.click('#eatif-reviewer');
  await browser.evaluate("document.querySelector('#eatif-reviewer').form.requestSubmit()");
  await browser.waitFor('ProductExperienceApp.getRceaGraph().assessments.length===1');
  const before = await save('#eatif-historical-report','.html','fictional-historical-assessment.html');
  const current = await save('#eatif-current-report','.html','fictional-current-assessment.html');
  if (!before.includes('120 MW') || !before.includes('Historical EATIF assessment') ||
      !current.includes('Current EATIF investigation assessment') || !before.includes('No external disposition recorded')) throw new Error('Report type or authority boundary was lost');
  receipt.checks.push({name:'Current and historical exports keep separate authority and saved rationale',status:'PASS'});
  await nav('overview','brief');
  await browser.control('planner-field-electrical-requested_grid_connection_mw','80','input');
  await nav('reports');
  await assert('A changed operator input flags the affected dependency while preserving the historical outcome', `(()=>{const t=document.querySelector('[data-eatif-history-status]').textContent;return t.includes('operator/electrical.requested_grid_connection_mw') && t.includes('Review affected dependencies');})()`);
  const after = await save('#eatif-historical-report','.html');
  if (before!==after) throw new Error('Historical HTML changed after a live edit');
  receipt.checks.push({name:'Historical HTML remains byte-identical after live change',status:'PASS'});
  await nav('files');
  const exported = await save('#product-export-workspace','.json','fictional-eatif-workspace.json');
  const envelope=JSON.parse(exported);
  if (envelope.schema_version!=='site.eatif.workspace.v1' || envelope.rcea_projects[0].graph.assessments.length!==1) throw new Error('Versioned transport omitted history');
  receipt.checks.push({name:'Combined workspace exports exact RCEA and legacy state',status:'PASS'});
  await browser.click('#workspace-backup-enable');
  await browser.waitFor('document.getElementById("workspace-backup-status").textContent.includes("Saved in this browser")');
  await browser.command('Page.reload',{ignoreCache:true});
  await browser.waitFor('!!window.ProductExperienceApp?.ready && !document.getElementById("workspace-backup-restore").hidden');
  await nav('files');
  await browser.click('#workspace-backup-restore');
  await browser.waitFor('ProductExperienceApp.getRceaGraph()?.assessments.length===1');
  await assert('Opt-in backup restored complete historical graph and distinct remapped project identity', `(()=>{const g=ProductExperienceApp.getRceaGraph();return g.project.id!==${JSON.stringify(envelope.rcea_projects[0].graph.project.id)} && g.assessments[0].snapshot.graph.project.originId==='fictional-eatif-worked-cases' && g.assessments[0].snapshot.result.status==='evidence_not_sufficient';})()`);
  const file=path.join(output,'fictional-eatif-workspace.json');
  await nav('files');
  await browser.upload('#product-import-preview-file',file);
  await browser.waitFor('!document.getElementById("workspace-import-preview").hidden');
  await assert('Current transport gets an import preview including its RCEA graph', `document.getElementById('workspace-import-details').textContent.includes('versioned RCEA')`);
  await browser.click('#workspace-import-confirm');
  await browser.waitFor('OperatorPlannerApp.getProjects().length===6');
  await assert('Combined import preserves previous work and exact RCEA history', `ProductExperienceApp.getRceaGraph()?.assessments.length===1 && OperatorPlannerApp.getProjects().length===6`);
  const requests=browser.requests.filter(request=>!(request.url.startsWith(browser.base)||request.url.startsWith('blob:')||request.url.startsWith('data:')));
  receipt.externalRequests=requests.length;
  receipt.runtimeErrors=browser.errors.length;
  receipt.consoleErrors=browser.consoleErrors.length;
  receipt.passed=receipt.externalRequests===0 && receipt.runtimeErrors===0 && receipt.consoleErrors===0;
} catch (error) {
  receipt.passed=false;
  receipt.error=error.message;
  receipt.context=await browser.evaluate(`({boot:window.ProductBootError,view:window.ProductExperienceApp?.getView(),history:document.querySelector('[data-eatif-history-status]')?.textContent,backup:document.getElementById('workspace-backup-status')?.textContent,app:document.querySelector('[data-eatif-record-status]')?.textContent})`).catch(()=>null);
  await browser.screenshot('failure.png').catch(()=>{});
} finally {
  receipt.completedAt=new Date().toISOString();
  await fs.writeFile(path.join(output,'eatif-browser.json'),JSON.stringify(receipt,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(receipt));
if (!receipt.passed) process.exitCode=1;
