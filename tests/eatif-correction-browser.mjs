/** Real Chrome checks through the RCEA editor, assessment and workspace controls. */
import { promises as fs } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { launchChrome, pause } from './helpers/chrome.mjs';

const release = path.resolve('EATIF_FRAMEWORK_ALIGNMENT_RELEASE');
const build = path.resolve(process.argv[2] || 'dist');
const output = path.resolve(process.argv[3] || path.join(release, 'correction-browser'));
const inputs = path.join(release, 'oracle/fictional-rcea-cases.json');
const legacyWorkspace = path.join(release, 'test-evidence/browser/fictional-eatif-workspace.json');
const browser = await launchChrome(build, output);
const manifest = await fs.readFile(path.join(build, 'build-manifest.json'));
const hash = source => createHash('sha256').update(source).digest('hex');
const receipt = {
  browser: browser.version.Browser,
  startedAt: new Date().toISOString(),
  buildManifestSha256: hash(manifest),
  sourceFixtureSha256: hash(await fs.readFile(inputs)),
  legacyWorkspaceSha256: hash(await fs.readFile(legacyWorkspace)),
  checks: [],
  cases: {},
};

const favourable = 'evidential_basis_supported_for_review';
const favourableLabel = 'EVIDENTIAL BASIS SUPPORTED FOR REVIEW';
const cases = [
  {
    id: 'F01', collection: 'roles', dependency: 'sponsor', expected: 'not_assessable',
    change: {
      roles: ['sponsor'], authority: null,
      changeReason: 'F01 fictional governance update withdraws decision authority.',
    },
  },
  {
    id: 'F02', collection: 'claims', dependency: 'A-plan', expected: 'evidence_not_sufficient',
    change: {
      proposition: 'The revised fictional plan includes a second independent technical review.',
      changeReason: 'F02 fictional investigation plan is revised without qualifying evidence.',
    },
  },
  {
    id: 'F03', collection: 'policies', dependency: 'policy-A2', expected: 'outside_scope_refer',
    change: {
      outsideScope: true,
      changeReason: 'F03 fictional policy excludes this action from scope.',
    },
  },
];

