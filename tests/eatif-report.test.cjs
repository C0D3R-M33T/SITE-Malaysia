'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const report = require('../src/product/eatif-report');

const ref = id => ({ id, revisionId: 'v1' });

function context() {
  const action = { ...ref('action'), purpose: 'Recorded investigation', authorityRef: ref('owner') };
  const graph = {
    project: { id: 'fictional-report', name: 'Sector <A> & B', fictional: true },
    actions: [action],
    alternatives: [],
    roles: [{ ...ref('owner'), name: 'Record owner <utility>' }],
    obligations: [{ ...ref('obligation'), requirementRef: ref('requirement') }],
    requirements: [{ ...ref('requirement'), specification: 'Recorded 120 MW requirement' }],
    claims: [{ ...ref('claim'), proposition: 'Recorded serviceability claim' }],
    links: [{ ...ref('link'), claimRef: ref('claim'), evidenceRef: ref('source'), relationship: 'supports',
      rationale: 'Recorded rationale', policyEligibility: { status: 'pass' } }],
    evidence: [{ ...ref('source'), source: 'Fictional source', limitations: 'Original limitation' }],
    tasks: [],
  };
  const result = {
    label: 'CONDITIONAL REVIEW ONLY', blockers: [],
    obligations: [{
      obligationRef: ref('obligation'), status: 'conditional', criticality: 'mandatory',
      claims: [{ claimRef: ref('claim'), status: 'conditional', arguments: [{
        linkRef: ref('link'), eligible: false, issues: [{ message: 'Recorded date is outside the policy window' }],
      }] }],
      conditions: [{ description: 'Network work review', owner: ref('owner'), deadline: '2027-02-01',
        exposure: 'Desk review only', stopTrigger: 'Wait for written review' }],
    }],
  };
  return { graph, actionRef: ref('action'), result, runtime: { model: '1.1' } };
}

test('report preserves recorded condition ownership and distinguishes argument eligibility from a review assertion', () => {
  const html = report.render(context());
  assert.match(html, /Owner Record owner &lt;utility&gt;/);
  assert.match(html, /Recorded policy review pass/);
  assert.match(html, /Qualification not established for this obligation/);
  assert.match(html, /Recorded date is outside the policy window/);
  assert.match(html, /Sector &lt;A&gt; &amp; B/);
  assert.doesNotMatch(html, /Sector <A>/);
});

test('historical report renders its snapshot and only decisions for that exact assessment revision', () => {
  const snapshot = context();
  const live = context();
  live.graph.requirements[0].specification = 'Current 80 MW requirement';
  const assessment = { ...ref('assessment'), recommendation: 'Record the remaining work', snapshot };
  const decisions = [
    { assessmentRef: ref('assessment'), authorityRef: ref('owner'), disposition: 'Documentary hold',
      conditions: 'Review the conditions', dissent: 'Dissent remains recorded' },
    { assessmentRef: { ...ref('assessment'), revisionId: 'v2' }, disposition: 'Different revision disposition' },
  ];
  const html = report.render({ ...live, assessment, decisions });
  assert.match(html, /Recorded 120 MW requirement/);
  assert.match(html, /Documentary hold/);
  assert.match(html, /Review the conditions/);
  assert.match(html, /Dissent remains recorded/);
  assert.doesNotMatch(html, /Current 80 MW requirement|Different revision disposition/);
});
