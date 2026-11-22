/* S.I.T.E. Malaysia Evidence Comparison v3: authenticated existing values only. */
(function (root) {
  "use strict";

  const CHECKLIST = Object.freeze([
    { title: "Electricity connection", text: "Grid connection capacity, reliability and feasibility require confirmation from the relevant electricity utility. Substation proximity does not supply this evidence.", status: "Utility evidence not supplied" },
    { title: "Water supply", text: "Water supply reliability, connection availability and applicable rights require confirmation from the relevant water provider or authority.", status: "Utility evidence not supplied" },
    { title: "Fibre connectivity", text: "Service availability, providers and physically diverse fibre routes require confirmation from telecommunications providers.", status: "Provider evidence not supplied" },
    { title: "Land use and zoning", text: "Statutory land use, zoning and permission requirements must be checked with the relevant planning authority for the actual parcel.", status: "Statutory evidence not supplied" },
    { title: "Environmental restrictions", text: "Applicable environmental restrictions and protected-area requirements need authoritative spatial information and assessment of their applicability.", status: "Authority evidence not supplied" },
    { title: "Flood exposure", text: "Phase 2B supplies historical global-model depth and inundation summaries on known support. Local flood assessment, current conditions and applicable authority requirements still require separate verification.", status: "Local flood verification not supplied" }
  ]);
  const EVIDENCE_NOTES = Object.freeze({
    mapped: "OSM infrastructure is third-party mapped evidence; WorldPop population and WRI flood products are modelled evidence. These are not independently field verified by this interface.",
    power: "Qualifying-substation proximity is a proxy. It does not establish available electrical capacity, reliability or connection feasibility. State-boundary filtering is not a utility service territory.",
    road: "Road proximity is a proxy. It does not establish travel time, legal access, junction connectivity or road capacity.",
    population: "WorldPop 2020 estimates are historical modelled counts. Partial population-pixel support is not fully quantified by the baseline; lower density does not establish available land or planning permission.",
    coverage: "Flood-data coverage describes available source support. Phase 2B separately describes modelled exposure on that support. Valid modelled zero is distinct from unknown NoData; neither establishes flood safety.",
    authority: "Electrical capacity, utility water, fibre service, statutory zoning and applicable environmental restrictions require authoritative verification for both locations."
  });

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function isNumber(value) { return typeof value === "number" && Number.isFinite(value); }
  function formatNumber(value, decimals = 2, unit = "") {
    if (!isNumber(value)) return "Unavailable";
    const digits = Math.max(0, Math.min(8, decimals));
    return value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + (unit ? " " + unit : "");
  }
  function formatSupportPercent(fraction) {
    if (!isNumber(fraction)) return "Unavailable";
    if (fraction > 0 && fraction < 0.0001) return "<0.01%";
    if (fraction > 0.9999 && fraction < 1) return ">99.99%";
    return formatNumber(fraction * 100, 2) + "%";
  }
  function formatSupportArea(areaM2) {
    if (!isNumber(areaM2)) return "Unavailable";
    if (areaM2 > 0 && areaM2 < 100) return "<0.0001 km²";
    return formatNumber(areaM2 / 1e6, 4, "km²");
  }
  function formatDepth(value) {
    if (!isNumber(value)) return "Unavailable";
    if (value > 0 && value < 0.001) return "<0.001 m";
    return formatNumber(value, 3, "m");
  }
  function createSelection() { return { A: null, B: null }; }
  function checkSlot(slot) { if (slot !== "A" && slot !== "B") throw new Error("Choose Location A or Location B."); }
  function chooseCell(selection, slot, cellId, knownIds) {
    checkSlot(slot);
    const known = knownIds instanceof Set ? knownIds : new Set(knownIds || []);
    if (!known.has(cellId)) throw new Error("That cell is not in the frozen reference grid.");
    if (selection[slot === "A" ? "B" : "A"] === cellId) throw new Error("Choose two different cells. This cell is already selected for the other location.");
    return { A: selection.A, B: selection.B, [slot]: cellId };
  }
  function clearCell(selection, slot) { checkSlot(slot); return { A: selection.A, B: selection.B, [slot]: null }; }
  function coverageLabel(state) {
    return ({ fully_supported: "Full support", partially_supported: "Partial support", unsupported: "Unsupported" })[state] || "Support unavailable";
  }
  function productLabel(product) {
    return product.label || (product.flood_type === "coastal" ? "Coastal" : "Riverine") + " RP" + product.return_period_years;
  }
  function periodText(product) {
    const p = product.model_reference_period || {};
    return p.start_year && p.end_year ? p.start_year + "–" + p.end_year + " historical forcing" : "Historical model; see source metadata";
  }
  function sourceDate(payload) {
    return payload.baseline && payload.baseline.osm_snapshot_utc || "snapshot date unavailable";
  }
  function distanceDifference(a, b, key, object, caveat) {
    if (!isNumber(a[key]) || !isNumber(b[key])) return "The recorded " + object + " proximity cannot be compared because a supplied value is unavailable. " + caveat;
    const delta = Math.abs(a[key] - b[key]);
    if (delta < 1e-9) return "Both locations have the same recorded distance to " + object + ". " + caveat;
    const nearer = a[key] < b[key] ? "A" : "B";
    const farther = nearer === "A" ? "B" : "A";
    const amount = delta < 0.01 ? "less than 0.01 km" : formatNumber(delta, 2, "km");
    return "Location " + nearer + " is " + amount + " closer to " + object + " than Location " + farther + ". " + caveat;
  }
  function compareExplanations(a, b) {
    if (!a || !b) return ["Choose two different cells to see factual differences in existing indicators. No location is selected or recommended automatically."];
    const notes = [
      distanceDifference(a, b, "power_km", "a mapped qualifying substation", "Actual available electrical capacity and connection feasibility remain unverified for both."),
      distanceDifference(a, b, "road_km", "a mapped major road", "Legal access, road capacity and travel time remain unverified for both.")
    ];
    if (isNumber(a.population_density_km2) && isNumber(b.population_density_km2)) {
      const difference = Math.abs(a.population_density_km2 - b.population_density_km2);
      const amount = difference < 0.01 ? "less than 0.01 people/km²" : formatNumber(difference, 2, "people/km²");
      const description = difference < 1e-9 ? "Both locations have the same recorded modelled 2020 population density." : "Location " + (a.population_density_km2 < b.population_density_km2 ? "A" : "B") + " has a lower modelled 2020 population density by " + amount + ".";
      notes.push(description + " This does not establish land availability, ownership or planning permission.");
    } else notes.push("Population-density comparison is incomplete because a supplied estimate is unavailable. Missing population is not observed zero.");
    if (!a.rankable || !b.rankable) notes.push("At least one cell is unrankable under the baseline rules. Its missing experimental scores are not an assessment of development suitability.");
    else notes.push("Experimental scenario scores describe the existing model assumptions. A higher score does not establish a better investment.");
    return notes;
  }
  function cellObservations(cell, products) {
    if (!cell) return ["Choose a cell to inspect its supplied values and spatial support."];
    const notes = [];
    if (!cell.rankable) {
      if (cell.full_cell === false) notes.push("Retained fragment below the baseline half-cell area rule; experimental scores are unrankable. This does not establish development suitability.");
      else if (!isNumber(cell.population_density_km2)) notes.push("Population density is unavailable, so this cell is unrankable under the baseline rules. Missing scores do not mean the site is unsuitable.");
      else notes.push("Unrankable under the existing baseline geometry/population rules; missing scores do not mean the site is unsuitable.");
    }
    for (const [key, label] of [["power_km", "Mapped-substation distance"], ["road_km", "Mapped-road distance"], ["population_density_km2", "Population density"]]) {
      if (!isNumber(cell[key])) notes.push(label + " is unavailable in the supplied record; unknown has not been replaced with zero.");
    }
    if (cell.pop_valid_pixels === 0) notes.push("The population record has zero valid pixels. This is absent population support, not an observed population of zero.");
    const incomplete = (products || []).filter(product => !cell.flood || !cell.flood[product.product_id] || cell.flood[product.product_id].coverage_state !== "fully_supported");
    incomplete.forEach(product => {
      const row = cell.flood && cell.flood[product.product_id];
      if (!row) notes.push(productLabel(product) + ": coverage record unavailable.");
      else if (row.coverage_state === "unsupported") notes.push(productLabel(product) + ": unsupported; there is no valid source area for this cell. Flood exposure remains unknown, not zero.");
      else notes.push(productLabel(product) + ": partial source support; unsupported area remains unknown. This is not a flood-risk classification.");
    });
    if (!incomplete.length) notes.push("All four flood products have full source support for this cell. The separate modelled-exposure summaries do not establish model accuracy or flood safety.");
    notes.push("Partial population-pixel support and infrastructure completeness are not fully quantified for this cell by the baseline.");
    return notes;
  }
  function valueCell(cell, key, decimals, unit) {
    if (!cell) return '<span class="unavailable">Choose a cell</span>';
    const value = formatNumber(cell[key], decimals, unit);
    return value === "Unavailable" ? '<span class="unavailable">Unavailable</span>' : escapeHtml(value);
  }
  function renderComparison(a, b, payload) {
    const year = payload.baseline && payload.baseline.population_year || 2020;
    function row(label, key, decimals = 2, unit = "", hint = "") {
      return "<tr><th scope=\"row\">" + escapeHtml(label) + (hint ? "<small>" + escapeHtml(hint) + "</small>" : "") + "</th><td class=\"value-a\">" + valueCell(a, key, decimals, unit) + "</td><td class=\"value-b\">" + valueCell(b, key, decimals, unit) + "</td></tr>";
    }
    function textRow(label, key) { return "<tr><th scope=\"row\">" + label + "</th>" + [a, b].map(c => "<td>" + (c ? escapeHtml(c[key]) : '<span class="unavailable">Choose a cell</span>') + "</td>").join("") + "</tr>"; }
    function heading(cell, slot) { return '<th scope="col" class="column-' + slot.toLowerCase() + '">Location ' + slot + '<small>' + escapeHtml(cell ? cell.cell_id : "No cell selected") + "</small></th>"; }
    let html = '<table class="comparison-table"><caption class="sr-only">Existing screening indicators for Location A and Location B</caption><thead><tr><th scope="col">Existing indicator</th>' + heading(a, "A") + heading(b, "B") + "</tr></thead><tbody>";
    html += textRow("State", "state") + row("Clipped cell area", "area_km2", 2, "km²");
    html += '<tr><th scope="row">Baseline rankability<small>Numerical rule, not a development decision</small></th>' + [a, b].map(c => "<td>" + (c ? (c.rankable ? "Rankable" : "Unrankable") : '<span class="unavailable">Choose a cell</span>') + "</td>").join("") + "</tr>";
    html += row("Qualifying-substation proximity", "power_km", 2, "km", "Straight-line distance · proxy") + row("Major-road proximity", "road_km", 2, "km", "Straight-line distance · proxy") + row("Population density · " + year, "population_density_km2", 2, "people/km²", "WorldPop modelled estimate") + row("Population estimate · " + year, "population_2020", 2, "people") + row("Valid population pixels", "pop_valid_pixels", 0, "pixels", "Count of observed source pixels, not a coverage percentage");
    html += '<tr class="table-divider"><th colspan="3">Precomputed experimental indices · points out of 100</th></tr>';
    html += row("Baseline", "score_baseline", 2, "points") + row("Power-priority scenario", "score_power_priority", 2, "points") + row("Road-priority scenario", "score_road_priority", 2, "points") + row("Population-priority scenario", "score_population_priority", 2, "points");
    return html + '</tbody></table><p class="table-footnote">Scores retain the original experimental weights and transforms. Missing scores remain unavailable. Neither rankability nor a higher index establishes site suitability or a better investment.</p>';
  }
  function renderFlood(cell, products) {
    if (!cell) return '<div class="empty-state">Choose a cell to inspect its four flood-data support records.</div>';
    let html = '<p class="cell-caption">' + escapeHtml(cell.cell_id) + " · " + escapeHtml(cell.state) + "</p>";
    for (const product of products || []) {
      const row = cell.flood && cell.flood[product.product_id];
      if (!row) { html += '<article class="coverage-card"><h4>' + escapeHtml(productLabel(product)) + '</h4><p>Support unavailable. No flood exposure is inferred.</p></article>'; continue; }
      const badge = ({ fully_supported: "support-full", partially_supported: "support-partial", unsupported: "support-none" })[row.coverage_state] || "support-unknown";
      const percent = formatSupportPercent(row.valid_fraction_of_cell);
      html += '<article class="coverage-card"><div class="coverage-title"><h4>' + escapeHtml(productLabel(product)) + '</h4><span class="support-badge ' + badge + '">' + escapeHtml(coverageLabel(row.coverage_state)) + '</span></div><p class="support-primary">' + escapeHtml(percent) + '<small> of cell area has valid source support</small></p><p class="coverage-meta">' + escapeHtml(periodText(product)) + " · RP" + escapeHtml(product.return_period_years) + ' is a return-period scenario</p><table class="coverage-areas"><caption class="sr-only">Source support areas in square kilometres</caption><tbody>';
      const areas = [["Available source values", "valid_area_m2"], ["Valid modelled zero category", "zero_area_m2"], ["Valid positive category", "positive_area_m2"], ["Source NoData / masked", "nodata_area_m2"], ["Unexpected invalid samples", "invalid_area_m2"], ["Outside source footprint", "outside_footprint_area_m2"]];
      for (const [label, key] of areas) html += '<tr' + (key === "valid_area_m2" ? ' class="valid-row"' : "") + '><th scope="row">' + label + "</th><td>" + escapeHtml(formatSupportArea(row[key])) + "</td></tr>";
      html += '</tbody></table><p class="support-note">Valid area within source footprint: ' + escapeHtml(formatSupportPercent(row.valid_fraction_of_footprint)) + ". The two percentages use different denominators. Positive areas below display precision are shown with a less-than sign.</p>";
      if (row.coverage_state === "unsupported") html += '<p class="support-note"><strong>No valid support.</strong> Exposure is unknown; 0% support is not zero flood exposure.</p>';
      else if (row.coverage_state === "partially_supported") html += '<p class="support-note"><strong>Partial support.</strong> Missing source area remains unknown. Conditional depth summaries and full-cell assumption bounds are shown separately below.</p>';
      html += '<details><summary>Missingness and source identity</summary><p class="support-note">Reason: ' + escapeHtml(row.missing_reason || "No source-support gap recorded") + "<br>Flags: " + escapeHtml(Array.isArray(row.quality_flags) ? (row.quality_flags.join(", ") || "None recorded") : (row.quality_flags || "None recorded")) + "<br>Exact supplied areas (m²): " + areas.map(([label, key]) => escapeHtml(label + " = " + (isNumber(row[key]) ? String(row[key]) : "Unavailable"))).join("; ") + "<br>Source SHA-256: <code>" + escapeHtml(row.source_sha256 || product.source_sha256 || "Unavailable") + "</code></p></details></article>";
    }
    return html;
  }

  function exposureRecord(cell, productId) {
    return cell && cell.exposure && cell.exposure[productId] || null;
  }
  function rawExposureValue(row, key) {
    if (!row) return null;
    return key.startsWith("threshold.") ? row.threshold && row.threshold[key.slice(10)] : row[key];
  }
  function exposureValue(cell, productId, key, kind = "depth") {
    if (!cell) return '<span class="unavailable">Choose a cell</span>';
    const row = exposureRecord(cell, productId);
    if (!row) return '<span class="unavailable">Exposure record unavailable</span>';
    const value = rawExposureValue(row, key);
    const attrs = ' data-cell="' + escapeHtml(cell.cell_id) + '" data-product="' + escapeHtml(productId) + '" data-field="' + escapeHtml(key) + '" data-value="' + escapeHtml(value == null ? "null" : String(value)) + '"';
    let display;
    if (key === "depth_mean_cell_upper_bound_m" && row.depth_mean_cell_upper_bound_status === "unbounded_above") {
      display = "No finite upper bound identified";
    } else if (!isNumber(value)) {
      const positiveOnly = key === "depth_mean_positive_m" || key === "depth_p90_positive_m";
      if (positiveOnly && row.positive_depth_status === "no_positive_values_in_valid_support") display = "Not applicable: no positive samples";
      else if (row.valid_depth_status === "no_valid_support") display = "Unknown: no valid support";
      else display = "Unavailable";
    } else if (kind === "unknownFraction") {
      display = isNumber(row.cell_area_m2) && row.cell_area_m2 > 0 ? formatSupportPercent(value / row.cell_area_m2) : "Unavailable";
    } else if (kind === "fraction") display = formatSupportPercent(value);
    else if (kind === "area") display = formatSupportArea(value);
    else display = formatDepth(value);
    const derivation = kind === "unknownFraction" ? ' data-denominator="cell_area_m2" data-display-transform="area_ratio_percent"' : '';
    return '<span class="exposure-value' + (!isNumber(value) ? ' unavailable' : '') + '"' + attrs + derivation + '>' + escapeHtml(display) + '</span>';
  }
  function renderExposure(a, b, payload) {
    const products = payload.products || [];
    let html = "";
    for (const product of products) {
      const id = product.product_id;
      const headingId = "exposure-" + id + "-title";
      const rows = [["A", a], ["B", b]];
      const group = label => '<tr class="table-divider"><th colspan="3">' + escapeHtml(label) + '</th></tr>';
      function metric(label, key, kind, hint) {
        return '<tr><th scope="row">' + escapeHtml(label) + (hint ? '<small>' + escapeHtml(hint) + '</small>' : '') + '</th>' + rows.map(([slot, cell]) => '<td class="value-' + slot.toLowerCase() + '">' + exposureValue(cell, id, key, kind) + '</td>').join("") + '</tr>';
      }
      html += '<article class="panel exposure-product" data-exposure-product="' + escapeHtml(id) + '" aria-labelledby="' + headingId + '"><div class="exposure-heading"><h3 id="' + headingId + '">' + escapeHtml(productLabel(product)) + '</h3><p>' + escapeHtml(periodText(product)) + ' · Historical global model · depth in metres</p></div>';
      html += '<div class="exposure-scroll" role="region" tabindex="0" aria-label="' + escapeHtml(productLabel(product) + ' comparison table, scroll horizontally if needed') + '"><table class="comparison-table exposure-table"><caption class="sr-only">' + escapeHtml(productLabel(product)) + ': data coverage, modelled exposure and full-cell assumption bounds for Location A and Location B</caption><thead><tr><th scope="col">Measure and spatial denominator</th>';
      for (const [slot, cell] of rows) html += '<th scope="col" class="column-' + slot.toLowerCase() + '">Location ' + slot + '<small>' + escapeHtml(cell ? cell.cell_id : "No cell selected") + '</small></th>';
      html += '</tr></thead><tbody>' + group("Data coverage · availability, separate from exposure");
      html += '<tr><th scope="row">Data-support classification<small>Numerical source-area rule, not a flood-risk category</small></th>' + rows.map(([slot, cell]) => {
        const row = exposureRecord(cell, id);
        return '<td class="value-' + slot.toLowerCase() + '">' + (row ? '<span class="support-badge ' + ({fully_supported: "support-full", partially_supported: "support-partial", unsupported: "support-none"}[row.coverage_state] || "support-unknown") + '">' + escapeHtml(coverageLabel(row.coverage_state)) + '</span>' : '<span class="unavailable">' + (cell ? "Exposure record unavailable" : "Choose a cell") + '</span>') + '</td>';
      }).join("") + '</tr>';
      html += metric("Supported fraction", "valid_fraction_of_cell", "fraction", "Percent of total cell area with valid modelled values");
      html += metric("Unknown fraction", "unknown_area_m2", "unknownFraction", "Percent of total cell area: NoData + invalid + outside source footprint");
      html += group("Modelled exposure · conditional on known support");
      html += metric("Positive modelled inundation", "positive_fraction_of_valid", "fraction", "Percent of valid support with depth > 0 m; unknown area excluded");
      html += metric("Mean depth over valid support", "depth_mean_valid_m", "depth", "Area weighted; includes valid modelled zeros");
      html += metric("90th percentile over valid support", "depth_p90_valid_m", "depth", "Area weighted; includes zeros; inverse empirical CDF without interpolation");
      html += metric("Maximum depth on valid support", "depth_max_valid_m", "depth", "A small retained pixel overlap can set this maximum; support area below");
      html += metric("Mean depth where positive", "depth_mean_positive_m", "depth", "Area weighted over positive-depth support only");
      html += metric("90th percentile where positive", "depth_p90_positive_m", "depth", "Positive-depth support only; not the all-valid percentile");
      html += group("Strict depth > 0 m diagnostic · repeats the positive category");
      html += metric("Area with strict depth > 0 m", "threshold.threshold_exceedance_area_m2", "area", "Valid modelled positive area, shown in km²");
      html += metric("Strict depth > 0 m fraction", "threshold.exceedance_fraction_of_valid", "fraction", "Percent of valid support; a descriptive diagnostic, not a severity or regulatory standard");
      html += group("Full-cell assumption bounds · neither estimates nor confidence intervals");
      html += metric("Positive fraction: lower bound", "positive_fraction_cell_lower_bound", "fraction", "Percent of total cell area; unknown support assumed non-positive");
      html += metric("Positive fraction: upper bound", "positive_fraction_cell_upper_bound", "fraction", "Percent of total cell area; unknown support assumed positive");
      html += metric("Mean depth: lower bound", "depth_mean_cell_lower_bound_m", "depth", "Total cell area denominator; assumes unknown depths are nonnegative");
      html += metric("Mean depth: upper bound", "depth_mean_cell_upper_bound_m", "depth", "Identified within numerical area closure only when unknown area is zero; otherwise no finite cap is justified");
      html += '</tbody></table></div>';
      const selected = rows.map(([, cell]) => exposureRecord(cell, id));
      if (selected.every(row => row && row.valid_depth_status === "computed_on_valid_support" && row.positive_depth_area_m2 === 0)) {
        html += '<p class="exposure-interpretation"><strong>Both selected locations:</strong> this scenario reports no positive inundation within their valid support. This does not establish that either location is flood-free. Unknown support, if present, remains unknown.</p>';
      } else if (selected.some(row => row && row.unknown_area_m2 > 0)) {
        html += '<p class="exposure-interpretation"><strong>Unknown support remains:</strong> conditional depth statistics describe known support only. Full-cell bounds place the unknown area below or above the comparison; they do not estimate missing values or their probability.</p>';
      }
      html += '<details class="exposure-details"><summary>Maximum support, missingness and exact stored values</summary><div class="two-column">';
      for (const [slot, cell] of rows) {
        const row = exposureRecord(cell, id);
        html += '<section><h4>Location ' + slot + (cell ? ' · ' + escapeHtml(cell.cell_id) : '') + '</h4>';
        if (row) {
          html += '<p>Area carrying the maximum: ' + exposureValue(cell, id, "depth_max_support_area_m2", "area") + ' · ' + exposureValue(cell, id, "depth_max_support_fraction_valid", "fraction") + ' of valid support.</p>';
          html += '<dl class="exposure-missing"><dt>Source NoData / masked area</dt><dd>' + exposureValue(cell, id, "nodata_area_m2", "area") + '</dd><dt>Unexpected invalid area</dt><dd>' + exposureValue(cell, id, "invalid_area_m2", "area") + '</dd><dt>Outside source footprint</dt><dd>' + exposureValue(cell, id, "outside_footprint_area_m2", "area") + '</dd></dl>';
          html += '<p>Source-support flags: ' + escapeHtml((row.quality_flags || []).join(", ") || "None recorded") + '<br>Statistical flags: ' + escapeHtml((row.statistical_flags || []).join(", ") || "None recorded") + '</p><pre class="exact-record" tabindex="0" role="region" aria-label="' + escapeHtml("Exact stored values for Location " + slot + ", " + cell.cell_id + ", " + productLabel(product)) + '">' + escapeHtml(JSON.stringify(row, null, 2)) + '</pre>';
        } else html += '<p class="muted">Choose a cell to inspect the original records.</p>';
        html += '</section>';
      }
      html += '</div></details></article>';
    }
    return html;
  }
  function renderEvidence(cell, payload) {
    if (!cell) return '<div class="empty-state">Choose a cell to see available evidence, proxy limits and unresolved requirements.</div>';
    const blocks = [
      ["Mapped or modelled evidence", '<p>' + escapeHtml(EVIDENCE_NOTES.mapped) + '</p><p>OSM snapshot: ' + escapeHtml(sourceDate(payload)) + ". Population reference: WorldPop " + escapeHtml(payload.baseline && payload.baseline.population_year || 2020) + ". WRI coverage and Phase 2B exposure: historical global-model products, not current parcel observations.</p>"],
      ["Proxy evidence", "<ul><li>" + escapeHtml(EVIDENCE_NOTES.power) + "</li><li>" + escapeHtml(EVIDENCE_NOTES.road) + "</li></ul>"],
      ["Incomplete or unsupported evidence", "<ul>" + cellObservations(cell, payload.products).map(n => "<li>" + escapeHtml(n) + "</li>").join("") + "</ul>"],
      ["Requires authoritative verification", "<p>" + escapeHtml(EVIDENCE_NOTES.authority) + '</p><p>See the <a href="#verification">preliminary verification checklist</a>. These requirements do not establish confirmed deficiencies.</p>']
    ];
    return '<p class="cell-caption">' + escapeHtml(cell.cell_id) + " · " + escapeHtml(cell.state) + "</p>" + blocks.map((b, i) => '<section class="evidence-block"><h4><span class="category">' + (i + 1) + "</span>" + b[0] + "</h4>" + b[1] + "</section>").join("");
  }
  function renderChecklist(a, b, products) {
    let html = '<p class="checklist-intro"><strong>Global evidence gaps:</strong> these requirements remain unresolved in this prototype for both locations. They describe information that must be obtained, not a finding that the infrastructure is deficient. This page does not record authority approvals.</p><div class="checklist-grid">';
    html += CHECKLIST.map((c, i) => '<article class="panel checklist-card"><p class="requirement-number">REQUIREMENT ' + String(i + 1).padStart(2, "0") + "</p><h3>" + c.title + "</h3><p>" + c.text + '</p><span class="neutral-badge">' + c.status + "</span></article>").join("");
    html += '</div><h3 class="observations-heading">Cell-specific observations</h3><div class="two-column">';
    for (const [slot, cell] of [["A", a], ["B", b]]) html += '<section class="panel observation-card"><h4>Location ' + slot + (cell ? " · " + escapeHtml(cell.cell_id) : "") + "</h4><ul>" + cellObservations(cell, products).map(n => "<li>" + escapeHtml(n) + "</li>").join("") + "</ul></section>";
    return html + "</div>";
  }
  function safeLink(url, label) {
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return escapeHtml(label || url || "Unavailable");
    return '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(label || url) + "</a>";
  }
  function renderSources(payload) {
    const names = { boundaries: "geoBoundaries · Malaysia ADM1", power_and_roads: "OpenStreetMap · mapped infrastructure", population: "WorldPop · 2020 estimated population" };
    let html = '<div class="sources-grid"><section><h3>Baseline source records</h3><p>Model v' + escapeHtml(payload.baseline.model_version) + " · generated " + escapeHtml(payload.baseline.generated_at_utc) + "<br>OSM snapshot " + escapeHtml(payload.baseline.osm_snapshot_utc) + "<br>Population reference year " + escapeHtml(payload.baseline.population_year) + "</p>";
    for (const [key, value] of Object.entries(payload.sources || {})) {
      if (!value || typeof value !== "object" || (!value.file && !value.url)) continue;
      html += "<h4>" + escapeHtml(names[key] || key) + "</h4><p>" + safeLink(value.provider_reference || value.url, "Provider product reference") + '<span class="source-path">' + escapeHtml(value.file || "") + '</span><code>' + escapeHtml(value.file_sha256 || value.sha256 || "Hash unavailable") + "</code></p>";
    }
    const boundary = payload.sources && payload.sources.boundary_metadata;
    if (boundary && typeof boundary === "object") {
      html += '<h4>Boundary reference and currency</h4><p>Represented year: ' + escapeHtml(boundary.boundaryYearRepresented || "Unavailable") + "<br>Source-data update: " + escapeHtml(boundary.sourceDataUpdateDate || "Unavailable") + "<br>Build date: " + escapeHtml(boundary.buildDate || "Unavailable") + "<br>Boundary source: " + escapeHtml(boundary.boundarySource || "Unavailable") + "<br>Recorded licence: " + escapeHtml(boundary.boundaryLicense || "Unavailable") + "</p>";
    }
    html += '<p>' + escapeHtml(EVIDENCE_NOTES.population) + '</p><p>Boundaries are a generalised geographic reference, not statutory zoning or cadastral evidence.</p></section><section><h3>WRI Aqueduct Floods · Phase 2A and Phase 2B v1</h3><p>Product-specific support and validated exposure summaries are reused without preprocessing. Historical global models have approximately kilometre-scale native pixels; flood protection and compound riverine/coastal interactions are omitted. Depth units are metres from provider documentation, not local band-unit tags.</p>';
    for (const product of payload.products || []) {
      html += "<h4>" + escapeHtml(productLabel(product)) + "</h4><p>" + escapeHtml(periodText(product)) + "<br>" + escapeHtml(product.source_release && product.source_release.product || "Aqueduct Floods Hazard Maps") + " v" + escapeHtml(product.source_release && product.source_release.version || "2.0") + "<br>Provider distribution update: " + escapeHtml(product.source_release && product.source_release.provider_distribution_update || "Unavailable") + "<br>" + escapeHtml(product.licence && product.licence.name || "See registered licence") + "<br>" + safeLink(product.provider_metadata_urls && product.provider_metadata_urls.distribution, "Open provider reference") + "</p>";
      html += '<details><summary>Registered limitations and attribution</summary><ul>' + (product.limitations || []).map(limit => "<li>" + escapeHtml(limit) + "</li>").join("") + "</ul><p>" + escapeHtml(product.licence && product.licence.attribution || "Attribution unavailable") + "<br>Recorded metadata/licence review: " + escapeHtml(product.licence && product.licence.reviewed_date || "Unavailable") + "</p></details>";
    }
    const phase2b = payload.phase2b || {};
    html += '<h4>Phase 2B analytical provenance</h4><p>Run SHA-256: <code>' + escapeHtml(phase2b.run_id || "Unavailable") + '</code><br>Schema: <code>' + escapeHtml(phase2b.schema_version || "Unavailable") + '</code><br>Aggregation: <code>' + escapeHtml(phase2b.aggregation_method || "Unavailable") + '</code></p><p>Area-weighted means and inverse-CDF p90 values describe their labelled support. The sole strict depth &gt; 0 m diagnostic repeats the positive category; no nonzero threshold or missing-depth upper cap is adopted. Bounds express assumptions, not confidence intervals. Local flood and stakeholder comprehension validation remain required.</p>';
    html += '</section></div><div class="source-limit"><strong>Local identity, not independent hazard verification.</strong> The grid and consumed artifacts pass the generator’s compatibility and checksum checks. Phase 2B numerical validation is authenticated for this run. These checks do not establish provider-release authenticity, field accuracy, current utility conditions or decision suitability.<p>Frozen grid: <code>' + escapeHtml(payload.grid.version) + "</code> · " + escapeHtml(payload.grid.crs) + "<br>SHA-256: <code>" + escapeHtml(payload.grid.sha256) + "</code></p></div>";
    const inputs = payload.inputs || {};
    html += '<details class="input-hashes"><summary>Consumed input paths and SHA-256 hashes</summary><table class="hash-table"><tbody>';
    const entries = Array.isArray(inputs) ? inputs.map(v => [v.path, v]) : Object.entries(inputs);
    for (const [path, value] of entries) html += "<tr><td>" + escapeHtml(path) + "</td><td><code>" + escapeHtml(typeof value === "string" ? value : value.sha256 || value.file_sha256 || "Unavailable") + "</code></td></tr>";
    return html + "</tbody></table></details>";
  }

  function boot(document) {
    const payload = JSON.parse(document.getElementById("site-evidence-data").textContent);
    const cells = new Map(payload.cells.map(c => [c.cell_id, c]));
    const knownIds = new Set(cells.keys());
    let selection = createSelection();
    let activeSlot = "A";
    const byId = id => document.getElementById(id);
    if (byId("temporal-note")) byId("temporal-note").textContent = payload.temporal_notice || "Reference periods differ across datasets.";
    byId("scope-strip").innerHTML = "<span>" + escapeHtml(payload.grid.cell_count) + " frozen cells</span><span>WorldPop " + escapeHtml(payload.baseline.population_year) + "</span><span>Four separate flood products · Phase 2B v1</span><span>Offline companion page</span>";
    const paths = payload.cells.filter(c => c.map_path).map(c => '<path class="map-cell" data-cell="' + escapeHtml(c.cell_id) + '" d="' + escapeHtml(c.map_path) + '" fill-rule="evenodd"><title>' + escapeHtml(c.cell_id + " · " + c.state) + "</title></path>").join("");
    byId("map-wrap").innerHTML = paths ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + escapeHtml(payload.map && payload.map.viewBox || "0 0 1000 650") + '" role="img" aria-label="Frozen grid overview. Use the accessible selectors to choose cells by keyboard."><title>Johor and Negeri Sembilan screening cells</title>' + paths + "</svg>" : '<p class="muted">Use the selectors to choose cells from the frozen reference.</p>';
    function populate(slot) {
      const filter = byId("filter-" + slot).value.trim().toLowerCase();
      const selectedId = selection[slot];
      const options = payload.cells.filter(c => c.cell_id === selectedId || (c.cell_id + " " + c.state).toLowerCase().includes(filter));
      byId("select-" + slot).innerHTML = '<option value="">Choose a cell…</option>' + options.map(c => '<option value="' + escapeHtml(c.cell_id) + '">' + escapeHtml(c.cell_id + " · " + c.state) + "</option>").join("");
      byId("select-" + slot).value = selectedId || "";
    }
    function render() {
      const a = cells.get(selection.A) || null;
      const b = cells.get(selection.B) || null;
      for (const [slot, cell] of [["A", a], ["B", b]]) {
        populate(slot);
        byId("selected-" + slot).innerHTML = cell ? "<strong>" + escapeHtml(cell.cell_id) + "</strong><p>" + escapeHtml(cell.state) + " · " + escapeHtml(formatNumber(cell.area_km2, 2, "km²")) + "</p><p>" + (cell.rankable ? "Baseline rankable" : "Baseline unrankable · experimental scores unavailable") + "</p>" : '<p class="empty-copy">No cell selected.</p>';
        byId("clear-" + slot).disabled = !cell;
        byId("flood-" + slot).innerHTML = renderFlood(cell, payload.products);
        byId("evidence-" + slot).innerHTML = renderEvidence(cell, payload);
      }
      byId("clear-both").disabled = !a && !b;
      byId("comparison-content").innerHTML = renderComparison(a, b, payload);
      byId("exposure-content").innerHTML = renderExposure(a, b, payload);
      byId("difference-content").innerHTML = "<ul>" + compareExplanations(a, b).map(t => "<li>" + escapeHtml(t) + "</li>").join("") + "</ul>";
      byId("checklist-content").innerHTML = renderChecklist(a, b, payload.products);
      for (const path of byId("map-wrap").querySelectorAll("[data-cell]")) {
        const id = path.getAttribute("data-cell");
        path.classList.toggle("selected-a", id === selection.A);
        path.classList.toggle("selected-b", id === selection.B);
      }
    }
    function update(slot, id) {
      try {
        selection = id ? chooseCell(selection, slot, id, knownIds) : clearCell(selection, slot);
        byId("selection-status").textContent = id ? "Location " + slot + " selected: " + id + "." : "Location " + slot + " cleared.";
        byId("selection-status").classList.remove("is-error");
      } catch (error) {
        byId("selection-status").textContent = error.message;
        byId("selection-status").classList.add("is-error");
      }
      render();
    }
    for (const slot of ["A", "B"]) {
      byId("filter-" + slot).addEventListener("input", () => populate(slot));
      byId("select-" + slot).addEventListener("change", event => update(slot, event.target.value));
      byId("clear-" + slot).addEventListener("click", () => update(slot, null));
    }
    byId("clear-both").addEventListener("click", () => { selection = createSelection(); byId("filter-A").value = ""; byId("filter-B").value = ""; byId("selection-status").textContent = "Both locations cleared."; byId("selection-status").classList.remove("is-error"); render(); });
    for (const radio of document.querySelectorAll('input[name="map-slot"]')) radio.addEventListener("change", event => { if (event.target.checked) activeSlot = event.target.value; });
    byId("map-wrap").addEventListener("click", event => { const path = event.target.closest("[data-cell]"); if (path) update(activeSlot, path.getAttribute("data-cell")); });
    byId("sources-content").innerHTML = renderSources(payload);
    render();
  }

  const api = { CHECKLIST, EVIDENCE_NOTES, escapeHtml, formatNumber, formatSupportPercent, formatSupportArea, formatDepth, exposureValue, rawExposureValue, createSelection, chooseCell, clearCell, coverageLabel, compareExplanations, cellObservations, renderComparison, renderFlood, renderExposure, renderEvidence, renderChecklist, renderSources, boot };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) { root.SiteEvidence = api; root.SiteEvidenceV3 = api; }
  /* v4 reuses pure renderers; its own controller boots below. */
})(typeof window !== "undefined" ? window : null);