function check(name, passed, detail = {}) {
  receipt.checks.push({ name, status: passed ? 'PASS' : 'FAIL', ...detail });
  console.log(passed ? 'PASS' : 'FAIL', name);
  if (!passed) throw new Error(name);
}
async function navigate(view, subview = null) {
  await browser.evaluate(`ProductExperienceApp.navigate(${JSON.stringify(view)},${JSON.stringify(subview)})`);
  await pause(90);
}
async function selectProject(projectId) {
  await browser.control('planner-scenario', projectId);
  await browser.waitFor(`OperatorPlannerApp.getActiveId()===${JSON.stringify(projectId)}`);
}
async function download(selector, filename, sample) {
  const { name, ext } = path.parse(filename);
  const fileNames = async () => (await fs.readdir(browser.downloads)).filter(entry =>
    entry === filename || (entry.startsWith(name + ' (') && entry.endsWith(')' + ext)));
  const signature = async entry => {
    const stat = await fs.stat(path.join(browser.downloads, entry));
    return stat.mtimeMs + ':' + stat.size;
  };
  const seen = new Map();
  for (const entry of await fileNames()) seen.set(entry, await signature(entry));
  await browser.click(selector);
  for (let attempt = 0; attempt < 80; attempt++) {
    for (const entry of await fileNames()) {
      if (seen.get(entry) === await signature(entry)) continue;
      const content = await fs.readFile(path.join(browser.downloads, entry), 'utf8');
      if (sample) await fs.writeFile(path.join(output, sample), content);
      return content;
    }
    await pause(50);
  }
  throw new Error('Download incomplete: ' + filename);
}
async function finalise(rationale, recommendation, expectedCount) {
  await navigate('reports');
  await browser.control('eatif-reviewer', 'verifier/r1');
  await browser.evaluate(`(()=>{
    const form=document.getElementById('eatif-reviewer').form;
    form.elements.rationale.value=${JSON.stringify(rationale)};
    form.elements.recommendation.value=${JSON.stringify(recommendation)};
  })()`);
  await browser.click('#eatif-reviewer');
  await browser.evaluate("document.getElementById('eatif-reviewer').form.requestSubmit()");
  await browser.waitFor(`ProductExperienceApp.getRceaGraph()?.assessments.length===${expectedCount}`);
  return browser.evaluate('ProductExperienceApp.getRceaGraph().assessments.at(-1)');
}
async function historical(id, sample) {
  await navigate('reports');
  await browser.control('eatif-history', id);
  return download('#eatif-historical-report', 'site-eatif-historical.html', sample);
}
async function selectActionAndRead() {
  await navigate('compare', 'eatif');
  await browser.control('eatif-action', 'A-2/r1');
  return browser.evaluate(`({
    label:document.querySelector('[data-eatif-status] .eatif-result strong')?.textContent,
    text:document.querySelector('[data-eatif-status]').textContent
  })`);
}
async function appendRevision(scenario) {
  await navigate('investigate', 'rcea');
  await browser.control('eatif-record-type', scenario.collection);
  await browser.control('eatif-record', scenario.dependency + '/r1');
  const row = JSON.parse(await browser.evaluate("document.getElementById('eatif-record-json').value"));
  check(scenario.id + ' editor created the exact successor identity',
    row.id === scenario.dependency && row.revisionId === 'r2' &&
      row.previousRef.id === scenario.dependency && row.previousRef.revisionId === 'r1');
  await browser.control('eatif-record-json', JSON.stringify({ ...row, ...scenario.change }, null, 2), 'input');
  await browser.evaluate("document.getElementById('eatif-record-json').form.requestSubmit()");
  await browser.waitFor(`ProductExperienceApp.getRceaGraph()[${JSON.stringify(scenario.collection)}].some(row=>
    row.id===${JSON.stringify(scenario.dependency)} && row.revisionId==='r2')`);
}
async function readLegacy() {
  await navigate('files');
  await browser.upload('#product-import-preview-file', legacyWorkspace);
  await browser.waitFor("!document.getElementById('workspace-import-preview').hidden");
  const previousIds = await browser.evaluate('OperatorPlannerApp.getProjects().map(project=>project.project_id)');
  await browser.click('#workspace-import-confirm');
  await browser.waitFor(`OperatorPlannerApp.getProjects().length>${previousIds.length}`);
  const imported = await browser.evaluate(`(()=>{
    const graph=ProductExperienceApp.getRceaGraph();
    return graph.assessments.find(row=>row.actionRef.id==='C-6');
  })()`);
  const old = JSON.parse(await fs.readFile(legacyWorkspace, 'utf8')).rcea_projects[0].graph.assessments
    .find(row => row.actionRef.id === 'C-6');
  check('Prior 2.1.1 workspace imports with its original captured result', imported &&
    imported.id === old.id && JSON.stringify(imported.snapshot.result) === JSON.stringify(old.snapshot.result),
  { archivedResult: old.snapshot.result.status });
  const html = await historical(imported.id + '/' + imported.revisionId, 'prior-release-historical.html');
  check('Prior 2.1.1 historical report renders with its captured software and result',
    html.includes('Historical EATIF assessment') && html.includes('2.1.1-alpha.1') && html.includes(old.snapshot.result.label));
}

