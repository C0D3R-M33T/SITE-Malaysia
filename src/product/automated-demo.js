/* Assemble and open a fictional investigation through the existing workspace APIs. */
(function (root, factory) {
  const node = typeof module !== 'undefined' && module.exports;
  const api = factory(
    node ? require('../legacy/operator_planner_v1/core.js') : root.OperatorPlannerCore,
    node ? require('../legacy/operator_planner_v1/evidence.js') : root.OperatorPlannerEvidence,
    node ? require('../legacy/due_diligence_register_v1/core.js') : root.DueDiligenceCore,
    node ? require('../legacy/analyst_assessment_v1/core.js') : root.AnalystAssessmentCore,
    node ? require('./spatial-discovery.js') : root.SiteSpatialDiscovery,
  );
  if (node) module.exports = api;
  if (root) root.SiteAutomatedDemo = api;
})(typeof window === 'undefined' ? null : window, function (Operator, Evidence, Enquiries, Assessment, Discovery) {
  'use strict';

  const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat('en-GB', { style: 'percent' });
  const malaysiaDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  function dateInMalaysia(date) {
    const { year, month, day } = Object.fromEntries(malaysiaDate.formatToParts(date)
      .map(part => [part.type, part.value]));
    return [year, month, day].join('-');
  }

  function observation(value, unit) {
    return Number.isFinite(value) ? number.format(value) + ' ' + unit : 'unknown';
  }

  function describeCell(location, { cell, score }) {
    return `Location ${location} (${cell.cell_id}) scored ${number.format(score)} points. Its qualifying substation distance is ${observation(cell.power_km, 'km')}, its major road distance is ${observation(cell.road_km, 'km')}, and its modelled population density is ${observation(cell.population_density_km2, 'people/km²')}.`;
  }

  function buildWorkspace({ briefText, data, registry, date = new Date() }) {
    const timestamp = date.toISOString().replace(/\.\d{3}Z$/, 'Z');
    const calendarDate = dateInMalaysia(date);
    const project = Operator.parseProject(briefText);
    project.fictional = true;
    const region = project.identity.preferred_state;
    const ranking = Discovery.rankCandidates(data.cells, { region, scenario: 'baseline' });
    const [first, second] = ranking.candidates;
    if (!second) throw new Error('The fictional brief needs a search region with at least two scored cells.');

    project.selected_cells = { A: first.cell.cell_id, B: second.cell.cell_id };
    const allowedCells = data.cells.map(cell => cell.cell_id);
    const calculation = Operator.calculateProject(project, allowedCells);
    if (!calculation.valid) {
      throw new Error('Check the fictional brief. ' + calculation.validation.errors.map(error => error.message).join(' '));
    }

    const evidence = Evidence.buildEvidence(project, data, registry);
    let register = Enquiries.blankRegister(project.project_id);
    for (const suggestion of Enquiries.suggestInvestigations(project, evidence)) {
      const task = Enquiries.createTask(project, suggestion, { now: timestamp });
      register = Enquiries.addTask(register, task);
    }
    const support = Assessment.evidenceOptions(project, register, evidence, 'comparison');
    const weights = data.baseline.weights.baseline;
    const weightSummary = `${percent.format(weights.power)} qualifying substation proximity, ${percent.format(weights.road)} major road proximity and ${percent.format(weights.population)} modelled population density`;
    const order = first.score === second.score
      ? 'The two scores tie, so cell ID determines the order.'
      : `A leads B by ${number.format(first.score - second.score)} points under these weights.`;
    const requestedGrid = observation(project.electrical.requested_grid_connection_mw, 'MW');
    const peakWater = observation(project.water.peak_daily_supply_m3, 'm³/day');
    const land = observation(project.land.required_area_ha, 'ha');
    const draft = Assessment.createDraft(project, 'comparison', {
      now: timestamp,
      analyst_identifier: 'S.I.T.E. Malaysia demo runner',
      analyst_role: 'Automated fictional assessment',
      assessment_date: calendarDate,
      evidence_as_of: calendarDate,
      disposition: 'hold_pending_evidence',
      next_action: `Review Location A (${project.selected_cells.A}) and Location B (${project.selected_cells.B}) with the responsible investigation team.`,
      rationale: `The Baseline preset places these two cells first among ${number.format(ranking.rankedCount)} scored cells in ${region || 'the covered states'}. ${order} The investigation team should review both alternatives and the evidence gaps before deciding how to proceed.`,
      principal_factors: [describeCell('A', first), describeCell('B', second)].join(' '),
      information_limitations: 'Human review pending. This fictional exercise uses mapped distances, modelled population density and source-specific historical flood evidence. Proof of utility capacity, flood safety, land availability and planning permission requires site-specific evidence.',
      unresolved_requirements: `Verify deliverable grid capacity for the requested ${requestedGrid}, water supply for the planned peak of ${peakWater}, and ${land} of developable land. Confirm fibre service, reclaimed-water availability, expansion area, local flood exposure and planning constraints.`,
      assumptions: `Project requirements come from the fictional Harbour Learning DC brief. The published Baseline index uses ${weightSummary}. Geographic evidence retains its recorded source dates.`,
      reconsideration_conditions: 'Review the starting area if project requirements, the screening priorities or the evidence change. Compare both cells again once actual parcel and provider evidence is available.',
      next_investigation_actions: `Review the ${register.tasks.length} open enquiries. Start with utilities, actual parcels and local flood evidence before advancing the study.`,
      comments: 'Fictional demonstration generated automatically. The evidence-as-of date identifies the date this snapshot was assembled. The recorded source dates identify the age of the underlying data.',
      evidence_links: support.rows.map(({ scope, requirement_key }) => ({ scope, requirement_key })),
      linked_requirement_keys: [...new Set(support.rows.map(row => row.requirement_key))],
      linked_task_ids: support.tasks.map(task => task.task_id),
      source_product_ids: support.source_products.map(product => product.product_id),
      operator_sections: support.operator_sections,
    });
    const assessment = Assessment.finaliseAssessment(draft, project, register, evidence, {
      now: timestamp,
      allowed_cell_ids: allowedCells,
    });
    const workspace = Assessment.blankWorkspace();
    workspace.active_project_id = project.project_id;
    workspace.projects.push({ project, register, assessments: [assessment] });
    return Assessment.exportWorkspace(workspace, allowedCells);
  }

  function createRunner({ planner, assessment, report, assembleWorkspace }) {
    let demo = null;

    function savedAssessment() {
      if (!demo || !planner.getProjects().some(project => project.project_id === demo.projectId)) return null;
      if (planner.getActiveId() !== demo.projectId) {
        planner.selectProject(demo.projectId);
        if (planner.getActiveId() !== demo.projectId) throw new Error('Save any visible form edits before switching to the demo project.');
      }
      return assessment.getRecords().find(record => record.assessment_id === demo.assessmentId &&
        record.lifecycle === 'finalised' && !record.archived && !record.withdrawal_reason);
    }

    return {
      run() {
        let source = savedAssessment();
        if (!source) {
          const workspace = assessment.importWorkspace(assembleWorkspace());
          const entry = workspace.projects.find(project => project.project.project_id === planner.getActiveId());
          source = entry?.assessments[0];
          if (!source) throw new Error('The imported investigation is missing its demo assessment.');
          demo = { projectId: source.project_id, assessmentId: source.assessment_id };
        }
        report.sync();
        report.selectAssessment(source.assessment_id);
        return report.generate();
      },
      isActive() {
        return !!demo && planner.getActiveId() === demo.projectId && report.getSelectedAssessmentId() === demo.assessmentId;
      },
    };
  }

  return Object.freeze({ buildWorkspace, createRunner });
});
