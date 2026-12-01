# Component diagram

```mermaid
flowchart LR
    Browser[Local browser workspace] --> Planner[Project requirements and calculator]
    Browser --> Map[Leaflet map and A/B selectors]
    Map --> Frozen[Preserved regional evidence]
    Map --> Lines[Mapped line context]
    Browser --> Policy[Action evidence policy]
    Planner --> Policy
    Frozen --> Policy
    Browser --> Register[Enquiry register]
    Register --> Policy
    Browser --> Assessments[Assessment lifecycle]
    Assessments --> Memo[Historical memorandum]
    Policy --> Brief[Current brief]
    Browser --> Backup[Optional IndexedDB backup]
    Backup --> Files[Portable workspaces]
```
