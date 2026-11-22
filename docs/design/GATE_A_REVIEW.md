# Gate A independent design review

The proposed architecture is accepted for functional implementation. This is an engineering/design review, not user sign-off or practitioner evaluation. The working historical release was not replaced.

The review inspected the actual module/state interfaces and the sitemap, view specification, control mapping, user journeys, token system and interactive prototype. Genuine native Google Chrome executed **21 checks, all passed**, with zero application or console errors. The in-app Browser was freshly attempted but failed before navigation with `Cannot redefine property: process`; native Chrome CDP supplied executed evidence.

Nine screenshots were visually inspected: desktop welcome, Overview, Explore, Investigate and Reports; tablet Explore; mobile welcome, Overview and Explore. The inspected layouts have readable spacing, aligned controls, restrained navigation and no page-width overflow at 1440, 820 or 390 CSS pixels. All five primary destinations and both Explore/Investigate subviews were exercised. Keyboard focus was checked using an actual Tab key event.

One prototype journey issue was fixed: Reports’ “Go to assessments” initially opened the enquiry subview. It now selects Assessments. Documentation was also reconciled so concise evidence stays in Explore and the detailed requirement matrix belongs in Compare. The final prototype was rerun after these corrections.

The design preserves one project store and Leaflet instance. Original controls and guarded actions must be relocated rather than cloned, with the original planner form and delegated listeners retained. Navigation must not call destructive renders that erase pending assessment/task edits. Those requirements remain functional Gate B checks. Project-level assessment geographic choice groups are presentation-only omissions; scoped evidence links and mandatory finalisation fields remain unchanged.

The map in this prototype is explicitly illustrative. Screenshot review establishes design inspectability; it does not establish operational software, actual GIS rendering, engineering validity, comprehensive accessibility or professional usability. The functional product must undergo its own browser, contract and preservation checks.

Exact prototype, token, document and browser-report hashes are recorded in `GATE_A_ACCEPTANCE.json`. Browser details and screenshots are in `qa/design/`.