try {
  await browser.command('Page.navigate', { url: browser.base + '/index.html' });
  await browser.waitFor('!!window.ProductExperienceApp?.ready || !!window.ProductBootError', 25000);
  const version = await browser.evaluate('window.ProductExperienceApp?.version');
  receipt.softwareVersion = version;
  check('Corrective application opens an empty workspace', version === '2.1.2-alpha.1' &&
    await browser.evaluate('OperatorPlannerApp.getProjects().length===0'));
  await browser.click('#planner-load-demos');
  await browser.waitFor('OperatorPlannerApp.getProjects().length===3');
  const projectIds = await browser.evaluate('OperatorPlannerApp.getProjects().map(project=>project.project_id)');

  for (const [index, scenario] of cases.entries()) {
    await selectProject(projectIds[index]);
    await navigate('investigate', 'rcea');
    await browser.evaluate("document.getElementById('eatif-json-upload').closest('details').open=true");
    await browser.upload('#eatif-json-upload', inputs);
    await browser.waitFor('ProductExperienceApp.getRceaGraph()?.actions.length===5');
    const beforeUI = await selectActionAndRead();
    check(scenario.id + ' pinned r1 starts with the expected favourable current result', beforeUI.label === favourableLabel);
    const before = await finalise(
      scenario.id + ' assessment of the initial fictional enquiry plan and mandate.',
      'Review the fictional scope under the recorded initial authority.', 1,
    );
    check(scenario.id + ' initial finalisation captures favourable readiness without authorisation',
      before.snapshot.result.status === favourable && before.snapshot.result.authorisedDecision === null);
    const baselineHtml = await historical(before.id + '/' + before.revisionId, scenario.id + '-historical.html');
    await appendRevision(scenario);

    const nowUI = await selectActionAndRead();
    const expectedLabel = scenario.expected.replaceAll('_', ' ').toUpperCase();
    check(scenario.id + ' Compare shows the non-favourable current assessment',
      nowUI.label?.replaceAll(' / ', ' ') === expectedLabel && !nowUI.text.includes(favourableLabel),
    { observedLabel: nowUI.label });
    check(scenario.id + ' keeps the original pinned revision and affected obligation visible in Compare',
      nowUI.text.includes('Current applicability') && nowUI.text.includes(scenario.dependency) &&
      nowUI.text.includes('r1') && nowUI.text.includes('r2') &&
      nowUI.text.includes('Record the preliminary investigation scope, questions and responsible actors'));
    await browser.screenshot(scenario.id + '-compare.png');

    await navigate('reports');
    const liveHtml = await download('#eatif-current-report', 'site-eatif-current.html', scenario.id + '-current.html');
    check(scenario.id + ' current report carries the same blocker without rewriting the pinned action',
      liveHtml.includes(nowUI.label) && liveHtml.includes('Current applicability') && liveHtml.includes(scenario.dependency) &&
      liveHtml.includes('A-2 · r1') && liveHtml.includes('policy-A2 · r1') && !liveHtml.includes(favourableLabel));

    const baselineAgain = await historical(before.id + '/' + before.revisionId);
    check(scenario.id + ' historical report is byte-identical after the live revision',
      baselineHtml === baselineAgain && baselineHtml.includes(favourableLabel));
    const after = await finalise(
      scenario.id + ' reassessment after the fictional material change.',
      'Resolve the applicability issue before carrying forward this action.', 2,
    );
    check(scenario.id + ' post-revision finalisation captures the blocker with the original predecessor',
      after.predecessorRef?.id === before.id && after.snapshot.result.status === scenario.expected &&
      after.snapshot.result.authorisedDecision === null);
    const recorded = await historical(after.id + '/' + after.revisionId, scenario.id + '-reassessment.html');
    check(scenario.id + ' new historical report reconstructs the blocked result',
      recorded.includes(nowUI.label) && recorded.includes('Historical EATIF assessment'));
    receipt.cases[scenario.id] = {
      projectId: projectIds[index], historicalId: before.id, reassessmentId: after.id,
      historicalResult: before.snapshot.result, reassessmentResult: after.snapshot.result,
      historicalHtmlSha256: hash(baselineHtml), currentHtmlSha256: hash(liveHtml),
    };
  }

  await readLegacy();
  await navigate('files');
  const exported = await download('#product-export-workspace', 'site-evidence-aware-workspaces.json', 'eatif-correction-fictional-workspace.json');
  const envelope = JSON.parse(exported);
  check('Workspace exports all revised projects and the earlier 2.1.1 project',
    envelope.schema_version === 'site.eatif.workspace.v1' && envelope.rcea_projects.length === 4);
  for (const scenario of cases) {
    const graph = envelope.rcea_projects.find(item => item.project_id === receipt.cases[scenario.id].projectId)?.graph;
    check(scenario.id + ' exported workspace retains both assessment snapshots and successor revision',
      graph?.assessments.length === 2 &&
        graph.assessments[0].snapshot.result.status === favourable &&
        graph.assessments[1].snapshot.result.status === scenario.expected &&
        graph[scenario.collection].find(row => row.id === scenario.dependency && row.revisionId === 'r2')?.changeReason === scenario.change.changeReason);
  }

  await browser.click('#workspace-backup-enable');
  await browser.waitFor("document.getElementById('workspace-backup-status').textContent.includes('Saved in this browser')");
  await browser.command('Page.reload', { ignoreCache: true });
  await browser.waitFor("!!window.ProductExperienceApp?.ready && !document.getElementById('workspace-backup-restore').hidden");
  await navigate('files');
  await browser.click('#workspace-backup-restore');
  await browser.waitFor('OperatorPlannerApp.getProjects().length===6');
  check('Opt-in backup recovers the combined projects', await browser.evaluate('OperatorPlannerApp.getProjects().length===6'));

  const file = path.join(output, 'eatif-correction-fictional-workspace.json');
  await navigate('files');
  await browser.upload('#product-import-preview-file', file);
  await browser.waitFor("!document.getElementById('workspace-import-preview').hidden");
  check('Combined import preview includes RCEA graphs',
    await browser.evaluate("document.getElementById('workspace-import-details').textContent.includes('versioned RCEA')"));
  const recoveredIds = await browser.evaluate('OperatorPlannerApp.getProjects().map(row=>row.project_id)');
  await browser.click('#workspace-import-confirm');
  await browser.waitFor('OperatorPlannerApp.getProjects().length===12');
  const allIds = await browser.evaluate('OperatorPlannerApp.getProjects().map(row=>row.project_id)');
  const importedIds = allIds.filter(id => !recoveredIds.includes(id));

  for (const [label, ids] of [['Backup', recoveredIds], ['Combined import', importedIds]]) {
    for (const scenario of cases) {
      let graph;
      for (const id of ids) {
        await selectProject(id);
        const current = await browser.evaluate('ProductExperienceApp.getRceaGraph()');
        if (current?.assessments.some(row => row.id === receipt.cases[scenario.id].historicalId)) {
          graph = current;
          break;
        }
      }
      check(label + ' ' + scenario.id + ' preserves both historical results under the remapped project',
        graph && graph.project.id !== receipt.cases[scenario.id].projectId &&
          JSON.stringify(graph.assessments[0].snapshot.result) === JSON.stringify(receipt.cases[scenario.id].historicalResult) &&
          JSON.stringify(graph.assessments[1].snapshot.result) === JSON.stringify(receipt.cases[scenario.id].reassessmentResult));
      const selected = await selectActionAndRead();
      check(label + ' ' + scenario.id + ' rerenders the current blocker after recovery',
        selected.label?.replaceAll(' / ', ' ') === scenario.expected.replaceAll('_', ' ').toUpperCase());
    }
  }

  receipt.externalRequests = browser.requests.filter(request =>
    !(request.url.startsWith(browser.base) || request.url.startsWith('blob:') || request.url.startsWith('data:'))).length;
  receipt.runtimeErrors = browser.errors.length;
  receipt.consoleErrors = browser.consoleErrors.length;
  check('Loopback workflow executed without external traffic or browser errors',
    receipt.externalRequests === 0 && receipt.runtimeErrors === 0 && receipt.consoleErrors === 0);
  receipt.passed = true;
} catch (error) {
  receipt.passed = false;
  receipt.error = error.message;
  receipt.context = await browser.evaluate(`({
    boot:window.ProductBootError, view:window.ProductExperienceApp?.getView(),
    compare:document.querySelector('[data-eatif-status]')?.textContent,
    history:document.querySelector('[data-eatif-history-status]')?.textContent,
    backup:document.getElementById('workspace-backup-status')?.textContent,
    editor:document.querySelector('[data-eatif-record-status]')?.textContent
  })`).catch(() => null);
  await browser.screenshot('failure.png').catch(() => {});
} finally {
  receipt.completedAt = new Date().toISOString();
  await fs.writeFile(path.join(output, 'eatif-correction-browser.json'), JSON.stringify(receipt, null, 2) + '\n');
  await browser.close();
}
console.log(JSON.stringify({ passed: receipt.passed, checks: receipt.checks.length, error: receipt.error }));
if (!receipt.passed) process.exitCode = 1;
