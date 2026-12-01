/* Present preserved screening and investigation records alongside new evidence tools. */
(function (root) {
  'use strict';
  const document = root.document;
  const byId = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const viewInfo = {
    overview: ['Project context', 'Overview', 'Review project requirements, derived estimates and the next investigation step.'],
    explore: ['Geographical context', 'Explore', 'Find candidate areas, inspect the evidence and choose screening areas A and B.'],
    compare: ['Alternative perspectives', 'Compare', 'Review differences, source support and unresolved requirements.'],
    investigate: ['Investigation workspace', 'Investigate', 'Organise enquiries and record your next investigation judgement.'],
    reports: ['Communication', 'Reports', 'Export a current investigation brief or prepare a memorandum from a saved assessment.'],
    methods: ['Evidence and transparency', 'Data & Methods', 'Understand what the information represents and where its limits lie.'],
    files: ['Local workspace', 'Workspace files', 'Export your investigation to keep it, or import a saved workspace.']
  };
  const tabs = {
    overview: [['brief','Project brief'],['estimates','Resource estimates']],
    explore: [['areas','Areas'],['discovery','Find candidates'],['facilities','Facility context']],
    compare: [['cells','Area comparison'],['requirements','Requirements & evidence'],['eatif','EATIF assessment'],['scenarios','Project scenarios']],
    investigate: [['enquiries','Enquiries'],['rcea','RCEA records'],['assessments','Assessments']]
  };
  const subviews = {overview:'brief',explore:'areas',compare:'cells',investigate:'enquiries'};
  let currentView = 'overview', lastProject = null, pending = false, fittedStudy = false;
  let rememberedMapView = null, navigationSequence = 0, fittingSelection = false;
  let formObserver, editorObserver;
  try {
    const P = root.OperatorPlannerApp, X = root.SiteExplorerV4App;
    const D = root.DueDiligenceApp, A = root.AnalystAssessmentApp, R = root.ManagementReportApp;
    if (!P || !X?.map || !D || !A || !R) throw new Error('The screening workspace did not finish loading. Reload the page to try again.');
    const data = JSON.parse(byId('site-evidence-data').textContent);
    const identity = JSON.parse(byId('site-engineering-identity').textContent);
    const cells = new Map(data.cells.map(cell => [cell.cell_id, cell]));
    const shell = document.createElement('div');
    shell.id = 'product-shell';
    const nav = ['overview','explore','compare','investigate','reports'];
    const symbols = {overview:'▦',explore:'◇',compare:'⇄',investigate:'≡',reports:'▤'};
    shell.innerHTML = `
      <a class="skip-link" id="product-skip" href="#product-main">Skip to workspace</a>
      <aside id="product-sidebar" aria-label="Application navigation">
        <div class="product-brand"><strong>S.I.T.E.</strong><small>MALAYSIA</small></div>
        <nav class="product-nav" aria-label="Main destinations">${nav.map(view => `<button type="button" data-product-view="${view}"><span aria-hidden="true">${symbols[view]}</span>${viewInfo[view][1]}</button>`).join('')}</nav>
        <div class="product-nav-secondary"><button type="button" data-product-view="methods">Data &amp; Methods ↗</button><p>Preliminary investigation<br>Johor · Negeri Sembilan</p></div>
      </aside>
      <div id="product-body">
        <header id="product-toolbar" class="product-toolbar">
          <div id="product-project-context"><span id="product-no-project">No active project</span></div>
          <div class="product-toolbar-actions">
            <span class="product-session-label">Optional browser backup</span>
            <a id="product-handbook-link" href="handbook/index.html" target="_blank" rel="noopener" aria-label="Handbook (opens in a new tab)">Handbook</a>
            <button type="button" data-product-view="files">Workspace files</button>
            <button type="button" id="product-export-workspace" class="product-primary" disabled>Export workspace</button>
          </div>
        </header>
        <div id="product-location-context" aria-label="Active project locations"><span id="product-demo-badge" class="site-badge site-badge--demo" hidden>Fictional demonstration</span><span id="product-location-a" class="product-location-chip">A · Not selected</span><span id="product-location-b" class="product-location-chip is-b">B · Not selected</span><span id="product-session-state">Create or import a project to begin.</span></div>
        <div id="product-notices"><p id="product-global-status" role="status" aria-live="polite" hidden></p></div>
        <main id="product-main" tabindex="-1">${Object.entries(viewInfo).map(([view,info]) => `<section id="product-view-${view}" class="product-view" aria-labelledby="product-title-${view}"${view==='overview'?'':' hidden'}><header class="product-view-heading"><p class="product-eyebrow">${info[0]}</p><h1 id="product-title-${view}" tabindex="-1">${info[1]}</h1><p>${info[2]}</p></header>${tabs[view]?`<div class="product-subnav" role="tablist" aria-label="${info[1]} sections">${tabs[view].map(([key,label])=>`<button type="button" id="product-tab-${view}-${key}" role="tab" data-product-subview="${key}" data-product-owner="${view}" aria-controls="product-${view}-${key}">${label}</button>`).join('')}</div>`:''}<div id="product-content-${view}" class="product-view-content">${tabs[view]?tabs[view].map(([key])=>`<section id="product-${view}-${key}" class="product-subview" role="tabpanel" aria-labelledby="product-tab-${view}-${key}"></section>`).join(''):''}</div></section>`).join('')}</main>
        <footer class="product-footer">Preliminary investigation support. Map evidence does not establish engineering feasibility, utility serviceability or investment approval.</footer>
      </div>`;
    document.body.append(shell);
    document.body.classList.add('product-experience');
    const move = (id, target) => { const node = typeof id === 'string' ? byId(id) : id; if (node) (typeof target === 'string' ? byId(target) : target).append(node); return node; };
    const create = (tag, className, html) => { const node = document.createElement(tag); if (className) node.className=className; if (html !== undefined) node.innerHTML=html; return node; };
    const title = (id, text) => { if (byId(id)) byId(id).textContent=text; };
    const section = (target, label, nodes, open=false) => {
      const node=create('details','product-card product-disclosure',`<summary>${label}</summary>`);node.open=open;
      for(const child of nodes) if(child)node.append(child);
      (typeof target==='string'?byId(target):target).append(node);return node;
    };

    // Move the actual project selector and controls. Their existing capture guards
    // and listeners remain authoritative, including cancel/discard behaviour.
    move('planner-project-switch','product-project-context');
    const actions=byId('planner-project-switch').querySelector('.planner-actions');
    section('planner-project-switch','Project actions',[actions]);
    title('planner-new','New project'); title('planner-delete','Delete project');
    byId('planner-scenario').previousElementSibling.textContent='Active project';
    move('planner-status','product-notices');

    const welcome=create('section','product-welcome',`<p class="product-eyebrow">Infrastructure screening, with context</p><h2>Start your next investigation.</h2><p class="product-welcome-intro">Bring project requirements, geographical evidence and analyst judgement into one organised workspace.</p><div class="product-welcome-grid"><article class="product-welcome-card" id="product-start-new"><p class="product-eyebrow">Start an investigation</p><h3>Create a project</h3><p>Enter what you know. Unknown requirements can stay blank.</p></article><article class="product-welcome-card" id="product-start-demo"><p class="product-eyebrow">See the workflow</p><h3>Explore a demonstration</h3><p>Use three clearly labelled fictional projects. All assumptions remain editable.</p></article><article class="product-welcome-card"><p class="product-eyebrow">Resume your work</p><h3>Import a workspace</h3><p>Open a saved project, enquiries and assessment history from your own file.</p><button type="button" id="product-import-start" data-product-view="files">Import workspace</button></article></div><p class="product-context-note">Analytical coverage: Johor and Negeri Sembilan. Export a workspace to keep a portable copy, or enable browser backup in Workspace files.</p>`);
    welcome.id='product-welcome';
    byId('product-view-overview').prepend(welcome);
    const automateButton = create('button', 'product-primary', 'Run fictional screening');
    automateButton.type = 'button';
    automateButton.id = 'product-automate';
    const automationEntry = create('div', 'product-automation-entry', '<p>Compare two areas for the fictional Harbour Learning DC project and open its investigation brief.</p>');
    automationEntry.prepend(automateButton);
    welcome.querySelector('.product-welcome-intro').after(automationEntry);
    const automationStatus = create('p', 'product-context-note');
    automationStatus.id = 'product-automation-status';
    automationStatus.setAttribute('role', 'status');
    automationStatus.hidden = true;
    byId('product-notices').append(automationStatus);
    move('planner-create','product-start-new');title('planner-create','Create project →');
    move('planner-load-demos','product-start-demo');title('planner-load-demos','Open fictional examples →');
    const summary=create('div','product-summary-grid');summary.id='product-project-summary';
    byId('product-content-overview').before(summary);
    move('operator-planner-panel','product-overview-brief');
    const operator=byId('operator-planner-panel');
    operator.setAttribute('role','region');operator.setAttribute('aria-label','Project requirements');operator.removeAttribute('aria-labelledby');
    move(document.querySelector('.planner-calculations'),'product-overview-estimates');
    title('operator-planner-title','Project requirements');title('planner-calculation-title','Estimates from stated assumptions');
    section('product-content-methods','Working with project assumptions',[
      operator.querySelector('.planner-intro'),operator.querySelector('.planner-privacy'),operator.querySelector('.planner-guide'),operator.querySelector('.planner-footnote')]);
    operator.querySelector('.planner-eyebrow')?.remove();
    operator.querySelector('.planner-section-nav')?.setAttribute('hidden','');
    byId('planner-section-electrical').open=true;
    const summaries={identity:'Project identity',electrical:'Electrical requirements',water:'Water requirements',cooling:'Cooling requirements',telecom:'Connectivity requirements',land:'Land & expansion'};
    for(const [key,label]of Object.entries(summaries)){const node=byId('planner-section-'+key).querySelector('summary');node.firstChild.textContent=label;}
    const overviewActions = create('div', 'product-overview-actions',
      '<button type="button" id="product-find-candidates" class="product-primary" data-product-view="explore" data-product-destination-subview="discovery">Find candidate areas</button>');
    byId('product-title-overview').parentElement.append(overviewActions);

    // One Leaflet DOM and instance, with its original layers and A/B controller.
    const mapGrid=create('div','product-explore-grid');mapGrid.id='product-explore-grid';
    byId('product-content-explore').prepend(mapGrid);
    const mapCard=create('div','product-map-card');mapCard.id='product-map-card';mapGrid.append(mapCard);
    move('management-map-region',mapCard);move('management-resize-region',mapCard);
    const inspection=create('aside','product-inspection',`<h2>Area selection</h2><p class="product-context-note">Choose screening cells for this project. A cell is not an identified land parcel.</p><div id="product-evidence-inspection"></div><button type="button" data-product-view="compare">Compare selected areas →</button>`);inspection.id='product-location-panel';mapGrid.append(inspection);
    inspection.insertBefore(byId('planner-cell-selectors'),byId('product-evidence-inspection'));
    const locateArea = create('form', 'product-location-search',
      '<label for="product-cell-search">Locate a screening area by ID</label><div class="product-overview-actions"><input id="product-cell-search" type="search" placeholder="e.g. JNS-00614" maxlength="9" autocomplete="off" required><button type="submit">Locate on map</button></div><p id="product-cell-search-status" role="status"></p>');
    inspection.insertBefore(locateArea, byId('product-evidence-inspection'));
    locateArea.addEventListener('submit', event => {
      event.preventDefault();
      const id = byId('product-cell-search').value.trim().toUpperCase();
      if (!cells.has(id)) {
        title('product-cell-search-status', 'No matching study-area ID found.');
        return;
      }
      const layer = X.layers.grid.getLayers().find(item => item.feature.properties.cell_id === id);
      if (!layer) {
        title('product-cell-search-status', 'Map geometry is unavailable for this area.');
        return;
      }
      X.map.fitBounds(layer.getBounds(), { maxZoom: 13, animate: false });
      title('product-cell-search-status', id + ' centred. Use the A/B selectors to include it in your comparison.');
    });
    const discoveryResults = create('section', 'product-card product-discovery-results');
    discoveryResults.hidden = true;
    mapGrid.append(discoveryResults);
    const discovery = root.SiteSpatialDiscovery.mount({
      settings: byId('product-explore-discovery'),
      results: discoveryResults,
      data,
      explorer: X,
      leaflet: root.L,
      escapeHtml: esc,
    });
    title('map-title','Study area');title('management-reset-height','Reset height');
    byId('management-resize-handle').querySelector('span').textContent='Resize map';
    byId('management-resize-handle').title='Drag to resize. Keyboard: Up/Down, Home/End.';
    title('management-resize-help','Resize the map by dragging the grip, or focus it and use Up/Down. Shift makes a larger adjustment; Home/End choose the height limits.');
    byId('management-resize-help').classList.add('site-sr-only');
    move('registry-panel','product-explore-facilities');
    byId('registry-panel').setAttribute('role','region');byId('registry-panel').setAttribute('aria-label','Facility context');byId('registry-panel').removeAttribute('aria-labelledby');
    title('registry-title','Facility context');
    // The built app serves registry downloads alongside index.html.
    for (const link of document.querySelectorAll('#registry-sources a[href^="../facility_registry_v1_1/"]')) {
      link.setAttribute('href', link.getAttribute('href').slice('../'.length));
    }
    const registryCoverage=byId('registry-panel').querySelector('.registry-overview');
    if(registryCoverage)registryCoverage.querySelector('summary').after(byId('registry-metrics'));
    byId('product-explore-areas').append(create('p','product-context-note','The Regional Infrastructure and Population Screening Index uses qualifying substation proximity, major-road proximity and modelled population density. Review utility serviceability, site conditions and planning evidence separately.'));

    const frameworkComparison = create('div');
    byId('product-compare-cells').append(frameworkComparison);
    move('preserved-comparison','product-compare-cells');
    const floodComparison = root.SiteSpatialDiscovery.mountComparison({
      container: byId('product-compare-cells'), data, escapeHtml: esc,
    });
    byId('product-compare-cells').prepend(frameworkComparison);
    byId('preserved-comparison').setAttribute('role','region');byId('preserved-comparison').setAttribute('aria-label','Selected area evidence');byId('preserved-comparison').removeAttribute('aria-labelledby');
    title('comparison-title','Selected area evidence');
    move('planner-section-evidence','product-compare-requirements');
    move('planner-scenario-comparison','product-compare-scenarios');byId('planner-scenario-comparison').open=true;
    move('dd-register','product-investigate-enquiries');
    const enquirySearch = create('label', '', 'Search visible enquiries<input id="product-enquiry-search" type="search" autocomplete="off" maxlength="160">');
    byId('dd-register').querySelector('.dd-filters').append(enquirySearch);
    const enquiryMatches = create('p', 'product-context-note');
    enquiryMatches.hidden = true;
    enquiryMatches.setAttribute('role', 'status');
    byId('dd-task-list').before(enquiryMatches);
    move('assessment-panel','product-investigate-assessments');
    const frameworkHistory = create('div');
    byId('product-investigate-assessments').append(frameworkHistory);
    title('dd-title','Enquiries');title('assessment-title','Analyst assessment');
    title('assessment-create','Create assessment draft');
    const empty=create('div','product-empty',`<span class="product-empty-symbol" aria-hidden="true">≡</span><h3>Turn evidence gaps into clear questions.</h3><p>Add an enquiry to record the information you need, who will investigate it and what the response establishes.</p><div class="product-empty-actions"><button type="button" data-product-open="dd-suggestions">Review suggested enquiries</button><button type="button" data-product-open="dd-manual">Create an enquiry</button></div>`);empty.id='product-enquiry-empty';byId('dd-dashboard').before(empty);
    section('dd-register','Enquiry records and their limits',[document.querySelector('.dd-memory-notice'),document.querySelector('.dd-lifecycle-note')]);
    section('assessment-panel','Assessment meaning and lifecycle',[
      document.querySelector('.assessment-boundary'),...byId('assessment-panel').querySelectorAll(':scope > .planner-help')]);
    for(const id of ['dd-register','assessment-panel'])byId(id).querySelector(':scope > .planner-eyebrow')?.remove();
    const reportPanel = move('management-report-panel', 'product-content-reports');
    const currentReport = create('section', 'product-card',
      '<h2>Current investigation brief</h2><p>Download the current project, evidence gaps, resource estimates and open enquiries for review.</p><button type="button" id="product-download-current-report">Download current brief (HTML)</button>');
    reportPanel.before(currentReport);
    reportPanel.querySelector('.planner-eyebrow')?.remove();
    title('management-report-title','Screening memorandum');
    const reportEmpty=create('div','product-empty',`<h3>Communicate a recorded assessment.</h3><p>Finalise an analyst assessment before preparing its memorandum. The report keeps the original reasoning and evidence snapshot.</p><button type="button" data-product-view="investigate" data-product-destination-subview="assessments">Go to assessments →</button>`);reportEmpty.id='product-report-empty';reportPanel.prepend(reportEmpty);
    const requirementsReport = section('product-content-reports', 'Current project requirements report', [document.querySelector('.planner-report-actions')]);
    section(reportPanel, 'How historical and current information are separated', [document.querySelector('.management-report-boundary')]);
    const technicalReports = create('details', 'product-card product-disclosure product-technical-reports', '<summary>Technical reports</summary>');
    technicalReports.id = 'product-technical-reports';
    const reportsHeading = byId('product-view-reports').querySelector('.product-view-heading');
    const automationResult = create('section', 'product-card product-automation-result', `
      <div class="product-automation-downloads">
        <button type="button" class="product-primary" id="product-automation-download">Download brief</button>
        <button type="button" id="product-automation-print" disabled>Print / Save as PDF</button>
      </div>
      <p id="product-automation-stale" class="product-context-note" hidden>Workspace edits are newer than this brief. Run the fictional screening again from Overview to review the saved assessment against those edits.</p>
      <iframe id="product-decision-brief" title="Harbour Learning DC investigation brief" sandbox="allow-same-origin allow-modals"></iframe>
      <details class="product-disclosure product-automation-review">
        <summary>Review the investigation</summary>
        <nav aria-label="Review the automated investigation" class="product-automation-stages">
          <button type="button" class="product-link-button" data-product-view="overview" data-product-destination-subview="brief">Project brief</button>
          <button type="button" class="product-link-button" data-product-view="explore" data-product-destination-subview="discovery">Candidate areas</button>
          <button type="button" class="product-link-button" data-product-view="compare" data-product-destination-subview="cells">Comparison</button>
          <button type="button" class="product-link-button" data-product-view="investigate" data-product-destination-subview="enquiries">Open enquiries</button>
          <button type="button" class="product-link-button" data-product-proxy="management-report-view-source">Assessment</button>
        </nav>
        <button type="button" id="product-automation-export" data-product-proxy="assessment-export-active">Export demo workspace</button>
      </details>`);
    automationResult.id = 'product-automation-result';
    automationResult.setAttribute('aria-label', 'Demo investigation brief');
    automationResult.hidden = true;
    reportPanel.before(automationResult, technicalReports);
    const briefFrame = byId('product-decision-brief');
    const briefPrint = byId('product-automation-print');
    const resizeBrief = new ResizeObserver(([{ target }]) => {
      briefFrame.style.height = Math.ceil(target.getBoundingClientRect().height) + 'px';
    });
    briefFrame.addEventListener('load', () => {
      const content = briefFrame.contentDocument?.querySelector('main');
      if (!content) return;
      resizeBrief.observe(content);
      briefPrint.disabled = false;
    });
    briefPrint.addEventListener('click', () => briefFrame.contentWindow.print());
    byId('product-automation-download').addEventListener('click', () => {
      const url = root.URL.createObjectURL(new Blob([briefFrame.srcdoc], { type: 'text/html;charset=utf-8' }));
      const link = create('a');
      link.href = url;
      link.download = 'harbour-learning-dc-decision-brief.html';
      link.click();
      root.setTimeout(() => root.URL.revokeObjectURL(url), 1500);
    });
    const automation = root.SiteAutomatedDemo.createRunner({
      planner: P,
      assessment: A,
      report: R,
      assembleWorkspace: () => root.SiteAutomatedDemo.buildWorkspace({
        briefText: byId('automation-demo-brief').textContent,
        data,
        registry: root.FacilityRegistryApp.data,
      }),
    });
    automateButton.addEventListener('click', async () => {
      if (automateButton.disabled) return;
      automateButton.disabled = true;
      automationStatus.className = 'product-context-note';
      automationStatus.textContent = 'Preparing the fictional investigation and investigation brief…';
      automationStatus.hidden = false;
      await new Promise(resolve => root.requestAnimationFrame(() => root.setTimeout(resolve, 0)));
      try {
        const report = automation.run();
        const brief = root.renderSiteDecisionBrief(report);
        resizeBrief.disconnect();
        briefPrint.disabled = true;
        briefFrame.srcdoc = brief;
        technicalReports.open = false;
        sync();
        navigate('reports');
        if (root.matchMedia('(max-width: 760px)').matches) {
          reportsHeading.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        automationStatus.hidden = true;
      } catch (error) {
        automationStatus.textContent = error.message;
        automationStatus.className = 'product-error';
      } finally {
        automateButton.disabled = false;
      }
    });

    // Full workspace files are the primary save mechanism. Earlier formats remain
    // explicit, available options with their original semantics and validation.
    move('assessment-files','product-content-files');byId('assessment-files').open=true;
    byId('assessment-files').querySelector('summary').textContent='Complete investigation workspace';
    title('assessment-export-active','Export active project workspace');title('assessment-export-all','Export all project workspaces');title('assessment-import','Import workspace');
    const workspacePanel = create('section', 'product-card');
    byId('product-content-files').prepend(workspacePanel);
    const workspace = root.SiteWorkspaceControls.mount({
      panel: workspacePanel,
      stateLabel: byId('product-session-state'),
      planner: P,
      assessment: A,
      allowedCells: [...cells.keys()],
      schedule,
    });
    const eatifOverview = create('section', 'product-card eatif-panel', `
      <h2>EATIF project framing</h2>
      <p data-eatif-overview role="status"></p>
      <details><summary>Define the project objective and scope</summary>
        <form class="eatif-fields">
          <label>Objective<textarea name="objectives" maxlength="12000" rows="2"></textarea></label>
          <label>Sponsor or decision owner<input name="sponsor" maxlength="500"></label>
          <label>Scope<input name="scope" maxlength="2000"></label>
          <label>Time horizon<input name="timeHorizon" maxlength="500"></label>
          <button type="submit">Save project framing</button>
        </form>
      </details>
      <button type="button" data-product-view="investigate" data-product-destination-subview="rcea">Open RCEA records</button>`);
    byId('product-overview-brief').prepend(eatifOverview);
    const eatifCompare = create('section', 'product-card eatif-panel', `
      <h2>Action-specific evidence assessment</h2>
      <p>Assess the requirements and evidence for one contemplated action. The regional screening index remains separate. A human decision requires documented authority.</p>
      <label for="eatif-action">Contemplated action</label><select id="eatif-action"></select>
      <div data-eatif-status></div>
      <button type="button" data-product-view="investigate" data-product-destination-subview="rcea">Record evidence or verification tasks</button>
      <button type="button" data-product-view="reports">Open assessment and reporting</button>`);
    byId('product-compare-eatif').append(eatifCompare);
    const eatifRecords = create('section', 'product-card eatif-panel', `
      <h2>Requirements, claims, evidence and actions</h2>
      <p>Frame the action, identify requirements, and record exact claims and arguments. Use the revision IDs to bind decision obligations and verification tasks.</p>
      <details><summary>Record entry order and authority</summary><ol>
        <li>Define alternatives, governance roles and the applicable policy.</li>
        <li>Record requirements and their testable claims.</li>
        <li>Qualify each evidence argument for a particular claim.</li>
        <li>Bind the action to its policy and exact obligations.</li>
        <li>Record verification responsibilities and reassess after material changes.</li>
      </ol></details>
      <form class="eatif-fields">
        <label>Record type<select id="eatif-record-type"></select></label>
        <label>Existing identity to revise<select id="eatif-record"></select></label>
        <button type="button" id="eatif-new-record">New record template</button>
        <label class="eatif-full">Record fields (JSON)<textarea id="eatif-record-json" rows="16" spellcheck="false"></textarea></label>
        <button type="submit">Save exact revision</button>
      </form>
      <p data-eatif-record-status role="status"></p>
      <details><summary>RCEA project file and manual worksheet</summary>
        <p>Use the full workspace export for combined planner and RCEA recovery. A standalone RCEA file can be imported into an active project without prior RCEA records.</p>
        <button type="button" id="eatif-json-download">Export structured RCEA project</button>
        <label>Import RCEA project<input id="eatif-json-upload" type="file" accept=".json,application/json"></label>
        <a href="eatif/rcea-worksheet.html" target="_blank" rel="noopener">Open standalone printable RCEA worksheet</a>
      </details>`);
    byId('product-investigate-rcea').append(eatifRecords);
    const eatifReports = create('section','product-card eatif-panel',`
      <h2>EATIF assessments and historical reports</h2>
      <form class="eatif-fields">
        <label>Reviewer<select id="eatif-reviewer" name="reviewer" required></select></label>
        <label class="eatif-full">Analyst recommendation<textarea name="recommendation" required maxlength="12000" rows="2"></textarea></label>
        <label class="eatif-full">Assessment rationale<textarea name="rationale" required maxlength="12000" rows="2"></textarea></label>
        <button type="submit">Finalise selected action assessment</button>
      </form>
      <label for="eatif-history">Saved assessment or predecessor for a successor record</label>
      <select id="eatif-history"></select>
      <div data-eatif-history-status role="status"></div>
      <button id="eatif-current-report" type="button">Download current EATIF report (HTML)</button>
      <button id="eatif-historical-report" type="button">Download historical EATIF report (HTML)</button>
      <p>The earlier screening memorandum uses the legacy assessment format, which is incomplete for EATIF history.</p>`);
    byId('product-content-reports').prepend(eatifReports);
    const eatif = root.SiteEatifWorkbench.mount({overview:eatifOverview,compare:eatifCompare,investigate:eatifRecords,
      reports:eatifReports,planner:P,store:workspace.graphs,identity,onChange:schedule});
    const framework = root.SiteEvidenceFramework;
    const frameworkContext = () => {
      const project = P.getActiveProject();
      const records = project ? A.getRecords() : [];
      const selectedId = A.getSelectedId();
      return {
        project,
        evidence: project ? P.getEvidence() : null,
        register: project ? D.getRegister() : null,
        settings: workspace.settings.get(project?.project_id) || framework.blankSettings(),
        record: records.find(record => record.assessment_id === selectedId) ||
          records.find(record => record.lifecycle === 'finalised' && !record.superseded_by_id),
      };
    };
    const frameworkUI = root.SiteEvidenceFrameworkUI.mount({
      readContext: frameworkContext,
      writeSettings(next) {
        const id = P.getActiveId();
        if (id) workspace.settings.set(id, framework.validateSettings(next));
        schedule();
      },
      comparisonMount: frameworkComparison,
      assessmentMount: frameworkHistory,
    });
    title('product-framework-comparison-title','Earlier investigation findings');
    byId('product-download-current-report').addEventListener('click', () => {
      const context = frameworkContext();
      if (!context.project) return;
      const html = root.renderSiteInvestigationReport({
        project: context.project,
        assessment: framework.assess(context),
        calculation: P.getCalculation(),
        tasks: D.getTasks(),
        records: A.getRecords(),
        identity,
        transmission: root.SiteTransmissionContext,
        generatedAt: new Date().toISOString(),
      });
      const url = root.URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const link = create('a');
      link.href = url;
      link.download = 'site-current-investigation-brief.html';
      link.click();
      root.setTimeout(() => root.URL.revokeObjectURL(url), 1000);
    });
    const fileControls = byId('assessment-files');
    fileControls.append(create('div', 'product-overview-actions',
      '<button type="button" id="product-import-preview-action">Choose workspace file</button><input id="product-import-preview-file" type="file" accept=".json,application/json" hidden>'));
    byId('assessment-import').hidden = true;
    byId('product-import-preview-action').addEventListener('click', () => byId('product-import-preview-file').click());
    let importSequence = 0;
    byId('product-import-preview-file').addEventListener('change', async event => {
      const file = event.target.files[0];
      if (!file) return;
      event.target.value = '';
      const sequence = ++importSequence;
      workspace.removePreview();
      if (file.size > root.SiteWorkspaceRecovery.BYTE_LIMIT) {
        workspace.status('Import rejected. File exceeds the supported size.');
        return;
      }
      try {
        const text = await file.text();
        if (sequence === importSequence) workspace.prepareFile(text);
      } catch (error) {
        if (sequence === importSequence) workspace.status('Import rejected. ' + error.message);
      }
    });
    for (const [id, all] of [['assessment-export-active', false], ['assessment-export-all', true]]) {
      byId(id).addEventListener('click', event => {
        if (workspace.exportFile(all)) event.stopImmediatePropagation();
      }, true);
    }
    const legacyFiles=section('product-content-files','Earlier file formats',[
      byId('dd-workspace-files'),document.querySelector('.planner-file-actions')]);
    legacyFiles.prepend(create('p','product-context-note','These smaller formats omit some investigation history. Use the complete workspace above to retain projects, enquiries and assessments.'));
    title('dd-export-active','Export project + enquiries');title('dd-export-all','Export all projects + enquiries');title('planner-export','Export project brief only');title('planner-import','Import project brief');
    byId('product-content-files').append(create('div','product-card',`<h2>Fictional demonstrations</h2><p>These editable examples contain invented project assumptions, enquiries and assessments. They are not recommended sites or real provider evidence.</p><p><a href="examples/fictional_assessment_workspace.json" download>Download complete demonstration workspace</a></p><button type="button" data-product-proxy="planner-load-demos">Add three fictional project examples</button>`));
    byId('assessment-save-reminder').hidden = true;
    byId('product-content-methods').prepend(create('div','product-card',`
      <h2>Read the data and methods guide</h2>
      <p>See where each data source came from, how the screening results were calculated, and how to review evidence for a proposed action.</p>
      <p><a id="product-methods-guide-link" href="data-and-methods/index.html" target="_blank" rel="noopener">Open the full Data &amp; Methods guide (opens in a new tab)</a></p>
      <dl class="product-method-list">
        <div><dt><a href="data-and-methods/index.html#sources">Data sources</a></dt><dd>${data.cells.length.toLocaleString('en-GB')} screening cells cover the study areas in Johor and Negeri Sembilan.</dd></div>
        <div><dt><a href="data-and-methods/index.html#screening">Regional screening</a></dt><dd>The index brings together mapped substation proximity, road proximity and modelled population density.</dd></div>
        <div><dt><a href="data-and-methods/index.html#flood">Flood evidence</a></dt><dd>Read each historical flood product separately. Areas without model coverage have unknown exposure.</dd></div>
        <div><dt><a href="data-and-methods/index.html#eatif">Evidence and decisions</a></dt><dd>Review claims, evidence and obligations for a specific action. Decisions require the appropriate human authority.</dd></div>
        <div><dt><a href="data-and-methods/index.html#validation">Verification</a></dt><dd>${esc(identity.software)} is the local corrective research freeze candidate. See what the technical checks covered.</dd></div>
      </dl>
      <p><a href="handbook/index.html">Beginner Handbook</a> · <a href="handbook/walkthrough/index.html">Screenshot walkthrough</a></p>
    `));
    const sources=byId('sources-content')?.closest('details');
    if(sources)move(sources,'product-content-methods');
    move(document.querySelector('.geography-provenance'),'product-content-methods');
    const originalNotice=document.querySelector('.research-notice');
    if(originalNotice)section('product-content-methods','Scope of the screening evidence',[originalNotice]);

    // Retain old hidden integration anchors/buttons for existing closure handlers;
    // they are not a second navigation offered to the user.
    const retained=create('div');retained.id='product-retained-integration';retained.hidden=true;
    for(const node of [document.querySelector('.site-header'),byId('management-context'),byId('explorer-workspace'),byId('management-footer'),byId('skip-to-comparison')])if(node)retained.append(node);
    document.body.append(retained);
    for(const view of ['explore','compare','investigate','reports']){
      const node=create('div','product-empty product-project-required',`<h2>Create a project to begin.</h2><p>Each project keeps its own requirements, areas and investigation history.</p><button type="button" data-product-view="overview">Set up your project →</button>`);
      byId('product-content-'+view).before(node);
    }

    function enhanceFields(){
      formObserver?.disconnect();
      for(const [group,keys]of Object.entries({electrical:['it_design_load_mw','requested_grid_connection_mw','annual_average_utilisation_pct','annual_pue'],water:['average_daily_demand_m3','peak_daily_supply_m3','annual_wue_l_per_kwh']})){
        const holder=byId('planner-fields-'+group);
        if(!holder.children.length||holder.querySelector('.product-advanced-fields'))continue;
        const extra=[...holder.children].filter(label=>{const field=label.querySelector('[data-planner-path]');return field&&!keys.includes(field.dataset.plannerPath.split('.').pop());});
        if(extra.length){const disclosure=create('details','product-advanced-fields',`<summary>Additional ${group==='electrical'?'electrical':'water'} requirements</summary><div class="planner-fields"></div>`);for(const label of extra)disclosure.lastElementChild.append(label);holder.append(disclosure);}
      }
      const desc=byId('planner-fields-identity').querySelector('textarea')?.closest('label');
      if(desc&&!desc.closest('.product-identity-description')){const details=create('details','product-identity-description','<summary>Project description (optional)</summary>');desc.before(details);details.append(desc);}
      formObserver?.observe(byId('planner-form'),{childList:true,subtree:true});
    }

    function enhanceAssessment(){
      editorObserver?.disconnect();
      const form=byId('assessment-form');
      if(form&&!form.dataset.productEnhanced){
        form.dataset.productEnhanced='true';
        const current=A.getRecords().find(record=>record.assessment_id===A.getSelectedId());
        if(current?.scope==='project')for(const heading of form.querySelectorAll('h5')){
          if(/Geographical evidence|Individual source products/.test(heading.textContent)){heading.hidden=true;if(heading.nextElementSibling)heading.nextElementSibling.hidden=true;}
        }
        const fields=form.querySelector('.assessment-fields');
        const groups=[['Analyst and dates',['analyst_identifier','analyst_role','assessment_date','evidence_as_of'],true],['Reasoning and next action',['next_action','rationale','principal_factors'],true],['Limitations and reconsideration',['information_limitations','unresolved_requirements','assumptions','reconsideration_conditions','next_investigation_actions'],false],['Additional notes',['comments','revision_reason'],false]];
        for(const [label,keys,open]of groups){const labels=keys.map(key=>byId('assessment-field-'+key)?.closest('label')).filter(Boolean);if(!labels.length)continue;const disclosure=create('details','product-assessment-group',`<summary>${label}</summary><div class="assessment-fields"></div>`);disclosure.open=open;for(const node of labels)disclosure.lastElementChild.append(node);fields.before(disclosure);}
        fields.remove();
        title('assessment-save-draft','Save draft in this session');
        title('assessment-finalise','Finalise assessment');
      }
      if(byId('assessment-form-validation')?.textContent.trim())byId('assessment-form')?.querySelectorAll('.product-assessment-group').forEach(node=>{node.open=true;});
      editorObserver?.observe(byId('assessment-editor'),{childList:true,subtree:true});
    }

    function renderInspection(p){
      const values=['A','B'].map(slot=>{
        const cell=cells.get(p?.selected_cells[slot]);
        if(!cell)return `<section class="product-inspection-cell"><h3>Location ${slot}</h3><p>Select a cell to inspect available evidence.</p></section>`;
        const number=(value,unit)=>typeof value==='number'&&Number.isFinite(value)?value.toLocaleString('en-GB',{maximumFractionDigits:2})+' '+unit:'Unknown';
        return `<section class="product-inspection-cell"><h3>${slot} · ${esc(cell.cell_id)}</h3><p>${esc(cell.state)}</p><dl><div><dt>Substation proximity</dt><dd>${number(cell.power_km,'km')}</dd></div><div><dt>Major-road proximity</dt><dd>${number(cell.road_km,'km')}</dd></div><div><dt>Population estimate (2020)</dt><dd>${number(cell.population_2020,'people')}</dd></div></dl><p class="product-context-note">Straight-line distances are proxies. Source-specific flood support is available in Compare.</p></section>`;
      }).join('');
      const holder=byId('product-evidence-inspection');if(holder.innerHTML!==values)holder.innerHTML=values;
    }

    function sync(){
      const p=P.getActiveProject(), has=!!p;
      byId('product-no-project').hidden=has;
      byId('product-welcome').hidden=has;
      byId('product-view-overview').querySelector('.product-view-heading').hidden=!has;
      byId('product-content-overview').hidden=!has;
      byId('product-view-overview').querySelector('.product-subnav').hidden=!has;
      byId('product-project-summary').hidden=!has;
      byId('product-location-context').hidden=!has;
      byId('product-export-workspace').disabled=!has;
      const automationTarget = has ? overviewActions : automationEntry;
      if (automateButton.parentElement !== automationTarget) {
        if (has) automationTarget.append(automateButton);
        else automationTarget.prepend(automateButton);
      }
      automateButton.classList.toggle('product-primary', !has);
      const showBrief = !!briefFrame.srcdoc && automation.isActive() && !byId('management-report-export-html').disabled;
      automationResult.hidden = technicalReports.hidden = !showBrief;
      reportsHeading.classList.toggle('product-decision-brief-heading', showBrief);
      if (showBrief && reportPanel.parentElement !== technicalReports) {
        technicalReports.append(reportPanel, requirementsReport);
      } else if (!showBrief && reportPanel.parentElement === technicalReports) {
        technicalReports.after(reportPanel, requirementsReport);
      }
      byId('product-automation-stale').hidden = !reportPanel.querySelector('.management-report-stage-warning');
      byId('product-demo-badge').hidden=!p?.fictional;
      for(const slot of ['A','B'])title('product-location-'+slot.toLowerCase(),slot+' · '+(p?.selected_cells[slot]||'Not selected'));
      workspace.requestSave();
      floodComparison.sync(p?.selected_cells);
      frameworkUI.refresh();
      eatif.refresh();
      for(const view of ['explore','compare','investigate','reports']){
        byId('product-content-'+view).hidden=!has;
        byId('product-view-'+view).querySelector('.product-project-required').hidden=has;
        const nav=byId('product-view-'+view).querySelector('.product-subnav');if(nav)nav.hidden=!has;
      }
      // Legacy tab visibility is replaced by the five parent views; no state is copied.
      for(const id of ['operator-planner-panel','registry-panel','preserved-comparison'])if(byId(id).hidden)byId(id).hidden=false;
      if(has){
        const values = P.getCalculation().values;
        const fmt = (value,unit='') => value === null || value === undefined || value === ''
          ? 'Unknown' : esc(typeof value === 'number' ? value.toLocaleString('en-MY', { maximumFractionDigits: 2 }) : value) + (unit ? ' ' + unit : '');
        const row = (label,value) => '<dt>' + label + '</dt><dd>' + value + '</dd>';
        const card = (heading,rows) => '<article><h2>' + heading + '</h2><dl class="product-summary-list">' + rows.join('') + '</dl></article>';
        const action = frameworkUI.getAssessment();
        const unresolved = action?.alternatives.flatMap(area => area.requirements)
          .filter(item => item.critical && !['satisfied','not_applicable'].includes(item.state)).length || 0;
        const markup = [
          card('Project requirements', [
            row('Project', fmt(p.identity.name)),
            row('Purpose', fmt(p.identity.category === 'unspecified' ? '' : p.identity.category.replaceAll('_',' '))),
            row('Development', fmt(p.identity.development_type === 'unspecified' ? '' : p.identity.development_type.replaceAll('_',' '))),
            row('Preferred state', fmt(p.identity.preferred_state)),
            row('Planned phases', fmt(p.land.phase_count)),
            row('IT design load', fmt(p.electrical.it_design_load_mw,'MW')),
            row('Requested grid connection', fmt(p.electrical.requested_grid_connection_mw,'MW')),
            row('Peak water supply', fmt(p.water.peak_daily_supply_m3,'m³/day')),
            row('Cooling system', fmt(p.cooling.system_type === 'undecided' ? '' : p.cooling.system_type)),
            row('Minimum carriers', fmt(p.telecom.minimum_carrier_count)),
            row('Required land', fmt(p.land.required_area_ha,'ha')),
            row('Expansion land', fmt(p.land.expansion_area_ha,'ha')),
          ]),
          card('Calculated annual estimates', [
            row('Annual facility electricity', fmt(values.annual_facility_energy_mwh,'MWh/year')),
            row('WUE-derived average water', fmt(values.average_daily_water_m3,'m³/day')),
            row('Annual PUE assumption', fmt(p.electrical.annual_pue)),
            row('Annual WUE assumption', fmt(p.water.annual_wue_l_per_kwh,'L/kWh IT electricity')),
            row('Peak facility demand · project input', fmt(p.electrical.peak_facility_demand_mw,'MW')),
          ]),
          card('Investigation status', [
            row('Area A', fmt(p.selected_cells.A)),
            row('Area B', fmt(p.selected_cells.B)),
            row('Critical evidence items to resolve', action?.alternatives.length ? fmt(unresolved) : 'Choose an area'),
            row('Open enquiries', fmt(D.getTasks().filter(task => !task.archived && !['closed','cancelled'].includes(task.enquiry_status)).length)),
            row('Site evidence', p.selected_cells.A || p.selected_cells.B ? 'Regional observations available in Compare' : 'Select a screening area to inspect regional observations'),
            row('Next workflow step', p.selected_cells.A || p.selected_cells.B ? 'Review action-specific constraints in Compare' : 'Choose screening alternatives in Explore'),
          ]),
        ].join('');
        if(byId('product-project-summary').innerHTML!==markup)byId('product-project-summary').innerHTML=markup;
      }
      const tasks=D.getTasks(), empty=tasks.length===0;
      const query = byId('product-enquiry-search').value.trim().toLocaleLowerCase('en-MY');
      const taskIndex = new Map(tasks.map(task => [task.task_id, task]));
      const taskCards = [...byId('dd-task-list').querySelectorAll('.dd-task-card')];
      let matches = 0;
      for (const card of taskCards) {
        const task = taskIndex.get(card.querySelector('[data-dd-edit]')?.dataset.ddEdit);
        const content = task && [task.title, task.responsible_organisation, task.suggested_role, task.information_needed]
          .join(' ').toLocaleLowerCase('en-MY');
        card.hidden = !!query && !content?.includes(query);
        if (!card.hidden) matches++;
      }
      enquiryMatches.hidden = empty || !query;
      const matchSummary = matches + ' of ' + taskCards.length + ' filtered enquiries match the search.';
      if (enquiryMatches.textContent !== matchSummary) enquiryMatches.textContent = matchSummary;
      byId('product-enquiry-empty').hidden=!empty;
      byId('dd-dashboard').hidden=!tasks.some(task=>!task.archived);
      byId('dd-register').querySelector('.dd-filters').hidden=empty;byId('dd-task-list').hidden=empty;
      const hasFinal=A.getRecords().some(record=>record.lifecycle==='finalised');
      byId('product-report-empty').hidden=hasFinal;
      byId('management-report-panel').classList.toggle('product-report-is-empty',!hasFinal);
      const contextHeading=byId('assessment-context').querySelector('h4');
      if(contextHeading&&contextHeading.textContent!=='Current project context')contextHeading.textContent='Current project context';
      const contextNote=byId('assessment-context').querySelector(':scope > .assessment-meta');
      const contextText='Use Overview for project inputs and calculations, and Compare for numerical evidence. Public sources, modelled findings and operator requirements retain separate meanings.';
      if(contextNote&&contextNote.textContent!==contextText)contextNote.textContent=contextText;
      renderInspection(p);enhanceFields();enhanceAssessment();
      const ids = new Set(P.getProjects().map(project => project.project_id));
      for (const id of workspace.settings.keys()) if (!ids.has(id)) workspace.settings.delete(id);
      for (const id of workspace.graphs.keys()) if (!ids.has(id)) workspace.graphs.delete(id);
      const newProject=p?.project_id||null;
      if(newProject!==lastProject){byId('product-enquiry-search').value='';lastProject=newProject;navigate('overview',null,false);if(has)byId('planner-section-identity').open=true;}
      if (has && currentView === 'explore' && subviews.explore === 'discovery') discovery.sync(p);
      const error=['assessment-status','dd-status','planner-status','management-report-status'].map(byId).find(node=>node?.classList.contains('is-error'));
      const global=byId('product-global-status');global.hidden=!error;if(error&&global.textContent!==error.textContent){global.textContent=error.textContent;global.className='product-error';}
    }
    function schedule(){if(pending)return;pending=true;root.requestAnimationFrame(()=>{pending=false;sync();});}
    function navigate(view,subview=null,focus=true){
      if(!viewInfo[view])return false;
      // The preserved layout has its own ResizeObserver. Hiding a map can make
      // that observer invalidate a zero-sized container, so retain the visible
      // geographical view before changing layout and restore it after layout.
      if(currentView==='explore'&&!byId('product-view-explore').hidden&&byId('map').getBoundingClientRect().width>0){
        rememberedMapView={center:X.map.getCenter(),zoom:X.map.getZoom()};
      }
      const sequence=++navigationSequence, desiredMapView=rememberedMapView;
      currentView=view;
      if(subview&&tabs[view]?.some(([key])=>key===subview))subviews[view]=subview;
      for(const key of Object.keys(viewInfo))byId('product-view-'+key).hidden=key!==view;
      for(const button of shell.querySelectorAll('[data-product-view]')){if(button.dataset.productView===view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}
      for(const [owner,items]of Object.entries(tabs))for(const [key]of items){const active=subviews[owner]===key;byId('product-'+owner+'-'+key).hidden=!active;const button=byId('product-tab-'+owner+'-'+key);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;}
      const discoveryOpen = view === 'explore' && subviews.explore === 'discovery';
      byId('product-location-panel').hidden = subviews.explore !== 'areas';
      mapGrid.classList.toggle('product-facility-map', subviews.explore === 'facilities');
      mapGrid.classList.toggle('product-discovery-map', discoveryOpen);
      discovery.show(discoveryOpen ? P.getActiveProject() : null);
      document.title='S.I.T.E. Malaysia | '+viewInfo[view][1];
      if(view==='explore')root.requestAnimationFrame(()=>{
        if(sequence!==navigationSequence||currentView!=='explore')return;
        X.map.invalidateSize({pan:false,animate:false});
        root.requestAnimationFrame(()=>{
          if(sequence!==navigationSequence||currentView!=='explore')return;
          if(!fittedStudy&&P.getActiveId()){X.fitView('study');fittedStudy=true;}
          else if(desiredMapView)X.map.setView(desiredMapView.center,desiredMapView.zoom,{animate:false,reset:true});
        });
      });
      if(focus){root.scrollTo({top:0,behavior:'instant'});byId('product-title-'+view).focus({preventScroll:true});}
      return true;
    }

    shell.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.dataset.productView)navigate(button.dataset.productView,button.dataset.productDestinationSubview||null);
      else if(button.dataset.productSubview)navigate(button.dataset.productOwner,button.dataset.productSubview,false);
      else if(button.dataset.productProxy)byId(button.dataset.productProxy)?.click();
      else if(button.dataset.productOpen){const node=byId(button.dataset.productOpen);node.open=true;node.scrollIntoView({block:'center',behavior:'instant'});node.querySelector('summary')?.focus();}
      else if(button.id==='product-export-workspace')byId('assessment-export-all').click();
      if(['planner-create','planner-new','planner-load-demos','planner-duplicate'].includes(button.id))schedule();
    });
    shell.addEventListener('keydown',event=>{
      const button=event.target.closest('[data-product-subview]');
      if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      const owner=button.dataset.productOwner,items=tabs[owner],index=items.findIndex(([key])=>key===button.dataset.productSubview);
      const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;
      event.preventDefault();navigate(owner,items[next][0],false);byId('product-tab-'+owner+'-'+items[next][0]).focus();
    });
    document.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button&&(button.id==='facility-show-register'||button.dataset.openFacility!==undefined))navigate('explore','facilities',false);
      if(button?.dataset.fitFacility!==undefined)root.requestAnimationFrame(()=>root.requestAnimationFrame(()=>byId('management-map-region').scrollIntoView({block:'start',behavior:'instant'})));
      if(button?.id==='management-report-view-source'&&!byId('management-report-status').classList.contains('is-error'))navigate('investigate','assessments');
      if((button?.id==='fit-A'||button?.id==='fit-B')&&!fittingSelection){
        navigate('explore','areas',false);
        // The original control may have fitted a hidden map. Invoke that same
        // display-only handler once its container has settled at visible size.
        root.requestAnimationFrame(()=>root.requestAnimationFrame(()=>root.requestAnimationFrame(()=>{
          if(currentView!=='explore')return;
          fittingSelection=true;try{button.click();}finally{fittingSelection=false;}
        })));
      }
      if(button?.dataset.ddRowAdd!==undefined)navigate('investigate','enquiries');
      const link=event.target.closest('a[href="#verification"]');if(link){event.preventDefault();navigate('compare','cells');byId('verification').open=true;byId('verification').scrollIntoView({block:'start'});}
    });
    byId('facility-map-state')?.addEventListener('change',()=>navigate('explore','facilities',false));
    X.map.on('popupopen',event=>{if(String(event.popup.getContent()||'').includes('class="facility-popup"'))navigate('explore','facilities',false);});
    // Respond to original lexical handlers and API-driven changes without forcing
    // a domain render, which would discard unsaved task/assessment form edits.
    for(const type of ['input','change','click','submit'])document.addEventListener(type,schedule);
    for(const id of ['planner-scenario','dd-task-list','assessment-record-list','planner-status','assessment-status','dd-status','management-report-status'])new MutationObserver(schedule).observe(byId(id),{childList:true,subtree:true});
    for(const id of ['operator-planner-panel','registry-panel','preserved-comparison'])new MutationObserver(schedule).observe(byId(id),{attributes:true,attributeFilter:['hidden']});
    formObserver=new MutationObserver(()=>{enhanceFields();});formObserver.observe(byId('planner-form'),{childList:true,subtree:true});
    editorObserver=new MutationObserver(()=>{enhanceAssessment();});editorObserver.observe(byId('assessment-editor'),{childList:true,subtree:true});
    sync();navigate('overview',null,false);
    document.body.classList.remove('product-loading');byId('product-loading-status')?.remove();
    root.ProductExperienceApp=Object.freeze({version:identity.software,ready:true,getRceaGraph:eatif.getGraph,navigate,getView:()=>currentView,getSubview:view=>subviews[view]||null,refresh:sync});
    root.dispatchEvent(new Event('site:product-ready'));
  } catch(error) {
    root.ProductBootError=error.message;
    document.body.classList.remove('product-loading');
    const box=byId('product-loading-status')||document.body.appendChild(document.createElement('p'));
    box.id='product-boot-error';box.setAttribute('role','alert');box.textContent='The workspace could not open. '+error.message;
  }
})(window);
