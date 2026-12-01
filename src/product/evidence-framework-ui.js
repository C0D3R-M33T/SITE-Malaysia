/* Workspace presentation for the action-specific evidence framework. */
(function (root) {
  'use strict';

  const F = root.SiteEvidenceFramework;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
  const option = (value, label, selected) =>
    '<option value="' + escape(value) + '"' + (value === selected ? ' selected' : '') + '>' + escape(label) + '</option>';
  const stageOptions = selected => Object.values(F.stages).map(stage => option(stage.id, stage.label, selected)).join('');
  const readable = value => value === null || value === undefined || value === '' ? 'Unspecified' :
    typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
  const byPriority = (a, b) => Number(b.state === 'not_satisfied') - Number(a.state === 'not_satisfied') ||
    Number(b.priority === 'Critical verification') - Number(a.priority === 'Critical verification') ||
    Number(b.priority === 'Supporting verification') - Number(a.priority === 'Supporting verification');
  const findingStatus = finding => finding.superseded ? 'Superseded' : finding.historical ? 'Historical' :
    finding.stale ? 'Reassessment required' : finding.qualifies ? 'Qualifying record' : 'Contextual record';

  function renderFinding(finding) {
    const fields = [
      ['Source', finding.source], ['Source date', finding.sourceDate], ['Observation period', finding.observationPeriod],
      ['Retrieved on', finding.retrievedOn], ['Spatial scope', finding.spatialScope], ['Units', finding.units],
      ['Processing or collection method', finding.method], ['Limitations', finding.limitations],
      ['Reviewer', finding.reviewer], ['Review state', finding.reviewState.replaceAll('_', ' ')],
      ['Verification status', finding.verificationStatus], ['Integrity check', finding.integrity],
      ['Source credibility', finding.credibility], ['Information completeness', finding.completeness],
      ['Contextual relevance', finding.relevance], ['Linked enquiry', finding.linkedEnquiryId],
    ];
    return '<details class="product-framework-source"><summary>' + escape(findingStatus(finding)) + ' · ' +
      escape(F.evidenceClasses[finding.classification]) + ' · ' + escape(finding.recordedAt) +
      '</summary><p><strong>Recorded finding</strong> ' + escape(F.states[finding.outcome]) + '</p><p>' +
      escape(finding.basis) + '</p>' + (finding.staleReasons.length ? '<ul>' + finding.staleReasons.map(reason => '<li>' + escape(reason) + '</li>').join('') + '</ul>' : '') + '<dl>' + fields.map(([label, value]) =>
        '<dt>' + escape(label) + '</dt><dd>' + escape(readable(value)) + '</dd>').join('') + '</dl></details>';
  }

  function renderRequirement(row, scope) {
    const observations = row.publicEvidence.length ? row.publicEvidence.map(item => '<li><strong>' + escape(item.label) +
      ' · ' + escape(F.evidenceClasses[item.classification]) + '</strong><p>' + escape(item.finding) + '</p>' +
      (item.observations.length ? '<ul>' + item.observations.map(value => '<li>' + escape(value) + '</li>').join('') + '</ul>' : '') +
      '</li>').join('') : '<li>No qualifying public source is linked to this requirement.</li>';
    const badge = row.state === 'not_satisfied' ? ' site-badge--error' :
      row.priority === 'Critical verification' ? ' site-badge--review' : '';
    const inputs = row.projectInputs.length ? '<h4>Project inputs</h4><dl>' + row.projectInputs.map(input =>
      '<dt>' + escape(input.label) + '</dt><dd>' + escape(readable(input.value)) +
      (input.value !== null && input.unit ? ' ' + escape(input.unit) : '') + '</dd>').join('') + '</dl>' : '';
    return '<details class="product-framework-requirement"><summary><strong>' + escape(row.label) +
      '</strong> <span class="site-badge' + badge + '">' + escape(row.stateLabel) + '</span></summary>' +
      inputs + '<dl><dt>Evidence sufficiency</dt><dd>' + escape(row.evidenceSufficiency) + '</dd><dt>Verification priority</dt><dd>' +
      escape(row.priority) + '</dd><dt>Responsible stakeholders</dt><dd>' + escape(row.stakeholder) +
      '</dd><dt>Verification needed</dt><dd>' + escape(row.verification) + '</dd></dl>' +
      '<h4>Mapped and published context</h4><ul>' + observations + '</ul>' +
      (row.findings.length ? '<h4>Recorded evidence and review history</h4>' + row.findings.map(renderFinding).join('') : '') +
      (row.enquiryIds.length ? '<p>' + row.enquiryIds.length + ' matching enquiries in the register.</p>' : '') +
      (row.suggestion ? '<button type="button" data-framework-enquiry="' + escape(row.id) + '" data-framework-scope="' +
        escape(scope) + '">Add verification enquiry</button>' : '') + '</details>';
  }

  function renderTarget(alternative) {
    const {scope, cellId, target, statusLabel} = alternative;
    return '<section class="product-framework-alternative"><h3>Area ' + escape(scope) + ' · ' + escape(cellId) +
      '</h3><p><strong>' + escape(statusLabel) + '</strong></p><form data-framework-target="' + escape(scope) + '" class="product-framework-target">' +
      '<label for="framework-target-' + escape(scope) + '">Parcel or site reference</label><input id="framework-target-' +
      escape(scope) + '" name="reference" maxlength="240" value="' + escape(target) +
      '" placeholder="Parcel ID or documented site identifier" required><button type="submit">Save reference</button></form>' +
      (alternative.requirements.length ? [...alternative.requirements].sort(byPriority).map(row => renderRequirement(row, scope)).join('') :
        '<p>This stage uses regional context. Choose an investigation stage to review specific evidence requirements.</p>') +
      (target ? renderFindingForm(alternative) : '') + '</section>';
  }

  function input(name, label, attributes = '') {
    return '<label>' + escape(label) + '<input name="' + name + '" ' + attributes + '></label>';
  }

  function listField(name, label, entries) {
    return '<label>' + escape(label) + '<select name="' + name + '">' +
      entries.map(([key, text]) => option(key, text)).join('') + '</select></label>';
  }

  function renderFindingForm(alternative) {
    const fields = [
      ['observationPeriod', 'Observation period'], ['units', 'Measurement units', 100], ['method', 'Collection or processing method', 1000],
      ['limitations', 'Known limitations', 2000], ['integrity', 'Integrity or record checks'],
      ['credibility', 'Basis for source credibility'], ['completeness', 'Assessment of completeness'],
      ['relevance', 'How it applies to this parcel and requirement'],
    ];
    return '<details class="product-framework-entry"><summary>Record evidence or a constraint finding</summary><form class="product-framework-fields" data-framework-find="' +
      escape(alternative.scope) + '">' + listField('requirementId', 'Requirement', Object.values(F.requirements)
        .map(requirement => [requirement.id, requirement.label])) +
      listField('outcome', 'Recorded constraint state', [['unknown', F.states.unknown],
        ...Object.entries(F.states).filter(([state]) => state !== 'unknown')]) +
      listField('classification', 'Evidence classification', Object.entries(F.evidenceClasses)) +
      listField('reviewState', 'Evidence review state', [['unreviewed', 'Unreviewed'], ['under_review', 'Under review'], ['reviewed', 'Reviewed']]) +
      listField('verificationStatus', 'Verification status', [['unverified', 'Unverified'], ['verified', 'Verified as recorded by reviewer']]) +
      input('reviewer', 'Reviewer identity and role', 'maxlength="200"') +
      input('source', 'Source organisation and reference', 'maxlength="500"') +
      input('sourceDate', 'Source date', 'type="date"') +
      input('retrievedOn', 'Retrieval date', 'type="date"') +
      input('spatialScope', 'Spatial scope of the evidence', 'required maxlength="500"') +
      '<label class="product-framework-wide">Finding and basis<textarea name="basis" required maxlength="2000" rows="3"></textarea></label>' +
      '<details class="product-framework-extra product-framework-wide"><summary>Evidence quality and source details</summary><div class="product-framework-fields">' +
      fields.map(([name, label, max = 500]) => input(name, label, 'maxlength="' + max + '"')).join('') +
      '</div></details><label>Replace a current finding<select name="supersedes"></select></label>' +
      '<label>Related enquiry<select name="linkedEnquiryId"></select></label>' +
      '<p class="product-framework-wide">To qualify a conclusion, record the external source and date, reviewer, credibility, completeness and relevance.</p>' +
      '<div class="product-framework-wide"><button type="submit">Record finding</button></div></form></details>';
  }

  function renderComparison(assessment, settings) {
    const required = !assessment.alternatives.length && assessment.requiredEvidence.length ?
      '<p>Select an area to link requirements to mapped evidence. You can use these requirements to prepare initial enquiries.</p><ul>' +
      assessment.requiredEvidence.map(item => '<li><strong>' + escape(item.label) + '</strong> · ' + escape(item.stakeholder) +
        '</li>').join('') + '</ul>' : '';
    const historical = assessment.savedJudgement;
    const saved = historical ? '<details class="product-framework-extra"><summary>Saved analyst reasoning · revision ' +
      escape(historical.revision) + '</summary><p>Historical disposition for ' + escape(historical.scope) + ' · ' +
      escape(readable(historical.disposition).replaceAll('_', ' ')) + '</p><p>' +
      escape(historical.rationale) + '</p></details>' : '';
    return '<div class="product-framework-actions"><label for="framework-stage">Contemplated action</label>' +
      '<select id="framework-stage" data-framework-stage>' + stageOptions(assessment.stage) + '</select>' +
      '<button type="button" data-product-view="investigate">Open investigation workspace</button></div>' +
      '<p class="product-framework-status' +
      (assessment.status === 'critical_constraint_not_met' ? ' product-framework-critical' : '') +
      '"><strong>' + escape(assessment.statusLabel) + '</strong></p>' +
      '<p>' + escape(assessment.guidance) + '</p><p>' + escape(assessment.humanReview) + '</p>' + saved + required +
      '<details class="product-framework-extra"><summary>Include additional requirements for this project</summary><div class="product-framework-choices">' +
      Object.values(F.requirements).map(item => '<label><input type="checkbox" data-framework-include="' + escape(item.id) + '"' +
        (settings.additionalRequirements.includes(item.id) ? ' checked' : '') + '>' + escape(item.label) + '</label>').join('') +
      '</div></details>' + assessment.alternatives.map(renderTarget).join('') +
      '<details class="product-framework-extra"><summary>How evidence is qualified</summary><ul>' +
      assessment.limitations.map(limit => '<li>' + escape(limit) + '</li>').join('') + '</ul></details>';
  }

  function renderHistory(delta) {
    if (!delta) return '<p>Select a finalised analyst assessment to compare its saved project context with the current workspace.</p>';
    return '<p><strong>' + (delta.requiresReassessment ? 'Reassessment required' : 'No field-level change found') +
      '</strong> · Revision ' + escape(delta.revision) + ' · ' + escape(delta.asAssessed.recordedAt) +
      '</p><details class="product-framework-extra"><summary>Saved analyst judgement</summary><p>' +
      escape(readable(delta.asAssessed.disposition).replaceAll('_', ' ')) + '</p><p>' +
      escape(delta.asAssessed.rationale) + '</p></details>' +
      (delta.changes.length ? '<div class="product-framework-overflow" role="region" aria-label="Changed fields" tabindex="0"><table>' +
        '<thead><tr><th scope="col">Field</th><th scope="col">As assessed</th><th scope="col">Current</th>' +
        '<th scope="col">Affected requirements and enquiries</th></tr></thead><tbody>' + delta.changes.map(change =>
          '<tr><th scope="row">' + escape(change.field.split('.').map(part => part.replaceAll('_', ' ')).join(' · ')) +
          '</th><td>' + escape(readable(change.previous)) + '</td><td>' + escape(readable(change.current)) +
          '</td><td>' + change.affectedRequirements.map(id => escape(F.requirements[id]?.label ?? id)).join(', ') +
          (change.affectedEnquiryIds.length ? '<br>Enquiries ' + change.affectedEnquiryIds.map(escape).join(', ') : '') +
          '</td></tr>').join('') + '</tbody></table></div>' : '') +
      (delta.currentFindings.length ? '<h3>Current findings needing reassessment</h3><ul>' + delta.currentFindings.map(finding =>
        '<li>Area ' + escape(finding.scope) + ' · ' + escape(F.requirements[finding.requirement].label) + ' · ' +
        escape(finding.id) + '</li>').join('') + '</ul>' : '');
  }

  function makeCard(mountPoint, title, id) {
    if (!mountPoint) return null;
    const card = root.document.createElement('section');
    card.id = id;
    card.className = 'product-card product-framework';
    card.setAttribute('aria-labelledby', id + '-title');
    card.innerHTML = '<h2 id="' + id + '-title">' + title + '</h2><p data-framework-message role="status" hidden></p><div data-framework-body></div>';
    mountPoint.prepend(card);
    return card;
  }

  function localDate() {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(value => String(value).padStart(2, '0')).join('-');
  }

  function mount({readContext, writeSettings, comparisonMount, assessmentMount, onSuggest}) {
    const comparison = makeCard(comparisonMount, 'Decision readiness', 'product-framework-comparison');
    const history = makeCard(assessmentMount, 'Reassessment and changes', 'product-framework-history');
    let comparisonKey;
    let historyKey;
    let current;
    let assessment;

    function message(text) {
      const status = comparison.querySelector('[data-framework-message]');
      status.hidden = !text;
      status.textContent = text || '';
    }

    function setFindingOptions(form) {
      const scope = form.dataset.frameworkFind;
      const requirementId = form.elements.requirementId.value;
      const alternative = assessment.alternatives.find(item => item.scope === scope);
      const settings = current.settings;
      const replaced = new Set(settings.findings.map(item => item.supersedes));
      const supersedes = settings.findings.filter(item => item.scope === scope && item.cellId === alternative.cellId &&
        item.target === alternative.target && item.requirementId === requirementId && !replaced.has(item.id));
      const enquiries = (current.register?.tasks || []).filter(task => task.scope === scope &&
        task.linked_cell_id === alternative.cellId &&
        (task.domain === requirementId || task.requirement_key === 'framework.v1/' + requirementId));
      form.elements.supersedes.innerHTML = option('', 'Keep previous findings') + supersedes.map(item =>
        option(item.id, item.recordedAt + ' · ' + item.basis.slice(0, 90))).join('');
      form.elements.linkedEnquiryId.innerHTML = option('', 'No enquiry linked') +
        enquiries.map(task => option(task.task_id, task.title)).join('');
    }

    function refresh() {
      const context = readContext();
      current = {...context, settings: F.validateSettings(context.settings ?? F.blankSettings())};
      assessment = F.assess(current);
      if (comparison) {
        const key = JSON.stringify([current.project?.project_id ?? null, assessment, current.settings]);
        if (key !== comparisonKey) {
          comparisonKey = key;
          message('');
          const body = comparison.querySelector('[data-framework-body]');
          body.innerHTML = current.project ? renderComparison(assessment, current.settings) :
            '<p>Create or import a project to assess the evidence required for a contemplated action.</p>';
          body.querySelectorAll('[data-framework-find]').forEach(setFindingOptions);
        }
      }
      if (history) {
        const delta = F.compareAssessment(current);
        const key = JSON.stringify(delta);
        if (key !== historyKey) {
          historyKey = key;
          history.querySelector('[data-framework-body]').innerHTML = renderHistory(delta);
        }
      }
    }

    if (comparison) {
      comparison.addEventListener('change', event => {
        const element = event.target;
        try {
          if (element.matches('[data-framework-stage]')) {
            writeSettings(F.validateSettings({...current.settings, stage: element.value}));
            refresh();
            comparison.querySelector('[data-framework-stage]').focus();
          } else if (element.dataset.frameworkInclude) {
            const selected = new Set(current.settings.additionalRequirements);
            if (element.checked) selected.add(element.dataset.frameworkInclude);
            else selected.delete(element.dataset.frameworkInclude);
            const id = element.dataset.frameworkInclude;
            writeSettings(F.validateSettings({...current.settings, additionalRequirements: [...selected]}));
            refresh();
            const replacement = comparison.querySelector('[data-framework-include="' + id + '"]');
            replacement.closest('details').open = true;
            replacement.focus();
          } else if (element.name === 'requirementId') setFindingOptions(element.form);
        } catch (error) { message(error.message); }
      });
      comparison.addEventListener('submit', event => {
        const form = event.target;
        event.preventDefault();
        try {
          if (form.dataset.frameworkTarget) {
            const scope = form.dataset.frameworkTarget;
            const targets = {...current.settings.targets,
              [scope]: {cellId: current.project.selected_cells[scope], reference: form.elements.reference.value}};
            writeSettings(F.validateSettings({...current.settings, targets}));
            refresh();
            comparison.querySelector('#framework-target-' + scope).focus();
            message('Parcel reference recorded. Findings remain linked to their recorded parcel.');
          } else if (form.dataset.frameworkFind) {
            const detail = Object.fromEntries(new FormData(form));
            const scope = form.dataset.frameworkFind;
            const id = root.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
            writeSettings(F.recordFinding(current, {...detail, scope, id, recordedAt: localDate()}));
            refresh();
            const entry = comparison.querySelector('[data-framework-find="' + scope + '"]').closest('details');
            entry.querySelector('summary').focus();
            message('Finding recorded. Review its evidence qualification in the requirement history.');
          }
        } catch (error) { message(error.message); }
      });
      comparison.addEventListener('click', event => {
        const button = event.target.closest('[data-framework-enquiry]');
        if (!button) return;
        try {
          const alternative = assessment.alternatives.find(item => item.scope === button.dataset.frameworkScope);
          const suggestion = alternative?.requirements.find(item => item.id === button.dataset.frameworkEnquiry)?.suggestion;
          if (!suggestion) return;
          if (onSuggest) onSuggest(suggestion);
          else root.DueDiligenceApp.createManual({scope: suggestion.scope, domain: suggestion.domain,
            requirement_key: suggestion.requirementKey, title: suggestion.title, information_needed: suggestion.informationNeeded});
          refresh();
          comparison.querySelector('[data-product-view="investigate"]').focus();
          message('Verification enquiry added to the project register.');
        } catch (error) { message(error.message); }
      });
    }
    refresh();
    return Object.freeze({refresh, getAssessment: () => assessment});
  }

  root.SiteEvidenceFrameworkUI = Object.freeze({mount});
})(window);
