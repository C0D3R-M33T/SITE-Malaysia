/* Local backup and checked transport for the existing assessment workspace. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SiteWorkspaceRecovery = api;
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';

  const SCHEMA = 'site.engineering.workspace.v1';
  const EATIF_SCHEMA = 'site.eatif.workspace.v1';
  const BYTE_LIMIT = 42 * 1024 * 1024;
  const byteLength = input => new TextEncoder().encode(input).byteLength;

  function encode(workspaceText, settings, validateSettings, graphs = {}, validateGraph) {
    const entries = Object.entries(settings);
    const rcea = Object.entries(graphs);
    if (!entries.length && !rcea.length) return workspaceText;
    const envelope = {
      schema_version: rcea.length ? EATIF_SCHEMA : SCHEMA,
      assessment_workspace_json: workspaceText,
      framework_settings: entries.map(([project_id, state]) => ({
        project_id,
        state: validateSettings(state),
      })),
    };
    if (rcea.length) envelope.rcea_projects = rcea.map(([project_id, graph]) => ({
      project_id, graph: validateGraph(graph, project_id),
    }));
    const text = JSON.stringify(envelope, null, 2) + '\n';
    if (byteLength(text) > BYTE_LIMIT) throw new Error('The complete workspace exceeds the supported file size.');
    return text;
  }

  function decode(text, parseWorkspace, validateSettings, validateGraph) {
    if (typeof text !== 'string' || byteLength(text) > BYTE_LIMIT) {
      throw new Error('The workspace exceeds the supported file size.');
    }
    let header;
    try {
      header = JSON.parse(text);
    } catch {
      throw new Error('The workspace is malformed JSON.');
    }
    const rcea = header?.schema_version === EATIF_SCHEMA;
    if (!rcea && header?.schema_version !== SCHEMA) {
      const workspace = parseWorkspace(text);
      return { workspace, workspaceText: text, settings: new Map(), graphs: new Map() };
    }
    if (Object.keys(header).length !== (rcea ? 4 : 3) || typeof header.assessment_workspace_json !== 'string' ||
        !Array.isArray(header.framework_settings) || header.framework_settings.length > 20) {
      throw new Error('The evidence-aware workspace has an invalid structure.');
    }
    const workspaceText = header.assessment_workspace_json;
    const workspace = parseWorkspace(workspaceText);
    const projects = new Map(workspace.projects.map(entry => [entry.project.project_id,entry.project]));
    const settings = new Map();
    for (const item of header.framework_settings) {
      if (!item || Object.keys(item).length !== 2 || !projects.has(item.project_id) ||
          settings.has(item.project_id) || !Object.hasOwn(item, 'state')) {
        throw new Error('Framework settings must belong to unique imported projects.');
      }
      settings.set(item.project_id, validateSettings(item.state));
    }
    const graphs = new Map();
    if (rcea) {
      if (!Array.isArray(header.rcea_projects) || header.rcea_projects.length < 1 ||
          header.rcea_projects.length > 20 || typeof validateGraph !== 'function') {
        throw new Error('The RCEA workspace has an invalid project list.');
      }
      for (const item of header.rcea_projects) {
        if (!item || Object.keys(item).length !== 2 || !projects.has(item.project_id) ||
            graphs.has(item.project_id) || !Object.hasOwn(item, 'graph')) {
          throw new Error('RCEA records must bind unique projects in this workspace.');
        }
        const graph = validateGraph(item.graph, item.project_id);
        const fictional = projects.get(item.project_id).fictional;
        if (typeof fictional === 'boolean' && graph.project.fictional !== fictional) {
          throw new Error('RCEA and operator project fictional classifications must match.');
        }
        graphs.set(item.project_id, graph);
      }
    }
    return { workspace, workspaceText, settings, graphs };
  }

  function openStore(indexedDB) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('site-malaysia-local-investigation-v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('backup');
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Close other investigation tabs and try again.'));
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve({
          read() {
            return new Promise((done, fail) => {
              const read = db.transaction('backup').objectStore('backup').get('current');
              read.onsuccess = () => done(read.result || null);
              read.onerror = () => fail(read.error);
            });
          },
          write(expectedRevision, text) {
            return new Promise((done, fail) => {
              const transaction = db.transaction('backup', 'readwrite');
              const store = transaction.objectStore('backup');
              const check = store.get('current');
              let conflict = false;
              const record = text === null ? null : {
                revision: globalThis.crypto.randomUUID(),
                saved_at: new Date().toISOString(),
                text,
              };
              check.onsuccess = () => {
                if ((check.result?.revision ?? null) !== expectedRevision) {
                  conflict = true;
                  transaction.abort();
                } else if (record) {
                  store.put(record, 'current');
                } else {
                  store.delete('current');
                }
              };
              transaction.oncomplete = () => done(record);
              transaction.onabort = () => fail(conflict
                ? new Error('Another tab changed the browser backup. Export this session and reload before replacing it.')
                : transaction.error || new Error('The browser could not write the backup.'));
            });
          },
        });
      };
    });
  }

  return Object.freeze({ BYTE_LIMIT, encode, decode, openStore });
});
