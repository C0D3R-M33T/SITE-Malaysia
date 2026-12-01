/* Integrate optional durable backup with the frozen workspace contract. */
(function (root) {
  'use strict';

  function mount({ panel, stateLabel, planner, assessment, allowedCells, schedule }) {
    const recovery = root.SiteWorkspaceRecovery;
    const framework = root.SiteEvidenceFramework;
    const settings = new Map();
    const graphs = new Map();
    const domain = root.SiteEatifDomain;
    const byId = id => panel.querySelector('#' + id);
    let store, backup, enabled = false, timer, busy = false, changedDuringSave = false, preview;
    panel.innerHTML = `<h2>Workspace backup and recovery</h2>
      <p>Browser backup is optional. Anyone with access to this browser profile may be able to read it. Keep a workspace file for portable recovery.</p>
      <div class="product-overview-actions">
        <button type="button" id="workspace-backup-enable" disabled>Enable browser backup</button>
        <button type="button" id="workspace-backup-save" hidden>Save backup now</button>
        <button type="button" id="workspace-backup-restore" hidden>Restore browser backup</button>
        <button type="button" id="workspace-backup-remove" hidden>Delete browser backup</button>
        <button type="button" id="workspace-backup-download" hidden>Download browser backup</button>
      </div>
      <p id="workspace-backup-status" role="status">Checking for a browser backup…</p>
      <section id="workspace-import-preview" hidden aria-labelledby="workspace-import-title">
        <h3 id="workspace-import-title">Import preview</h3><p id="workspace-import-details"></p>
        <button type="button" id="workspace-import-confirm">Add projects from file</button>
        <button type="button" id="workspace-import-cancel">Cancel import</button>
      </section>`;

    function status(message) {
      const node = byId('workspace-backup-status');
      if (node.textContent !== message) node.textContent = message;
    }

    function refreshControls() {
      byId('workspace-backup-enable').disabled = !store || busy;
      byId('workspace-backup-enable').hidden = !!backup || enabled;
      byId('workspace-backup-save').hidden = !enabled;
      byId('workspace-backup-save').disabled = busy;
      byId('workspace-backup-restore').hidden = enabled || !backup;
      byId('workspace-backup-restore').disabled = busy;
      byId('workspace-backup-remove').hidden = !enabled && !backup;
      byId('workspace-backup-remove').disabled = busy;
      byId('workspace-backup-download').hidden = !backup?.text;
    }

    function workspaceText(all = true) {
      const text = assessment.exportWorkspace(all);
      const selected = Object.fromEntries(planner.getProjects()
        .filter(project => (all || project.project_id === planner.getActiveId()) && settings.has(project.project_id))
        .map(project => [project.project_id, settings.get(project.project_id)]));
      const rcea = Object.fromEntries(planner.getProjects()
        .filter(project => (all || project.project_id === planner.getActiveId()) && graphs.has(project.project_id))
        .map(project => [project.project_id, graphs.get(project.project_id)]));
      return recovery.encode(text, selected, framework.validateSettings, rcea, domain.validate);
    }

    function download(text, name) {
      const url = root.URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
      const link = root.document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      root.setTimeout(() => root.URL.revokeObjectURL(url), 1000);
    }

    function parse(text) {
      return recovery.decode(text, value => root.AnalystAssessmentCore.parseWorkspace(value, allowedCells), framework.validateSettings, domain.validate);
    }

    function importPrepared(prepared) {
      const oldIds = new Set(planner.getProjects().map(project => project.project_id));
      const result = assessment.importWorkspace(prepared.workspaceText);
      const added = result.projects.filter(entry => !oldIds.has(entry.project.project_id));
      for (const [index, entry] of prepared.workspace.projects.entries()) {
        const restored = prepared.settings.get(entry.project.project_id);
        if (!added[index]) continue;
        const destination = added[index];
        const graph = prepared.graphs.get(entry.project.project_id);
        if (graph) graphs.set(destination.project.project_id, domain.remapProject(graph, destination.project.project_id));
        if (!restored) continue;
        const taskIds = new Map(entry.register.tasks.map((task, taskIndex) =>
          [task.task_id, destination.register.tasks[taskIndex].task_id]));
        const findings = restored.findings.map(finding => taskIds.has(finding.linkedEnquiryId)
          ? { ...finding, linkedEnquiryId: taskIds.get(finding.linkedEnquiryId) }
          : finding);
        settings.set(destination.project.project_id, { ...restored, findings });
      }
      schedule();
      return added.length;
    }

    function removePreview() {
      preview = null;
      byId('workspace-import-preview').hidden = true;
    }

    function prepareFile(text) {
      removePreview();
      const prepared = parse(text);
      const entries = prepared.workspace.projects;
      preview = prepared;
      byId('workspace-import-details').textContent = entries.length + ' project(s), ' +
        entries.reduce((total, entry) => total + entry.register.tasks.length, 0) + ' enquiries and ' +
        entries.reduce((total, entry) => total + entry.assessments.length, 0) + ' assessments. ' +
        'Projects will be added as independent scenarios.' +
        (prepared.graphs.size ? ' The file includes ' + prepared.graphs.size + ' project(s) with versioned RCEA records.' : ' Earlier findings retain their existing meaning.');
      byId('workspace-import-confirm').disabled = !entries.length;
      byId('workspace-import-preview').hidden = false;
      byId('workspace-import-preview').scrollIntoView({ block: 'center' });
      byId('workspace-import-cancel').focus();
    }

    async function save() {
      if (!enabled || !store) return;
      if (busy) {
        changedDuringSave = true;
        return;
      }
      busy = true;
      refreshControls();
      try {
        const text = workspaceText();
        if (backup?.text !== text) backup = await store.write(backup?.revision ?? null, text);
        status('Saved in this browser at ' + new Date(backup.saved_at).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur' }) + ' Malaysia time.');
        stateLabel.textContent = 'Browser backup saved';
      } catch (error) {
        status('Backup pending. ' + error.message);
        stateLabel.textContent = 'Browser backup pending';
      } finally {
        busy = false;
        refreshControls();
        if (changedDuringSave) {
          changedDuringSave = false;
          requestSave();
        }
      }
    }

    function requestSave() {
      if (!enabled) return;
      root.clearTimeout(timer);
      timer = root.setTimeout(save, 650);
    }

    function restore() {
      if (planner.getProjects().length) {
        status('Restore in a fresh tab. To add these projects to your current session, download the backup and import the file.');
        return;
      }
      try {
        const count = importPrepared(parse(backup.text));
        enabled = true;
        status('Restored ' + count + ' project(s). Browser backup is active.');
        stateLabel.textContent = 'Browser backup restored';
        refreshControls();
        requestSave();
      } catch (error) {
        status('Backup could not be restored. ' + error.message);
      }
    }

    function exportFile(all = true) {
      const projects = planner.getProjects().filter(project => all || project.project_id === planner.getActiveId());
      if (!projects.some(project => settings.has(project.project_id) || graphs.has(project.project_id))) return false;
      try {
        download(workspaceText(all), all ? 'site-evidence-aware-workspaces.json' : 'site-evidence-aware-active-workspace.json');
        status('Evidence-aware workspace file prepared. Check sensitive contents before sharing it.');
      } catch (error) {
        status('Workspace export unavailable. ' + error.message);
      }
      return true;
    }

    byId('workspace-backup-enable').addEventListener('click', () => {
      enabled = true;
      refreshControls();
      save();
    });
    byId('workspace-backup-save').addEventListener('click', save);
    byId('workspace-backup-restore').addEventListener('click', restore);
    byId('workspace-backup-download').addEventListener('click', () => download(backup.text, 'site-browser-backup.json'));
    byId('workspace-backup-remove').addEventListener('click', async () => {
      if (!root.confirm('Delete the browser backup? Export a workspace file first if you need a portable copy.')) return;
      busy = true;
      refreshControls();
      try {
        if (backup) await store.write(backup.revision, null);
        backup = null;
        enabled = false;
        root.clearTimeout(timer);
        status('Browser backup disabled. Export a file to retain this session.');
        stateLabel.textContent = 'Browser backup off';
      } catch (error) {
        status(error.message);
      } finally {
        busy = false;
        refreshControls();
      }
    });
    byId('workspace-import-confirm').addEventListener('click', () => {
      try {
        const count = importPrepared(preview);
        removePreview();
        status('Imported ' + count + ' independent project(s).');
      } catch (error) {
        status('Import rejected. ' + error.message);
      }
    });
    byId('workspace-import-cancel').addEventListener('click', () => {
      removePreview();
      status('Import cancelled.');
    });
    Promise.resolve().then(() => recovery.openStore(root.indexedDB)).then(async opened => {
      store = opened;
      backup = await store.read();
      status(backup ? 'A saved workspace is available. Restore or download it before starting a different investigation.' : 'Browser backup is off.');
      stateLabel.textContent = backup ? 'Browser backup available' : 'Browser backup off';
      refreshControls();
    }).catch(error => {
      status('Browser backup unavailable. ' + error.message);
      stateLabel.textContent = 'Browser backup unavailable';
    });

    return { settings, graphs, requestSave, prepareFile, removePreview, exportFile, status };
  }

  root.SiteWorkspaceControls = Object.freeze({ mount });
})(window);
