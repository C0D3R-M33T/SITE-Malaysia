/* Rank the published screening cells using the preserved experimental scores. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SiteSpatialDiscovery = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const SCENARIOS = Object.freeze({
    baseline: 'Baseline',
    power_priority: 'Substation priority',
    road_priority: 'Road priority',
    population_priority: 'Population density priority',
  });
  const CRITERIA = [
    { key: 'power', label: 'Qualifying substation', valueKey: 'power_km', componentKey: 'power_component', unit: 'km' },
    { key: 'road', label: 'Major road', valueKey: 'road_km', componentKey: 'road_component', unit: 'km' },
    { key: 'population', label: 'Population density', valueKey: 'population_density_km2', componentKey: 'population_component', unit: 'people/km²' },
  ];
  const DEFAULT_SEARCH = Object.freeze({
    region: 'project',
    scenario: 'baseline',
    maxSubstationKm: null,
    maxRoadKm: null,
  });
  const SHORTLIST_SIZE = 5;
  const FLOOD_PRODUCTS = Object.freeze({
    riverine_rp50: 'Riverine RP50',
    riverine_rp100: 'Riverine RP100',
    coastal_rp50: 'Coastal RP50',
    coastal_rp100: 'Coastal RP100',
  });
  const FLOOD_FILTERS = Object.freeze({
    supported: 'Any valid source support',
    full: 'Full source support',
    incomplete: 'Partial or no valid source support',
    positive: 'Positive depth on valid support',
    zero: 'Modelled zero across valid support',
  });
  const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat('en-GB', { style: 'percent' });
  const floodPercent = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 2 });
  const list = new Intl.ListFormat('en-GB', { type: 'conjunction' });

  function floodEvidence(cell, product) {
    const row = cell?.exposure?.[product];
    const coverage = row?.coverage_state;
    if (!['fully_supported', 'partially_supported', 'unsupported'].includes(coverage)) return null;
    const { cell_area_m2: area, unknown_area_m2: unknown, valid_fraction_of_cell: valid } = row;
    if (![area, unknown, valid].every(Number.isFinite) ||
        area <= 0 || unknown < 0 || unknown > area * (1 + 1e-10) || valid < 0 || valid > 1) return null;
    const unknownFraction = Math.min(1, unknown / area);
    if (coverage === 'unsupported') {
      return { coverage, support: valid, unknown: unknownFraction, positive: null, exposure: 'unknown' };
    }
    const fraction = row.positive_fraction_of_valid;
    const positive = Number.isFinite(fraction) && fraction >= 0 && fraction <= 1 ? fraction : null;
    return {
      coverage,
      support: valid,
      unknown: unknownFraction,
      positive,
      exposure: positive === null ? 'unknown' : positive > 0 ? 'positive' : 'zero',
    };
  }

  function floodMatches(evidence, filter) {
    if (filter === 'supported') return evidence.coverage !== 'unsupported';
    if (filter === 'full') return evidence.coverage === 'fully_supported';
    if (filter === 'incomplete') return evidence.coverage !== 'fully_supported';
    return evidence.exposure === 'unknown' ? null : evidence.exposure === filter;
  }

  function rankCandidates(cells, {
    region = '', scenario = 'baseline', maxSubstationKm = null, maxRoadKm = null,
    floodProduct = '', floodFilter = '',
  } = {}) {
    if (!Object.hasOwn(SCENARIOS, scenario)) throw new RangeError('Choose a published score preset.');
    if (floodFilter && (!Object.hasOwn(FLOOD_FILTERS, floodFilter) || !Object.hasOwn(FLOOD_PRODUCTS, floodProduct))) {
      throw new RangeError('Choose a published flood product and an evidence filter.');
    }
    const limits = [['power_km', maxSubstationKm], ['road_km', maxRoadKm]]
      .filter(([, limit]) => limit !== null);
    if (limits.some(([, limit]) => !Number.isFinite(limit) || limit < 0)) {
      throw new RangeError('Distance limits must be non-negative numbers.');
    }

    const scoreKey = 'score_' + scenario;
    const ranked = [];
    let considered = 0;
    let outsideLimits = 0;
    let unknownDistance = 0;
    let unscored = 0;
    let outsideFloodFilter = 0;
    let unknownFloodFilter = 0;
    for (const cell of cells) {
      if (region && cell.state !== region) continue;
      considered++;
      if (limits.some(([key, limit]) => Number.isFinite(cell[key]) && cell[key] > limit)) {
        outsideLimits++;
        continue;
      }
      if (limits.some(([key]) => !Number.isFinite(cell[key]))) {
        unknownDistance++;
        continue;
      }
      if (floodFilter) {
        const evidence = floodEvidence(cell, floodProduct);
        const matches = evidence && floodMatches(evidence, floodFilter);
        if (matches === null) {
          unknownFloodFilter++;
          continue;
        }
        if (!matches) {
          outsideFloodFilter++;
          continue;
        }
      }
      const score = cell[scoreKey];
      if (cell.rankable !== true || !Number.isFinite(score)) {
        unscored++;
        continue;
      }
      ranked.push({ cell, score });
    }
    ranked.sort((left, right) => right.score - left.score || left.cell.cell_id.localeCompare(right.cell.cell_id, 'en-GB'));
    return {
      considered,
      outsideLimits,
      unknownDistance,
      unscored,
      rankedCount: ranked.length,
      candidates: ranked.slice(0, SHORTLIST_SIZE),
      ...(floodFilter && { outsideFloodFilter, unknownFloodFilter }),
    };
  }

  function describeFlood(evidence) {
    const display = value => {
      if (value > 0 && value < 0.0001) return '<0.01%';
      if (value < 1 && value > 0.9999) return '>99.99%';
      return floodPercent.format(value);
    };
    if (!evidence) return 'Source support and exposure unknown';
    if (evidence.coverage === 'unsupported') {
      return 'No valid source support · ' + display(evidence.unknown) + ' unknown · exposure unknown';
    }
    const coverage = evidence.coverage === 'fully_supported' ? 'Full support' : 'Partial support';
    const exposure = evidence.exposure === 'zero' ? 'Modelled zero on valid support' : evidence.exposure === 'positive'
      ? display(evidence.positive) + ' of valid support with positive modelled depth' : 'Modelled exposure unknown';
    return coverage + ' · ' + display(evidence.support) + ' valid, ' + display(evidence.unknown) + ' unknown · ' + exposure;
  }

  function mountComparison({ container, data, escapeHtml }) {
    const panel = container.ownerDocument.createElement('section');
    panel.className = 'product-card';
    panel.setAttribute('aria-labelledby', 'product-flood-comparison-title');
    panel.hidden = true;
    container.prepend(panel);
    const cells = new Map(data.cells.map(cell => [cell.cell_id, cell]));
    let displayed = '';
    return {
      sync(selection) {
        const a = cells.get(selection?.A);
        const b = cells.get(selection?.B);
        panel.hidden = !a && !b;
        const identity = JSON.stringify([a?.cell_id, b?.cell_id]);
        if (panel.hidden || displayed === identity) return;
        displayed = identity;
        const descriptions = Object.entries(FLOOD_PRODUCTS).map(([product, label]) => {
          const selected = [a, b].map(cell => '<td>' + (cell ? escapeHtml(describeFlood(floodEvidence(cell, product))) : 'Choose an area') + '</td>');
          return '<tr><th scope="row">' + label + '</th>' + selected.join('') + '</tr>';
        }).join('');
        panel.innerHTML = `
          <h2 id="product-flood-comparison-title">Flood evidence at a glance</h2>
          <p>Historical modelled exposure and source coverage by product. A site-specific assessment and applicable authority evidence are required for any parcel decision.</p>
          <div class="exposure-scroll" role="region" aria-label="Flood evidence by product" tabindex="0">
            <table class="comparison-table">
              <thead><tr><th scope="col">Historical model</th>
                <th scope="col">Location A<small>${escapeHtml(a?.cell_id || 'Choose an area')}</small></th>
                <th scope="col">Location B<small>${escapeHtml(b?.cell_id || 'Choose an area')}</small></th>
              </tr></thead>
              <tbody>${descriptions}</tbody>
            </table>
          </div>`;
      },
    };
  }

  function verificationNote(project) {
    const requests = [
      [project.electrical.requested_grid_connection_mw, 'MW of grid capacity'],
      [project.water.average_daily_demand_m3, 'm³/day average water supply'],
      [project.water.peak_daily_supply_m3, 'm³/day peak water supply'],
      [project.land.required_area_ha, 'ha of developable land'],
    ].filter(([value]) => Number.isFinite(value) && value >= 0)
      .map(([value, description]) => number.format(value) + ' ' + description);
    const brief = requests.length ? 'Your brief calls for ' + list.format(requests) + '. ' : '';
    return brief + 'Available power, water, fibre and buildable land need site-specific verification. Review flood and planning evidence in Compare.';
  }

  function mount({ settings, results, data, explorer, leaflet, escapeHtml }) {
    const regions = Object.keys(data.geography.state_bounds);
    settings.innerHTML = `
      <section class="product-card product-discovery-controls" aria-labelledby="discovery-title">
        <h2 id="discovery-title">Find candidate areas</h2>
        <p>The Regional Infrastructure and Population Screening Index uses mapped substation proximity, major-road proximity and modelled population density. Flood filters apply to the displayed shortlist.</p>
        <form id="discovery-form">
          <div class="product-discovery-fields">
            <label>Search region
              <select name="region" id="discovery-region">
                <option value="project">Project preference</option>
                <option value="">All covered states</option>
                ${regions.map(region => `<option value="${escapeHtml(region)}">${escapeHtml(region)}</option>`).join('')}
              </select>
            </label>
            <label>Score preset
              <select name="scenario" id="discovery-scenario">
                ${Object.entries(SCENARIOS).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}
              </select>
            </label>
            <label>Maximum distance to a qualifying substation (km)
              <input name="maxSubstationKm" id="discovery-substation-distance" type="number" min="0" step="any" placeholder="Any distance">
            </label>
            <label>Maximum major road distance (km)
              <input name="maxRoadKm" id="discovery-road-distance" type="number" min="0" step="any" placeholder="Any distance">
            </label>
            <label>Historical flood model
              <select name="floodProduct">
                ${Object.entries(FLOOD_PRODUCTS).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}
              </select>
            </label>
            <label>Flood evidence filter
              <select name="floodFilter">
                <option value="">Any source support or modelled exposure</option>
                ${Object.entries(FLOOD_FILTERS).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}
              </select>
            </label>
            <button type="submit" class="product-primary">Find candidates</button>
          </div>
        </form>
        <p class="product-context-note" id="discovery-verification"></p>
      </section>`;
    results.setAttribute('aria-labelledby', 'discovery-results-title');
    results.innerHTML = `
      <h2 id="discovery-results-title">Candidate shortlist</h2>
      <p id="discovery-summary" role="status"></p>
      <p class="product-discovery-weights"></p>
      <p class="product-discovery-sensitivity"></p>
      <ol class="product-discovery-list" role="list"></ol>
      <p id="discovery-assignment-status" role="status"></p>
      <button type="button" id="discovery-compare" data-product-view="compare" data-product-destination-subview="cells">Compare A and B</button>`;

    const form = settings.querySelector('form');
    const regionControl = form.elements.namedItem('region');
    const projectOption = regionControl.options[0];
    const verification = settings.querySelector('#discovery-verification');
    const summary = results.querySelector('#discovery-summary');
    const weightsLabel = results.querySelector('.product-discovery-weights');
    const sensitivity = results.querySelector('.product-discovery-sensitivity');
    const candidates = results.querySelector('.product-discovery-list');
    const assignmentStatus = results.querySelector('#discovery-assignment-status');
    const compare = results.querySelector('#discovery-compare');

    const map = explorer.map;
    const gridLayers = new Map(explorer.layers.grid.getLayers().map(layer => [layer.feature.properties.cell_id, layer]));
    const pane = map.createPane('discoveryPane');
    pane.style.zIndex = '430';
    pane.style.pointerEvents = 'none';
    const highlights = leaflet.layerGroup();
    let projectId;
    let preferredState = '';
    let lastRegion;
    let applied = DEFAULT_SEARCH;

    function searchRegion() {
      return applied.region === 'project' ? preferredState : applied.region;
    }

    function updateSelection(selection) {
      compare.disabled = !selection.A || !selection.B;
      for (const button of candidates.querySelectorAll('[data-candidate-slot]')) {
        const { candidateSlot: slot, candidateId: id } = button.dataset;
        const selected = selection[slot] === id;
        button.disabled = selection[slot === 'A' ? 'B' : 'A'] === id;
        button.setAttribute('aria-pressed', String(selected));
        button.setAttribute('aria-label', selected ? id + ' is Location ' + slot : 'Use ' + id + ' as Location ' + slot);
        const label = selected ? 'Location ' + slot : 'Use as ' + slot;
        if (button.textContent !== label) button.textContent = label;
      }
    }

    function updateHighlights(records) {
      highlights.clearLayers();
      for (const [index, { cell }] of records.entries()) {
        const gridLayer = gridLayers.get(cell.cell_id);
        highlights.addLayer(leaflet.geoJSON(gridLayer.feature, {
          pane: 'discoveryPane',
          interactive: false,
          style: { color: '#275878', weight: 2, fillOpacity: 0.15, dashArray: '4 4' },
        }));
        highlights.addLayer(leaflet.marker(gridLayer.getBounds().getCenter(), {
          pane: 'discoveryPane',
          interactive: false,
          keyboard: false,
          icon: leaflet.divIcon({
            className: 'product-discovery-map-rank',
            html: String(index + 1),
            iconSize: [22, 22],
          }),
        }));
      }
    }

    function candidateHtml({ cell, score }, index, weights) {
      const id = escapeHtml(cell.cell_id);
      const breakdown = CRITERIA.map(criterion => {
        const value = cell[criterion.valueKey];
        const component = cell[criterion.componentKey];
        const points = Number.isFinite(component) ? number.format(100 * component * weights[criterion.key]) + ' pts' : 'Unknown';
        const observed = Number.isFinite(value) ? number.format(value) + ' ' + criterion.unit : 'Unknown';
        return `<div><dt>${criterion.label}</dt><dd>${observed} · ${points}</dd></div>`;
      }).join('');
      const selectedFloodProduct = applied.floodProduct || 'riverine_rp50';
      const flood = escapeHtml(describeFlood(floodEvidence(cell, selectedFloodProduct)));
      const otherFloodProducts = Object.entries(FLOOD_PRODUCTS).filter(([product]) => product !== selectedFloodProduct)
        .map(([product, label]) => `<div><dt>${label}</dt><dd>${escapeHtml(describeFlood(floodEvidence(cell, product)))}</dd></div>`).join('');
      return `
        <li class="product-discovery-candidate" data-candidate-id="${id}">
          <h3>${index + 1}. ${id}</h3>
          <p>${escapeHtml(cell.state)} · <strong>${number.format(score)} pts</strong></p>
          <p><strong>${FLOOD_PRODUCTS[selectedFloodProduct]}</strong> · ${flood}</p>
          <details><summary>Other historical flood models</summary><dl>${otherFloodProducts}</dl></details>
          <details${index === 0 ? ' open' : ''}><summary>Score breakdown</summary><dl>${breakdown}</dl></details>
          <div class="product-discovery-actions">
            <button type="button" data-candidate-map="${id}" aria-label="Show ${id} on map">Show on map</button>
            <button type="button" data-candidate-slot="A" data-candidate-id="${id}">Use as A</button>
            <button type="button" data-candidate-slot="B" data-candidate-id="${id}">Use as B</button>
          </div>
        </li>`;
    }

    function renderSearch() {
      const region = searchRegion();
      const result = rankCandidates(data.cells, { ...applied, region });
      const weights = data.baseline.weights[applied.scenario];
      const scope = region || 'all covered states';
      const counts = [
        [result.outsideLimits, 'outside the distance limits'],
        [result.unknownDistance, 'missing a required distance'],
        [result.outsideFloodFilter, 'outside the flood evidence filter'],
        [result.unknownFloodFilter, 'with flood evidence insufficient to apply the filter'],
        [result.unscored, 'without a published score'],
      ].filter(([count]) => count > 0).map(([count, label]) => number.format(count) + ' ' + label);
      const distanceLimits = [
        [applied.maxSubstationKm, 'km to a qualifying substation'],
        [applied.maxRoadKm, 'km to a major road'],
      ].filter(([value]) => value !== null)
        .map(([value, label]) => 'up to ' + value + ' ' + label);
      const appliedLimits = distanceLimits.length ? ' Distance limits are ' + list.format(distanceLimits) + '.' : '';
      if (!result.considered) {
        summary.textContent = 'No screening grid covers ' + scope + '. Select Johor or Negeri Sembilan to search.';
      } else if (!result.rankedCount) {
        summary.textContent = 'No scored candidates match in ' + scope + '.' + appliedLimits;
      } else {
        summary.textContent = 'Showing ' + result.candidates.length + ' of ' + number.format(result.rankedCount) +
          ' scored cells in ' + scope + '.' + appliedLimits;
      }
      if (counts.length) summary.textContent += ' ' + list.format(counts) + '.';
      if (applied.floodFilter) summary.textContent += ' Exploratory flood evidence filter applied to ' + FLOOD_PRODUCTS[applied.floodProduct] + '.';
      weightsLabel.textContent = SCENARIOS[applied.scenario] + ' · ' +
        CRITERIA.map(criterion => criterion.label + ' ' + percent.format(weights[criterion.key])).join(' · ');
      weightsLabel.hidden = !result.considered;
      const candidatesById = new Set(result.candidates.map(({cell}) => cell.cell_id));
      if (candidatesById.size) {
        const alternativePresets = Object.entries(SCENARIOS).filter(([id]) => id !== applied.scenario);
        const overlaps = alternativePresets.map(([scenario, label]) => {
          const alternatives = rankCandidates(data.cells, { ...applied, region, scenario }).candidates;
          const shared = alternatives.filter(({cell}) => candidatesById.has(cell.cell_id)).length;
          return label + ' ' + shared + '/' + candidatesById.size + ' shared';
        });
        sensitivity.textContent = 'Shortlist overlap with other published presets under the same filters · ' + overlaps.join(' · ');
      } else {
        sensitivity.textContent = '';
      }
      assignmentStatus.textContent = '';
      lastRegion = region;
      updateHighlights(result.candidates);
      candidates.innerHTML = result.candidates.map((record, index) => candidateHtml(record, index, weights)).join('');
      updateSelection(explorer.controller.getState());
    }

    function sync(project) {
      if (projectId !== project.project_id) {
        projectId = project.project_id;
        applied = DEFAULT_SEARCH;
        lastRegion = undefined;
        form.reset();
      }
      const preference = project.identity.preferred_state?.trim() || '';
      preferredState = regions.find(region => region.toLowerCase() === preference.toLowerCase()) ?? preference;
      const optionText = 'Project preference · ' + (preferredState || 'all covered states');
      if (projectOption.textContent !== optionText) projectOption.textContent = optionText;
      const note = verificationNote(project);
      if (verification.textContent !== note) verification.textContent = note;
      if (searchRegion() !== lastRegion) renderSearch();
      else updateSelection(project.selected_cells);
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const substation = form.elements.namedItem('maxSubstationKm');
      const road = form.elements.namedItem('maxRoadKm');
      applied = {
        region: regionControl.value,
        scenario: form.elements.namedItem('scenario').value,
        maxSubstationKm: substation.value ? substation.valueAsNumber : null,
        maxRoadKm: road.value ? road.valueAsNumber : null,
        floodProduct: form.elements.namedItem('floodProduct').value,
        floodFilter: form.elements.namedItem('floodFilter').value,
      };
      renderSearch();
    });
    candidates.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const { candidateMap, candidateId, candidateSlot } = button.dataset;
      if (candidateMap) {
        map.fitBounds(gridLayers.get(candidateMap).getBounds(), { padding: [35, 35], maxZoom: 13, animate: false });
        map.getContainer().scrollIntoView({ block: 'center' });
        map.getContainer().focus({ preventScroll: true });
      } else if (candidateSlot && explorer.controller.getState()[candidateSlot] !== candidateId) {
        try {
          const selection = explorer.controller.assign(candidateSlot, candidateId);
          updateSelection(selection);
          assignmentStatus.textContent = 'Assigned ' + candidateId + ' to Location ' + candidateSlot + '.';
        } catch (error) {
          assignmentStatus.textContent = error.message;
        }
      }
    });

    return {
      sync,
      show(project) {
        results.hidden = !project;
        if (project) {
          sync(project);
          map.addLayer(highlights);
        } else {
          map.removeLayer(highlights);
        }
      },
    };
  }

  return Object.freeze({ rankCandidates, floodEvidence, mount, mountComparison });
});
