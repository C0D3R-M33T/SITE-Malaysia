/* Standalone report of the current investigation at export time. */
(function (root, factory) {
  const render = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = render;
  if (root) root.renderSiteInvestigationReport = render;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const escape = value => String(value ?? 'Unknown').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
  const format = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 2 });

  function row(label, value) {
    return '<dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd>';
  }

  return function render({ project, calculation, assessment, records, tasks, identity, transmission, generatedAt }) {
    const projectName = escape(project.identity.name || 'Untitled project');
    const requirementRows = assessment.alternatives.map(alternative =>
      '<h3>Area ' + escape(alternative.scope) + ' · ' + escape(alternative.cellId) + '</h3>' +
      '<p>' + escape(alternative.statusLabel || assessment.statusLabel) + ' · Parcel or site reference: ' +
      escape(alternative.target) + '</p>' +
      '<table><thead><tr><th scope="col">Requirement</th><th scope="col">Constraint</th><th scope="col">Evidence to obtain</th></tr></thead><tbody>' +
      alternative.requirements.map(requirement => '<tr><th scope="row">' + escape(requirement.label) +
        '</th><td>' + escape(requirement.stateLabel) + '<br><small>' +
        escape(requirement.evidenceSufficiency) + '</small></td><td>' + escape(requirement.verification) +
        '<br><small>' + escape(requirement.stakeholder) + '</small>' +
        (requirement.findings || []).filter(finding => !finding.historical && !finding.stale && !finding.superseded)
          .map(finding => '<br><small>Recorded source: ' + escape(finding.source) + '</small>').join('') + '</td></tr>').join('') + '</tbody></table>'
    ).join('');
    const estimates = Object.entries(calculation.values).map(([name, value]) =>
      row(name.replaceAll('_', ' '), Number.isFinite(value) ? format.format(value) + ' ' + calculation.units[name] : null)).join('');
    const enquiryRows = tasks.filter(task => !task.archived).map(task =>
      '<li><strong>' + escape(task.title) + '</strong> · ' + escape(task.scope) + ' · ' +
      escape(task.enquiry_status.replaceAll('_', ' ')) + ' · Evidence ' +
      escape(task.evidence_status.replaceAll('_', ' ')) + '</li>').join('');
    const linked = records.find(record => record.assessment_id === assessment.savedJudgement?.id);
    return `<!doctype html>
<html lang="en-MY"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${projectName} | Investigation brief</title>
<style>
*{box-sizing:border-box}body{color:#183039;font:15px/1.5 system-ui,sans-serif;margin:0}main{max-width:840px;padding:32px 22px;margin:auto}h1,h2,h3{line-height:1.2}h1{border-top:4px solid #126459;padding-top:16px}section{margin:24px 0}dl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:6px 16px}dd{margin:0;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border-bottom:1px solid #cad9d9;padding:8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}thead th{background:#eaf2f1}small{color:#36545d}li{margin:.4em 0}@media print{main{padding:0}tr{break-inside:avoid}thead{display:table-header-group}}
</style></head>
<body><main><h1>Current investigation brief</h1><p><strong>${projectName}</strong> · ${project.fictional ? 'Fictional example' : 'User project'}</p>
<p>Human review required. The brief records the project and action-specific evidence state at export.</p>
<section><h2>Project and evidence identities</h2><dl>${row('Project ID', project.project_id)}${row('Generated', generatedAt)}
${row('Software version', identity.software)}${row('Action policy', assessment.schemaVersion)}${row('Screening model', identity.model)}${row('Processed evidence SHA-256', identity.dataset)}
${row('Mapped line context', transmission ? transmission.datasetId + ' · OSM ' + transmission.snapshotDate : 'Unavailable')}
${row('Mapped line dataset SHA-256', identity.transmission)}
${row('Area A', project.selected_cells.A)}${row('Area B', project.selected_cells.B)}
${row('Linked historical assessment', linked ? linked.assessment_id + ' · revision ' + linked.revision + ' · scope ' + linked.scope : 'None selected for this brief')}</dl>
<p>Use the screening memorandum to review the saved historical reasoning and its original evidence.</p></section>
<section><h2>Contemplated action</h2><p><strong>${escape(assessment.stageLabel)}</strong> · ${escape(assessment.statusLabel)}</p><p>${escape(assessment.humanReview)}</p>
${requirementRows || '<p>Select a screening area and define the relevant requirements to review evidence.</p>'}
<p>Regional screening is preliminary. Utility confirmation, parcel-specific evidence and formal management decisions require their own review.</p></section>
<section><h2>Resource estimates</h2><dl>${estimates}</dl><p>Estimates use the stated annual assumptions and a 365-day reference year. Peak and contracted demand are separate project inputs.</p></section>
<section><h2>Investigation enquiries</h2>${enquiryRows ? '<ul>' + enquiryRows + '</ul>' : '<p>No active enquiries recorded.</p>'}</section>
</main></body></html>\n`;
  };
});
