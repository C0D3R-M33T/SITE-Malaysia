# Workspace migration and recovery

Existing operator project, assessment workspace and Engineering settings formats remain accepted through their legacy validation path. A file containing RCEA uses the `site.eatif.workspace.v1` envelope with the original full assessment workspace, earlier framework settings and a validated RCEA graph per member project. Other projects can coexist with or without RCEA records.

Import preview appears after size, schema, relationship and scope checks. Import adds independent project instances. The legacy import continues to map enquiry and assessment IDs to their new owner. Each RCEA graph receives the new local owner, retains its originating project ID and preserves internal exact revision references and prospective assessment results. Direct RCEA project import is limited to an active project without saved RCEA records and requires matching fictional classification.

Browser backup is opt-in. It stores a single workspace revision using IndexedDB, scoped to the local origin and device profile. Conflicting saved revisions are rejected atomically. Reload exposes explicit restore, document download and deletion. Browser recovery preserves old contracts and the new RCEA extension. Keep a file-based copy for portability or interrupted sessions.

A prior finding is retained as a prior finding. The migration only creates new claims when the analyst enters an explicit proposition or imports an explicit validated RCEA case. Earlier summaries remain identifiable as incomplete for EATIF history. There is no central recovery, authentication or organisational availability guarantee.
