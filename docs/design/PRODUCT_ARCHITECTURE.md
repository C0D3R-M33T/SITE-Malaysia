# Product Experience v2.0A — Gate A architecture

## Purpose and design gate

This proposal was prepared against the actual Management Workspace release at `outputs/site_management_report_v1/index.html` in the research archive, including its original panel markup, source modules and user guide. It is a presentation and navigation design. It introduces no geographical calculation, suitability ranking, decision rule, account, server-side project store or new scientific assertion.

The independently inspectable artifact is `design/index.html`. Open it through a local static server or directly in a browser. It is a responsive visual prototype with working destination and subview navigation. All prototype content is explicitly illustrative; its buttons do not mutate research records. `?view=explore`, `?view=overview`, `?view=compare`, `?view=investigate`, `?view=reports` select representative layouts. `?view=welcome` shows first use.

Gate A requires review of this architecture, the control mapping, user journeys and rendered desktop/mobile prototype before functional composition. Review is an engineering/design acceptance, not a claim that the user or a practitioner study has approved the interface. Gate B is implemented separately and must preserve the research archive.

## Information architecture

| Primary destination | Subviews / contents | User question |
|---|---|---|
| Overview | Project brief; annual resource assumptions and calculated estimates; project lifecycle actions | What investigation am I defining? |
| Explore | Areas and map; facility context; selected A/B evidence summary | What geographical context is available? |
| Compare | Original A/B evidence comparison; detailed requirements–evidence matrix; project scenario comparison | What differs between these alternatives and assumptions? |
| Investigate | Enquiries; assessment drafts and history | What information is missing, and what investigation action do I record? |
| Reports | Management memorandum; secondary current-project requirements report | How do I communicate a recorded assessment? |
| Data & Methods — secondary | Source dates, technical definitions, original qualifications, publication boundaries and documentation | How should this evidence be interpreted? |
| Workspace files — toolbar | Full workspace export/import; clearly separated legacy file formats | How do I save or resume my investigation? |

There is one persistent active-project selector and one explicit Export workspace action. Location A/B context remains visible in the toolbar. Feature version strings belong in Data & Methods and release documentation, not ordinary working headings. No workflow destination is a site ranking or recommendation.

## Layout architecture

Desktop uses a 216 px dark navy navigation rail, a white project toolbar and a naturally scrolling content canvas. Main content has a maximum readable width of 1360 px. Cards group related controls, rather than wrapping every paragraph in a border. Body typography starts at 14 px; the page title is 25–34 px; subdued text remains readable with explicit contrast.

At tablet widths the rail narrows or becomes a horizontal navigation region. At mobile widths navigation is a two-row or wrapped control group with 40 px targets; the project toolbar stacks, forms use one column and narrative fields span the full width. The page is the main scroll container. Wide analytical tables may have a labelled local horizontal scroll region, while forms and navigation must never force horizontal page scrolling.

The existing Leaflet instance is placed in Explore. Switching destinations hides its existing DOM region; it does not destroy, recreate or copy the map. On return, map size is invalidated after layout. Initial bounds derive from the unchanged analytical cells for Johor and Negeri Sembilan. Existing layer controls, A/B target buttons, neutral default styling and optional original index colours remain. A discreet accessible resize grip replaces large resize instructions; its keyboard semantics remain intact.

The existing project/register/assessment/report APIs remain the only owners of their records. Product state contains only the selected destination/subview and presentation choices. Existing DOM nodes are moved rather than copied, preserving IDs, labels, listeners, dirty-form guards, validation and import identity remapping.

## View specifications

### First use

Present the product purpose, analytical coverage and three explicit choices: Create a project, Explore a fictional demonstration and Import workspace. No fictional investment is shown as an active real project. Create starts with blank requirements and no implied numerical values. Demonstration entry is visibly labelled throughout the experience. Import uses the existing unified full-workspace importer and retains its complete validation and independent-copy semantics.

### Overview

Show a project heading, short narrative and next-step links. Place core identity and a small set of commonly needed operator inputs first. Advanced electrical, water, cooling, telecommunications and land details stay in semantic disclosures. The original calculation meanings and unknown/zero handling remain. The calculated summary is labelled Estimates from stated assumptions; counts or estimates never become readiness metrics.

### Explore

Use Areas / Facility context subviews. Areas presents the existing map at a useful height with A/B selectors, current location indicators and a concise evidence-inspection section. Detailed source-aware evidence is available in Compare. Facility context contains the original search/filter/results interface and its approximate-coordinate caveat. No shortlist, discovery algorithm or score is added.

### Compare

Provide original selected-cell comparison and the detailed requirements–evidence matrix in full-width readable subviews. Maintain flood product separation, denominators, unknown/modelled-zero distinctions, source dates and cell-versus-parcel qualifications. Keep project-scenario comparison as a separate disclosure so input scenarios are not confused with geographical alternatives.

### Investigate

Use Enquiries / Assessments subviews. An empty register shows a clear route to choose suggested questions or create a manual enquiry, instead of eight zero cards. Once there are tasks, original workflow counts and meanings remain available. The task editor retains independent enquiry/evidence statuses, reference metadata, change warnings and history.

Assessment draft forms keep all mandatory finalisation fields. Narrative fields are full width; identity/date controls may be two columns. Project-level assessments omit inapplicable geographical evidence-choice lists. A/B/comparison scopes retain exact scoped choices and original linked identities. Save draft in session is distinct from Export workspace to file. Finalised records remain read-only and their historical snapshots remain inspectable.

### Reports

The management memorandum starts by selecting a finalised assessment. Empty state links to the assessment workflow without generating a judgement. Prepared report previews/exports/printing retain the original selected snapshot and separate current-context comparison. The original operator report remains a clearly labelled secondary option for current requirements, not an alternative historical source of truth.

## Reusable components and design tokens

`src/product/tokens.css` defines typography, spacing, surfaces, borders, brand colours, focus, control heights and breakpoints' shared measurements. The functional stylesheet composes these into: navigation item, toolbar project control, page heading, primary/secondary action, disclosure section, two-column form grid, full-width narrative field, evidence badge, contextual note, empty state, location chip, technical table and read-only record card.

Green/teal is a brand/action colour. It must not imply a feasible or approved site. Amber identifies fictional material or a review condition; these meanings are accompanied by text. Unknown remains unknown; closed remains a workflow state. All controls have a visible focus indication, visible text labels and logical keyboard order.

## Acceptance criteria

- Five primary destinations and secondary methods/files are reachable by keyboard and pointer.
- There is one project selector, one map and no duplicated record store.
- The first-use choice is explicit and demonstrations are labelled.
- A blank project contains no numerical engineering assumptions.
- Ordinary views have clear headings and a focused task; no repeated navigation stack.
- Technical caveats are placed beside the relevant evidence or in expandable context, without changing their meaning.
- Desktop/tablet/mobile prototypes are inspectable before functional replacement.
- Gate B validates actual lifecycle, files, snapshot immutability, science preservation and responsive behaviour, rather than treating the prototype as working software.
