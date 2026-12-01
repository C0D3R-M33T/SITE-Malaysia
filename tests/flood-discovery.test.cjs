const { test } = require('node:test');
const assert = require('node:assert/strict');
const { floodEvidence, rankCandidates } = require('../src/product/spatial-discovery.js');
const data = require('../data/public/site-evidence-data.json');

const PRODUCT = 'riverine_rp50';

function cell(id, coverage, validFraction, unknownArea, positiveFraction, score) {
  const row = {
    coverage_state: coverage,
    cell_area_m2: 100,
    valid_fraction_of_cell: validFraction,
    unknown_area_m2: unknownArea,
    positive_fraction_of_valid: positiveFraction,
  };
  return { cell_id: id, rankable: true, score_baseline: score, exposure: { [PRODUCT]: row } };
}

const unknown = cell('unsupported', 'unsupported', 0, 100, null, 100);
const partialZero = cell('partial-zero', 'partially_supported', 0.5, 50, 0, 80);
const observedPositive = cell('full-positive', 'fully_supported', 1, 0, 0.12, 60);
const unavailable = { cell_id: 'missing-record', rankable: true, score_baseline: 90 };
const alternatives = [unknown, partialZero, observedPositive, unavailable];

test('unsupported exposure remains unknown with zero valid support', () => {
  assert.deepEqual(floodEvidence(unknown, PRODUCT), {
    coverage: 'unsupported', support: 0, unknown: 1, positive: null, exposure: 'unknown',
  });
  assert.deepEqual(floodEvidence(partialZero, PRODUCT), {
    coverage: 'partially_supported', support: 0.5, unknown: 0.5, positive: 0, exposure: 'zero',
  });
  assert.equal(floodEvidence(observedPositive, PRODUCT).exposure, 'positive');
  assert.equal(floodEvidence(unavailable, PRODUCT), null);
});

test('exploratory exposure filters distinguish unknown and zero', () => {
  const result = rankCandidates(alternatives, { floodProduct: PRODUCT, floodFilter: 'zero' });
  assert.deepEqual(result.candidates, [{ cell: partialZero, score: 80 }]);
  assert.equal(result.outsideFloodFilter, 1);
  assert.equal(result.unknownFloodFilter, 2);
});

test('coverage filter preserves published scores and counts partial and unsupported source support', () => {
  const result = rankCandidates(alternatives, { floodProduct: PRODUCT, floodFilter: 'incomplete' });
  assert.equal(result.rankedCount, 2);
  assert.equal(result.outsideFloodFilter, 1);
  assert.equal(result.unknownFloodFilter, 1);
  assert.deepEqual(result.candidates, [{ cell: unknown, score: 100 }, { cell: partialZero, score: 80 }]);
});

test('every frozen flood record can be displayed and source coverage stays product-specific', () => {
  for (const product of data.products) {
    for (const candidate of data.cells) assert.ok(floodEvidence(candidate, product.product_id));
  }
  const first = rankCandidates(data.cells, { floodProduct: PRODUCT, floodFilter: 'full' });
  const second = rankCandidates(data.cells, { floodProduct: 'coastal_rp50', floodFilter: 'full' });
  assert.equal(first.rankedCount, 921);
  assert.notEqual(first.rankedCount, second.rankedCount);
  assert.throws(() => rankCandidates([], { floodProduct: 'constructor', floodFilter: 'full' }), RangeError);
  assert.throws(() => rankCandidates([], { floodProduct: PRODUCT, floodFilter: 'unknown' }), RangeError);
});
