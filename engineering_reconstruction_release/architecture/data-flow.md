# Evidence and workspace flows

```mermaid
flowchart TB
    Archive[Research archive and study freeze] --> Oracle[Independent numerical reconstruction]
    Archive --> Geodata[Versioned GIS inputs]
    Geodata --> Frozen[Preserved grid and source observations]
    Geodata --> Context[Separate transmission context]
    Frozen --> Build[Static application build]
    Context --> Build
    Build --> Browser[Local workspace]
    Files[Workspace file] --> Preview[Bounded validation and preview]
    Preview --> Import[Import as independent scenarios]
    Import --> Browser
    Browser --> Export[Workspace and brief exports]
    Browser --> Save[Opt-in backup with revision checks]
    Save --> Preview
```
