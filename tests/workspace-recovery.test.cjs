const { test } = require('node:test');
const assert = require('node:assert/strict');
const recovery = require('../src/product/workspace-recovery.js');
const framework = require('../src/product/evidence-framework.js');
const render = require('../src/product/investigation-report.js');

const workspace = { schema_version: 'legacy', projects: [{ project: { project_id: 'demo' } }] };
const original = JSON.stringify(workspace);
const validate = framework.validateSettings;
const parse = text => recovery.decode(text, JSON.parse, validate);

test('legacy transport preserves the original bytes and evidence-aware transport validates ownership', () => {
  assert.equal(recovery.encode(original, {}, validate), original);
  const settings = { ...framework.blankSettings(), stage: 'formal_review' };
  const text = recovery.encode(original, { demo: settings }, validate);
  const restored = parse(text);
  assert.deepEqual(restored.workspace, workspace);
  assert.equal(restored.workspaceText, original);
  assert.deepEqual(restored.settings.get('demo'), settings);
  assert.throws(() => parse(recovery.encode(original, { another: settings }, validate)), /unique imported projects/);
  const duplicate = JSON.parse(text);
  duplicate.framework_settings.push(duplicate.framework_settings[0]);
  assert.throws(() => parse(JSON.stringify(duplicate)), /unique imported projects/);
});

test('invalid settings and malformed files fail before any workspace can be applied', () => {
  assert.throws(() => parse('{ bad JSON'), /malformed JSON/);
  const good = recovery.encode(original, { demo: framework.blankSettings() }, validate);
  const unknownStage = JSON.parse(good);
  unknownStage.framework_settings[0].state.stage = 'approval_granted';
  assert.throws(() => parse(JSON.stringify(unknownStage)));
  assert.throws(() => parse(' '.repeat(recovery.BYTE_LIMIT + 1)), /supported file size/);
  assert.throws(() => parse(good.replace('assessment_workspace_json', 'unrecognised_property')), /invalid structure/);
});

test('current report retains identifiers and renders untrusted project fields as text', () => {
  const html = render({
    project: { identity: { name: 'A & B <Hello>' }, project_id: 'project-1', fictional: true, selected_cells: { A: 'JNS-00001', B: null } },
    calculation: { values: { average_daily_water_m3: 0 }, units: { average_daily_water_m3: 'm³/day' } },
    assessment: { schemaVersion: 'policy-1', stageLabel: 'Preliminary', statusLabel: 'Review required', humanReview: 'Review first', savedJudgement: { id: 'saved-1' }, alternatives: [] },
    records: [{ lifecycle: 'finalised', assessment_id: 'saved-1', revision: 1, scope: 'comparison', rationale: 'Historical rationale belongs to its memorandum' }],
    tasks: [{ title: 'Water <initial> & enquiries', scope: 'A', enquiry_status: 'under_review', evidence_status: 'not_assessed' }],
    identity: { software: '2.1.0-alpha.1', model: '1.1', dataset: 'abc123' },
    generatedAt: '2026-11-26T02:00:00Z',
  });
  assert.match(html, /A &amp; B &lt;Hello&gt;/);
  assert.match(html, /Water &lt;initial&gt; &amp; enquiries/);
  assert.match(html, /saved-1 · revision 1/);
  assert.match(html, /0 m³\/day/);
  assert.match(html, /Human review required/);
  assert.match(html, /default-src 'none'/);
  assert.doesNotMatch(html, /<Hello>|<initial>|Historical rationale belongs/);
});
