/* Optional ODbL context on the preserved map. No project records are written. */
(function (root) {
  'use strict';

  const document = root.document;
  const dataset = document.getElementById('transmission-context-data');
  if (!dataset) return;

  let data;
  try {
    data = JSON.parse(dataset.textContent);
    if (data.type !== 'FeatureCollection' || data.metadata?.dataset_id !== 'site.transmission_context.v1' ||
        !Array.isArray(data.features) || !data.features.length || !data.centroid_distance_km) return;
  } catch {
    return;
  }

  const collectionUrl = 'evidence/transmission-lines-v1.geojson';
  const formatDistance = new Intl.NumberFormat('en-MY', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const snapshotDate = data.metadata.source_snapshot_utc.slice(0, 10);
  const featureCount = data.features.length.toLocaleString('en-MY');
  const coverageNote = `The map includes ${featureCount} line segments tagged at 132 kV or higher in the ${snapshotDate} OpenStreetMap extract. ` +
    'The layer covers the mapped selection within the two study-state boundaries. Connection point, capacity, reinforcement and schedule require a provider response.';

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function distanceFor(cellId) {
    const kilometres = data.centroid_distance_km[cellId];
    return Number.isFinite(kilometres) ? kilometres : null;
  }

  function linePopup(properties) {
    const container = document.createElement('div');
    const title = properties.power_tag === 'cable' ? 'Mapped power cable' : 'Mapped power line';
    container.append(element('strong', title),
      element('p', `Reported voltage tag ${properties.voltage_tag} V`),
      element('p', `Location tag ${properties.location_tag || 'Unknown'}`),
      element('p', `OpenStreetMap way ${properties.osm_way_id} · ${snapshotDate}`),
      element('p', 'Consult the provider to establish service, capacity and connection route.'));
    return container;
  }

  function mount() {
    const explorer = root.SiteExplorerV4App;
    const unavailable = document.querySelector('.map-layers .unavailable-layer');
    const summary = document.getElementById('summary-content');
    if (!explorer?.map || !root.L || !unavailable || !summary) return;

    const control = document.createElement('input');
    control.type = 'checkbox';
    control.id = 'layer-transmission';
    control.setAttribute('aria-describedby', 'transmission-layer-notes');
    const label = element('label', ' Mapped high-voltage lines');
    label.prepend(control);
    unavailable.replaceWith(label);
    const notes = document.getElementById('layer-notes');
    notes.textContent = notes.textContent.replace(' Transmission-line geometry is not supplied.', '');
    const layerNote = element('p', coverageNote);
    layerNote.id = 'transmission-layer-notes';
    notes.after(layerNote);

    const pane = explorer.map.createPane('transmissionContextPane');
    pane.style.zIndex = '425';
    let overlay;
    control.addEventListener('change', () => {
      if (!control.checked) {
        if (overlay) explorer.map.removeLayer(overlay);
        return;
      }
      overlay ??= root.L.geoJSON(data, {
        pane: 'transmissionContextPane',
        bubblingMouseEvents: false,
        style: feature => ({color: '#943a1b', weight: 2.5, opacity: .9,
          dashArray: feature.properties.power_tag === 'cable' ? '4 4' : null}),
        onEachFeature: (feature, line) => line.bindPopup(() => linePopup(feature.properties)),
      });
      overlay.addTo(explorer.map);
    });

    const context = document.createElement('section');
    context.id = 'transmission-comparison';
    context.setAttribute('aria-labelledby', 'transmission-comparison-title');
    const heading = element('h4', 'Mapped power-line proximity');
    heading.id = 'transmission-comparison-title';
    const distances = document.createElement('ul');
    context.append(heading, distances, element('p',
      'Straight-line distance from the regional cell centroid to the closest retained line segment. Provider verification is required for utility service.'));
    summary.after(context);

    function showDistances() {
      const selection = explorer.controller.getState();
      distances.replaceChildren(...['A', 'B'].map(slot => {
        const cellId = selection[slot];
        const distance = cellId ? distanceFor(cellId) : null;
        const description = distance !== null ? `${formatDistance.format(distance)} km` : cellId ? 'Unknown' : 'Choose an area';
        return element('li', `${slot} · ${description}`);
      }));
    }
    new MutationObserver(showDistances).observe(summary, {childList: true});
    showDistances();

    const sources = document.getElementById('geography-sources');
    if (sources) {
      const original = [...sources.querySelectorAll('li')].find(item => item.textContent.startsWith('Transmission lines:'));
      original?.replaceWith(element('li', `Mapped high-voltage lines · ${featureCount} clipped segments.`));
      const facts = element('p', `${coverageNote} © OpenStreetMap contributors. The derived database is available under ODbL 1.0. `);
      const download = element('a', 'Download GeoJSON');
      download.href = collectionUrl;
      download.download = 'transmission-lines-v1.geojson';
      facts.append(download);
      sources.append(facts);
    }
  }

  root.SiteTransmissionContext = Object.freeze({distanceFor, datasetId: data.metadata.dataset_id, snapshotDate});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})(window);
