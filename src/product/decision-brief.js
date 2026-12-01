/* Render the demo's saved comparison as a standalone decision brief. */
(function (root, factory) {
  const render = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = render;
  if (root) root.renderSiteDecisionBrief = render;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const amount = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
  const points = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const calendar = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
  const escape = value => String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);

  function area(snapshot, scope) {
    const evidence = snapshot.geographical_evidence.find(cell => cell.scope === scope);
    const screening = JSON.parse(evidence.stored_screening_json);
    const exposure = JSON.parse(evidence.phase2b_json);
    return {
      id: escape(evidence.cell_id),
      score: screening.score_baseline,
      substation: screening.power_km,
      road: screening.road_km,
      population: screening.population_density_km2,
      riverFloodIsPartial: ['riverine_rp50', 'riverine_rp100'].some(
        product => exposure[product]?.coverage_state === 'partially_supported',
      ),
    };
  }

  function areaRow(candidate, label) {
    return `<tr><th scope="row">${candidate.id} <small>${label}</small></th>
      <td>${points.format(candidate.score)}</td>
      <td>${points.format(candidate.substation)}</td>
      <td>${points.format(candidate.road)}</td></tr>`;
  }

  function compare(lead, backup) {
    const margin = lead.score - backup.score;
    const notes = [margin === 0
      ? 'The scores tie. Area ID determines the screening order.'
      : `${lead.id} leads by ${margin < 0.005 ? 'less than 0.01' : points.format(margin)} points.`];
    if (backup.population < lead.population) notes.push(`${backup.id} has lower modelled population density.`);
    if (lead.riverFloodIsPartial) notes.push(`River flood models cover only part of ${lead.id}.`);
    return notes.join(' ');
  }

  function render(report) {
    const { snapshot, assessment_date: assessedOn } = report.source_assessment;
    const { identity, electrical, water, telecom, land } = snapshot.project_input;
    const lead = area(snapshot, 'A');
    const backup = area(snapshot, 'B');
    const name = escape(identity.name.replace(/^FICTIONAL\s*[—-]\s*/i, ''));
    const date = calendar.format(new Date(assessedOn + 'T00:00:00Z'));
    const openEnquiries = snapshot.tasks.filter(task => !task.archived &&
      !['closed', 'cancelled'].includes(task.enquiry_status)).length;
    const changed = report.current_comparison.requires_reassessment === true;

    return `<!doctype html>
<html lang="en-MY">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} | Fictional investigation brief</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; color: #172c32; font: 15px/1.48 system-ui, sans-serif; }
  main { max-width: 790px; margin: 0 auto; padding: 18px clamp(16px, 4vw, 38px); }
  p, h1, h2, dl, dd { margin: 0; }
  .document-header { display: flex; justify-content: space-between; align-items: baseline; gap: 8px 18px;
    flex-wrap: wrap; border-top: 4px solid #126459; padding: 13px 0; border-bottom: 1px solid #cedadb; }
  .project { font-size: 1.1rem; font-weight: 750; overflow-wrap: anywhere; }
  .meta, footer { color: #495f65; font-size: 0.85rem; }
  section { margin-top: 22px; }
  .label { color: #126459; font-size: 0.78rem; font-weight: 750; letter-spacing: 0.085em; text-transform: uppercase; }
  h1 { margin: 5px 0 8px; font-size: clamp(1.5rem, 5vw, 2.15rem); line-height: 1.12; letter-spacing: -0.025em; }
  h2 { margin-bottom: 7px; font-size: 1.06rem; line-height: 1.25; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { padding: 7px 8px; border-bottom: 1px solid #cedadb; text-align: right; }
  th:first-child { padding-left: 0; text-align: left; }
  thead th { color: #495f65; font-size: 0.79rem; font-weight: 650; vertical-align: bottom; }
  tbody th { font-weight: 700; white-space: nowrap; }
  tbody th small { color: #495f65; font-size: 0.75rem; font-weight: 500; }
  tbody td { white-space: nowrap; }
  .comparison-note { margin-top: 8px; color: #374e54; font-size: 0.9rem; }
  dl > div { display: grid; grid-template-columns: 8.5rem 1fr; gap: 16px; padding: 8px 0;
    border-top: 1px solid #cedadb; }
  dt { font-weight: 700; }
  footer { display: flex; align-items: baseline; flex-wrap: wrap; justify-content: space-between; gap: 4px 14px;
    border-top: 1px solid #cedadb; margin-top: 16px; padding-top: 9px; }
  footer strong { color: #176057; font-weight: 700; }
  .warning { margin-top: 14px; padding: 8px 11px; border-left: 3px solid #8d5b14; color: #694810; }
  @media screen and (max-width: 485px) {
    section { margin-top: 19px; }
    table { font-size: 0.875rem; }
    th, td { padding-inline: 4px; }
    thead th { font-size: 0.73rem; }
    tbody th small { display: block; }
    dl > div { grid-template-columns: 1fr; gap: 2px; }
  }
  @page { size: A4; margin: 15mm; }
  @media print {
    body { font-size: 11pt; }
    main { max-width: none; padding: 0; }
    h1 { font-size: 24pt; }
    section, table, footer { break-inside: avoid; }
  }
</style>
</head>
<body>
<main>
  <header class="document-header">
    <p class="project">${name}</p>
    <p class="meta">${escape(identity.preferred_state)} · <time datetime="${escape(assessedOn)}">${date}</time></p>
  </header>
  ${changed ? '<p class="warning">The workspace has changed since this assessment. Review those changes before acting on this brief.</p>' : ''}
  <section aria-labelledby="decision">
    <p class="label">Fictional investigation brief</p>
    <h1 id="decision">Compare two screening areas</h1>
    <p>Review both areas and the open enquiries before a human reviewer decides what to investigate.</p>
  </section>
  <section aria-labelledby="comparison">
    <h2 id="comparison">Screening comparison</h2>
    <table aria-labelledby="comparison">
      <thead><tr><th scope="col">Area</th><th scope="col">Baseline score</th><th scope="col">Mapped substation (km)</th><th scope="col">Major road (km)</th></tr></thead>
      <tbody>${areaRow(lead, 'Area A')}${areaRow(backup, 'Area B')}</tbody>
    </table>
    <p class="comparison-note">${compare(lead, backup)}</p>
  </section>
  <section aria-labelledby="checks">
    <h2 id="checks">Evidence to request</h2>
    <dl>
      <div><dt>Grid operator</dt><dd>Confirm capacity and timing for the requested ${amount.format(electrical.requested_grid_connection_mw)} MW connection.</dd></div>
      <div><dt>Water and fibre providers</dt><dd>Confirm ${amount.format(water.peak_daily_supply_m3)} m³/day of peak water supply with at least ${amount.format(water.minimum_reclaimed_share_pct)}% reclaimed water, and ${amount.format(telecom.minimum_carrier_count)} carriers with physically separate fibre routes.</dd></div>
      <div><dt>Land and planning team</dt><dd>Find ${amount.format(land.required_area_ha)} ha of developable land with ${amount.format(land.expansion_area_ha)} ha for expansion. Check planning constraints and parcel-level flood risk.</dd></div>
    </dl>
  </section>
  <footer>
    <strong>Fictional demonstration · Human review pending</strong>
    <span>${amount.format(openEnquiries)} open enquiries in the saved assessment</span>
  </footer>
</main>
</body>
</html>`;
  }

  return render;
});
