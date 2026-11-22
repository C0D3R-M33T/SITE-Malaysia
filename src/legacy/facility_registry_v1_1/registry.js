/* Public registry presentation, composed with the preserved Unified Explorer. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.FacilityRegistry = api;
  if (typeof document !== "undefined") {
    try { root.FacilityRegistryApp = api.boot(document, root.L, root.SiteExplorerV4App); }
    catch (error) { const el = document.getElementById("registry-map-summary"); if (el) el.textContent = "Registry could not initialise: " + error.message; }
  }
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";
  const STATUS = {
    operational: { label: "Operational", symbol: "●", colour: "#227657" },
    under_construction: { label: "Under construction", symbol: "▲", colour: "#a16b21" },
    announced_proposed: { label: "Announced / proposed", symbol: "◆", colour: "#3e6fa6" },
    announced: { label: "Announced / proposed", symbol: "◆", colour: "#3e6fa6" },
    proposed: { label: "Announced / proposed", symbol: "◆", colour: "#3e6fa6" },
    on_hold: { label: "On hold", symbol: "Ⅱ", colour: "#83558f" },
    cancelled: { label: "Cancelled", symbol: "×", colour: "#ad5750" },
    unknown: { label: "Status unknown", symbol: "?", colour: "#657780" }
  };
  const LOCATION = { A: "A · Verified physical location", B: "B · Documented campus location", C: "C · Approximate locality", D: "D · Unlocated", E: "E · Conflicted or rejected" };
  const BASIS = { disclosed_it_capacity: "Disclosed IT capacity", reported_facility_power: "Reported facility power", grid_contracted_capacity: "Grid / contracted power capacity", grid_or_contracted_power_capacity: "Grid / contracted power capacity", development_capacity: "Development capacity", unspecified_mw_basis: "Unspecified MW basis" };
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const words = value => String(value || "Unknown").replace(/_/g, " ");
  function sourceLink(url, label) {
    if (!/^https?:\/\//i.test(String(url || ""))) return '<span>Source URL unavailable</span>';
    return '<a class="facility-source-link" target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(label || url) + '</a>';
  }
  function statusInfo(value) { return STATUS[value] || STATUS.unknown; }
  function filterFacilities(facilities, query) {
    const term = String(query.search || "").trim().toLowerCase();
    return facilities.filter(f => (!term || [f.name_original, f.name_normalized, f.registry_id, f.canonical_id, f.operator_original, f.operator_normalized, f.state, f.locality].join(" ").toLowerCase().includes(term)) &&
      (!query.operator || f.operator_normalized === query.operator) && (!query.status || f.status_normalized === query.status) &&
      (!query.location || f.location_class === query.location) && (!query.state || f.state === query.state) && (!query.unlocated || f.location_class === "D"));
  }
  function countsBy(records, key) {
    const result = {};
    for (const row of records) { const value = row[key] || "Unknown"; result[value] = (result[value] || 0) + 1; }
    return result;
  }
  function distribution(counts, label, format) {
    return '<h3>' + esc(label) + '</h3><table class="registry-distribution"><caption class="sr-only">' + esc(label) + ' — source directory row counts</caption><tbody>' + Object.entries(counts || {}).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).map(([key,n]) => '<tr><th scope="row">' + esc(format ? format(key) : key) + '</th><td>' + esc(n) + '</td></tr>').join("") + '</tbody></table>';
  }
  function capacitiesFor(facility, capacities) {
    return capacities.filter(c => c.registry_id === facility.registry_id || (facility.capacity_observation_ids || []).includes(c.observation_id));
  }
  function detailHtml(f, capacities, relations) {
    const location = LOCATION[f.location_class] || LOCATION.D;
    const observations = capacitiesFor(f, capacities);
    const approximate = f.location_class === "C";
    const usableLocation = ["A", "B", "C"].includes(f.location_class);
    let html = '<button class="facility-close" type="button" data-close-facility>Close</button><h3>' + esc(f.name_original) + '</h3><p class="facility-id">' + esc(f.registry_id) + ' · ' + esc(f.canonical_id) + '</p>';
    const fields = [
      ["Original operator", f.operator_original], ["Normalised operator", f.operator_normalized], ["Developer", f.developer || "Not separately documented"],
      ["Publisher developer / owner claim", f.publisher_developer_or_owner || "Not separately recorded"],
      ["State / locality", [f.state, f.locality].filter(Boolean).join(" · ")], ["Reported status", statusInfo(f.status_normalized).label],
      ["Original status", f.status_original], ["Publisher inventory as of", f.status_date || "Not recorded"],
      ["Status certainty", words(f.status_certainty || "Publisher reported; not independently verified")], ["Record scope", words(f.record_granularity)],
      ["Physical campus identity", f.campus_id || "Unresolved — this ID identifies a directory record"],
      ["Location evidence", location], ["Coordinate precision", words(f.coordinate_precision_class || f.location_scope || "No supported point")],
      ["Source type", words(f.source_type || "Public facility directory; secondary source")], ["Source credibility", f.source_credibility || "Attributable publisher; physical-site claims require corroboration"],
      ["Licence", f.source_licence || "Not established"], ["Original source ID", f.source_record_id],
      ["Acquired coordinate source", f.coordinate_source || "Not acquired"], ["Coordinate source record ID", f.acquired_source_record_id || "Not recorded"]
    ];
    html += '<dl>' + fields.map(([label,value]) => '<dt>' + esc(label) + '</dt><dd>' + esc(value || "Not recorded") + '</dd>').join("") + '</dl>';
    html += '<p class="registry-warning">' + (approximate ? 'This marker is a locality reference, not the data centre building or parcel. It is not assigned to a 5 km screening cell and cannot support precise infrastructure distances.' : f.location_class === "A" ? 'Source-supported physical location. Campus identity and the bounds of verification are stated in the evidence; mapped presence does not establish investment feasibility.' : f.location_class === "B" ? 'Documented campus context. Parcel-level verification remains incomplete. See coordinate notes before interpreting screening-cell context.' : f.location_class === "E" ? 'Conflicted or rejected coordinates are excluded from every facility map layer. Directory evidence remains accessible for review.' : 'No sufficiently supported, publishable geographical point is available. The directory record remains browsable without a fabricated map location.') + '</p>';
    if (f.qa_notes) html += '<p><strong>Coordinate QA:</strong> ' + esc(Array.isArray(f.qa_notes) ? f.qa_notes.join("; ") : f.qa_notes) + '</p>';
    if (usableLocation) html += '<button type="button" data-fit-facility="' + esc(f.registry_id) + '">Show reference on map</button>';
    html += '<h4>Reported capacity observations</h4>';
    if (!observations.length) html += '<p>No usable disclosed MW observation is recorded. Missing capacity is not zero.</p>';
    for (const c of observations) html += '<div class="facility-capacity"><strong>' + esc(c.value_mw) + ' MW · ' + esc(BASIS[c.basis_normalized] || words(c.basis_normalized)) + '</strong><p>Original basis: ' + esc(c.basis_original || "Unspecified") + '<br>Stage: ' + esc(words(c.stage)) + '<br>Workbook/source-release as of: ' + esc(c.as_of || "Not recorded") + '<br>Publisher capacity observation as of: ' + esc(c.publisher_capacity_as_of || "Not separately recorded") + '<br>' + esc(c.evidence_class || "Source reported; not measured consumption") + '</p><p>' + sourceLink(c.source_url, "Capacity inventory source") + '</p>' + (c.publisher_capacity_source_url ? '<p>' + sourceLink(c.publisher_capacity_source_url, "Publisher-linked capacity disclosure") + '</p>' : '') + '</div>';
    html += '<p>Development capacity, IT load, contracted power and facility power are different quantities. These observations are not summed as actual consumption.</p>';
    html += '<h4>Original sources &amp; location evidence</h4><p>' + sourceLink(f.source_url, "Directory publisher") + '</p>';
    if (f.coordinate_source_url && f.coordinate_source_url !== f.source_url) html += '<p>' + sourceLink(f.coordinate_source_url, "Coordinate source") + '</p>';
    if (f.physical_location_evidence_url) html += '<p>' + sourceLink(f.physical_location_evidence_url, "Physical location evidence") + '</p>';
    for (const link of f.publisher_source_links || []) html += '<p>' + sourceLink(typeof link === "string" ? link : link.url, typeof link === "string" ? "Publisher-linked disclosure" : link.title || "Publisher-linked disclosure") + '</p>';
    if (f.publisher_notes) html += '<p><strong>Original publisher notes:</strong> ' + esc(f.publisher_notes) + '</p>';
    html += '<p>Verification method: ' + esc(f.verification_method || "No independent physical-site verification") + '<br>Verification date: ' + esc(f.verification_date || "Not recorded") + '</p>';
    const conflicts = f.conflicts || [];
    html += '<h4>Conflicting claims</h4>' + (conflicts.length ? '<ul>' + conflicts.map(c => '<li>' + esc(typeof c === "string" ? c : JSON.stringify(c)) + '</li>').join("") + '</ul>' : '<p>No additional conflict resolved here; absence of a recorded conflict is not confirmation of accuracy.</p>');
    const missing = f.missing_attributes || [];
    html += '<h4>Missing information</h4><p>' + esc(missing.length ? missing.join("; ") : "No additional required missing fields recorded; evidence limitations still apply.") + '</p>';
    const requirements = f.verification_requirements || ["Confirm physical campus identity, current status and source-supported campus coordinates.", "Obtain authoritative utility and consumption evidence separately."];
    html += '<h4>Verification requirements</h4><ul>' + requirements.map(value => '<li>' + esc(value) + '</li>').join("") + '</ul>';
    const joins = !approximate && ["A", "B"].includes(f.location_class) ? relations.filter(r => r.registry_id === f.registry_id && r.cell_id) : [];
    if (joins.length) html += '<h4>Preserved screening-cell context</h4>' + joins.map(r => '<button type="button" data-facility-cell="' + esc(r.cell_id) + '">' + esc(r.cell_id) + ' · compare evidence</button>').join(" ") + '<p>This relationship adds context and never changes a baseline score.</p>';
    return html;
  }
  function boot(document, L, explorer, suppliedPayload) {
    if (!explorer || !L) throw new Error("The preserved Leaflet explorer is unavailable");
    const data = suppliedPayload || JSON.parse(document.getElementById("facility-registry-data").textContent);
    const facilities = data.facilities || [], capacities = data.capacities || [], relations = data.cell_relationships || [], stats = data.statistics || {};
    const records = new Map(facilities.map(f => [f.registry_id, f]));
    if (records.size !== facilities.length) throw new Error("Duplicate public registry identifier");
    const byId = id => document.getElementById(id), map = explorer.map;
    let selectedId = null, filtered = facilities.slice(), activeTab = "registry";
    const layer = L.layerGroup().addTo(map), markers = new Map();
    function tab(name) {
      activeTab = name;
      byId("registry-panel").hidden = name !== "registry";
      byId("preserved-comparison").hidden = name !== "comparison";
      byId("registry-tab").setAttribute("aria-selected", String(name === "registry"));
      byId("comparison-tab").setAttribute("aria-selected", String(name === "comparison"));
      byId("comparison-panel").setAttribute("aria-labelledby", name === "registry" ? "registry-title" : "comparison-title");
      if (byId("comparison-panel").hidden) byId("panel-toggle").click();
      map.invalidateSize({ animate: false });
    }
    byId("registry-tab").addEventListener("click", () => tab("registry"));
    byId("comparison-tab").addEventListener("click", () => tab("comparison"));
    byId("registry-filters").addEventListener("submit", event => event.preventDefault());
    const unique = key => [...new Set(facilities.map(f => f[key]).filter(Boolean))].sort();
    const choices = [["facility-operator", unique("operator_normalized"), x => x], ["facility-status", unique("status_normalized"), x => statusInfo(x).label], ["facility-location", ["A", "B", "C", "D", "E"], x => LOCATION[x]], ["facility-state", unique("state"), x => x]];
    for (const [id, values, label] of choices) byId(id).innerHTML += values.map(value => '<option value="' + esc(value) + '">' + esc(label(value)) + '</option>').join("");
    const classCounts = countsBy(facilities, "location_class");
    const mappedFeatures = [
      ...((data.map_eligible || {}).features || []).filter(f => ["A", "B"].includes(f.properties.location_class || records.get(f.properties.registry_id)?.location_class)),
      ...((data.approximate || {}).features || []).filter(f => (f.properties.location_class || records.get(f.properties.registry_id)?.location_class) === "C")
    ].filter(f => f.geometry?.type === "Point" && f.geometry.coordinates.length === 2 && f.geometry.coordinates.every(Number.isFinite) && Math.abs(f.geometry.coordinates[0]) <= 180 && Math.abs(f.geometry.coordinates[1]) <= 90 && records.has(f.properties.registry_id) && records.get(f.properties.registry_id).map_publication_eligible === true);
    const featuresById = new Map(mappedFeatures.map(f => [f.properties.registry_id, f]));
    const physicalMapped = mappedFeatures.filter(f => ["A", "B"].includes(records.get(f.properties.registry_id).location_class)).length;
    const approxMapped = mappedFeatures.length - physicalMapped;
    const metricData = [[facilities.length, "Directory source rows"], [stats.confirmed_campuses || 0, "Confirmed campuses evidenced"], [stats.mapped_campuses || 0, "Resolved campuses mapped"], [approxMapped, "Approximate reference markers"], [classCounts.D || 0, "Unlocated directory rows"], [classCounts.E || 0, "Conflicted / rejected rows"]];
    byId("registry-metrics").innerHTML = metricData.map(([value,label]) => '<div class="registry-metric"><strong>' + esc(value) + '</strong><span>' + esc(label) + '</span></div>').join("");
    byId("registry-map-summary").textContent = physicalMapped + " source-supported physical/campus point records; " + approxMapped + " approximate locality references. Confirmed unique-campus coverage is not established by directory row counts. " + (approxMapped ? "Dashed circular markers represent localities, not facility footprints." : "Unsupported facility markers remain disabled; the directory stays available.");
    const withMW = facilities.filter(f => capacitiesFor(f, capacities).some(c => typeof c.value_mw === "number" && Number.isFinite(c.value_mw))).length;
    const latestDate = stats.latest_source_update || facilities.map(f => f.status_date || "").sort().pop() || "Not recorded";
    byId("registry-dashboard").innerHTML = '<p><strong>Counts describe source directory rows.</strong> Zero confirmed campuses means no identities have met the confirmation gate; it does not mean no campuses exist. Buildings and development phases are unresolved unless explicitly documented.</p><p>' + esc(withMW) + ' rows with usable disclosed MW; ' + esc(facilities.length-withMW) + ' without usable MW. ' + esc(capacities.length) + ' separate capacity observations. Latest source update: ' + esc(latestDate) + '.</p>' + distribution(countsBy(facilities,"state"),"Directory records by state") + distribution(countsBy(facilities,"status_normalized"),"Reported development status", x => statusInfo(x).label) + distribution(countsBy(facilities,"operator_normalized"),"Operator distribution") + distribution(classCounts,"Location reliability", x => LOCATION[x] || x) + distribution(countsBy(capacities,"basis_normalized"),"Capacity observations by measurement basis", x => BASIS[x] || words(x)) + '<p>State counts describe reported development activity. They do not establish excessive grid load, water stress or regional carrying capacity. No calibrated numerical confidence score is assigned.</p>';
    const sources = data.sources || [];
    byId("registry-sources").innerHTML = '<p>Only approved public projections enter this page. Internal source rows, restricted coordinates and modelled resource estimates are excluded.</p>' + sources.map(s => '<h3>' + esc(s.source || s.name || s.source_name || s.source_id || "Public source") + '</h3><p>' + esc(s.licence || s.license || s.source_licence || "See source registry for rights") + '<br>' + esc(s.attribution || "") + '<br>' + esc(s.rights_or_limit || s.limitations || s.notes || "Source accuracy and publication scope remain qualified.") + '</p><p>' + sourceLink(s.publisher_url || s.source_url || s.url, "Original publisher") + '</p>').join("") + '<p>Location classes: A verified physical location; B documented campus; C approximate locality; D unlocated; E conflicted or rejected. Only A/B supported points and permitted C context are shown. C locations receive no precise cell assignment or infrastructure distance.</p><p><a href="../facility_registry_v1_1/facility_directory.csv">Public directory CSV</a> · <a href="../facility_registry_v1_1/registry_statistics.json">Registry statistics</a></p>';
    const controls = document.querySelector(".layer-controls");
    const visibility = document.createElement("label"); visibility.innerHTML = '<input id="layer-facilities" type="checkbox" checked> Data centre facility references'; controls.insertBefore(visibility, controls.firstChild);
    byId("layer-facilities").addEventListener("change", () => { if(byId("layer-facilities").checked) layer.addTo(map); else map.removeLayer(layer); });
    const legend = document.createElement("div"); legend.className = "facility-legend"; legend.id = "facility-symbol-legend";
    legend.innerHTML = '<strong>Facility reference symbols</strong><ul>' + ["operational","under_construction","announced_proposed","on_hold","cancelled","unknown"].map(key => '<li><span class="facility-symbol" style="--facility-colour:' + STATUS[key].colour + '">' + esc(STATUS[key].symbol) + '</span>' + esc(STATUS[key].label) + '</li>').join("") + '</ul><p><span class="facility-symbol approximate" style="display:inline-flex">≈</span> Dashed circle: approximate locality</p><p>Solid square: supported campus / physical point. Cluster numbers count source records.</p>';
    controls.appendChild(legend);
    const navigation = document.createElement("nav"); navigation.className = "facility-map-navigation"; navigation.setAttribute("aria-label","Facility map navigation");
    navigation.innerHTML = '<button id="facility-national-view" type="button">All mapped references</button><label class="sr-only" for="facility-map-state">Navigate facility references by state</label><select id="facility-map-state"><option value="">State reference view…</option>' + unique("state").map(state => '<option value="' + esc(state) + '">' + esc(state) + '</option>').join("") + '</select><button id="facility-show-register" type="button">Open register</button>';
    document.querySelector(".map-toolbar").appendChild(navigation);
    function fitFeatures(features) {
      if (!features.length) return false;
      const coords = features.map(f => [f.geometry.coordinates[1],f.geometry.coordinates[0]]);
      map.fitBounds(L.latLngBounds(coords), {padding:[40,40], maxZoom: 12}); return true;
    }
    byId("facility-national-view").addEventListener("click", () => { if(!fitFeatures(mappedFeatures)) byId("registry-map-summary").textContent = "No publishable reference coordinates are available. Browse the directory or retain the screening study view."; });
    byId("facility-map-state").addEventListener("change", event => {
      const state = event.target.value; if(!state) return;
      byId("facility-state").value = state; render(); tab("registry");
      if (!fitFeatures(mappedFeatures.filter(f => records.get(f.properties.registry_id).state === state))) byId("registry-map-summary").textContent = "No publishable coordinates are available for " + state + ". Its source directory records remain accessible below; no town-centre pin has been invented.";
    });
    byId("facility-show-register").addEventListener("click", () => tab("registry"));
    function openFacility(id, focus) {
      const facility = records.get(id); if(!facility) return;
      selectedId = id; tab("registry");
      byId("facility-details").hidden = false;
      byId("facility-details").innerHTML = detailHtml(facility, capacities, relations);
      for (const card of document.querySelectorAll(".facility-card")) card.setAttribute("aria-current",String(card.dataset.registryId === id));
      byId("facility-details").scrollIntoView({block:"start",behavior:"auto"});
      if(focus) byId("facility-details").focus({preventScroll:true});
    }
    function fitFacility(id) {
      const feature = featuresById.get(id); if(!feature) return false;
      const c = feature.geometry.coordinates; map.setView([c[1],c[0]], records.get(id).location_class === "C" ? 11 : 14);
      openFacility(id, false); const marker = markers.get(id); if(marker) marker.openPopup(); return true;
    }
    function popupHtml(f) {
      const approx = f.location_class === "C";
      return '<div class="facility-popup"><strong>' + esc(f.name_original) + '</strong><p>' + esc(f.operator_normalized) + '<br>' + esc(f.state) + ' · ' + esc(f.locality) + '<br>' + esc(statusInfo(f.status_normalized).label) + '</p><p>' + esc(LOCATION[f.location_class]) + ': ' + (approx ? 'locality reference; not the building or parcel. No precise screening-cell assignment.' : 'source-supported location; review the documented scope.') + '</p><p>' + capacitiesFor(f,capacities).map(c => esc(c.value_mw) + ' MW (' + esc(BASIS[c.basis_normalized] || words(c.basis_normalized)) + ')').join('<br>') + '</p><p>Publisher inventory as of: ' + esc(f.status_date || "Not recorded") + '</p><p>' + sourceLink(f.source_url,"Original source") + '</p><button type="button" data-open-facility="' + esc(f.registry_id) + '">Inspect full evidence &amp; limitations</button></div>';
    }
    function renderMarkers() {
      layer.clearLayers(); markers.clear();
      const ids = new Set(filtered.map(f => f.registry_id));
      const visible = mappedFeatures.filter(f => ids.has(f.properties.registry_id));
      const groups = new Map();
      for (const feature of visible) {
        const f = records.get(feature.properties.registry_id), c = feature.geometry.coordinates;
        const px = map.project(L.latLng(c[1],c[0]),map.getZoom());
        const key = f.location_class + ":" + Math.floor(px.x/42) + ":" + Math.floor(px.y/42);
        if(!groups.has(key)) groups.set(key, []); groups.get(key).push(feature);
      }
      for (const group of groups.values()) {
        if(group.length > 1) {
          const bounds = L.latLngBounds(group.map(f => [f.geometry.coordinates[1],f.geometry.coordinates[0]]));
          const approximate = records.get(group[0].properties.registry_id).location_class === "C";
          const icon = L.divIcon({className:"",html:'<span class="facility-cluster"' + (approximate ? ' style="border-style:dashed"' : '') + '>' + esc(group.length) + '</span>',iconSize:[34,34],iconAnchor:[17,17]});
          const cluster = L.marker(bounds.getCenter(),{icon,keyboard:true,title:group.length+" source records; "+(approximate?"approximate locality references":"supported locations")});
          cluster.bindPopup('<div class="facility-popup"><strong>' + group.length + ' source records</strong><p>' + (approximate ? 'Approximate locality references, not a verified campus count.' : 'Supported point records; campus identity counts remain separate.') + '</p>' + group.map(g => '<p><button type="button" data-open-facility="' + esc(g.properties.registry_id) + '">' + esc(records.get(g.properties.registry_id).name_original) + '</button></p>').join("") + '</div>',{maxHeight:280,maxWidth:320});
          cluster.on("click", () => { if(map.getZoom()<13 && (bounds.getNorthEast().distanceTo(bounds.getSouthWest()) > 30)) map.fitBounds(bounds,{maxZoom:13,padding:[50,50]}); });
          layer.addLayer(cluster); continue;
        }
        const feature = group[0], f = records.get(feature.properties.registry_id), c = feature.geometry.coordinates, status = statusInfo(f.status_normalized), approx = f.location_class === "C";
        const size = approx ? 25 : 19;
        const icon = L.divIcon({className:"",html:'<span class="facility-symbol' + (approx ? ' approximate' : '') + '" style="--facility-colour:' + status.colour + '">' + esc(status.symbol) + '</span>',iconSize:[size,size],iconAnchor:[size/2,size/2]});
        const marker = L.marker([c[1],c[0]],{icon,title:f.name_original+" · "+LOCATION[f.location_class],keyboard:true});
        marker.bindPopup(popupHtml(f),{maxWidth:320}); marker.bindTooltip(esc(f.name_original+" · "+LOCATION[f.location_class]));
        marker.on("click",() => openFacility(f.registry_id,false)); markers.set(f.registry_id,marker); layer.addLayer(marker);
      }
    }
    function query() { return {search:byId("facility-search").value,operator:byId("facility-operator").value,status:byId("facility-status").value,location:byId("facility-location").value,state:byId("facility-state").value,unlocated:byId("facility-unlocated").checked}; }
    function render() {
      filtered = filterFacilities(facilities,query());
      const published = filtered.filter(f => featuresById.has(f.registry_id)).length;
      byId("facility-result-count").textContent = filtered.length + " of " + facilities.length + " directory source rows · " + published + " publishable reference locations";
      byId("facility-results").innerHTML = filtered.length ? filtered.map(f => '<article class="facility-card" data-registry-id="' + esc(f.registry_id) + '" aria-current="' + String(selectedId === f.registry_id) + '"><button class="facility-open" type="button" data-open-facility="' + esc(f.registry_id) + '">' + esc(f.name_original) + '</button><p>' + esc(f.operator_normalized) + ' · ' + esc(f.state) + '</p><p>' + esc(f.locality || "Locality not recorded") + '</p><div class="facility-badges"><span class="facility-badge facility-status-' + esc(f.status_normalized) + '">' + esc(statusInfo(f.status_normalized).label) + '</span><span class="facility-badge">' + esc(LOCATION[f.location_class] || LOCATION.D) + '</span></div></article>').join("") : '<p class="registry-empty">No directory records match these filters. Reset filters to browse all source rows.</p>';
      renderMarkers();
    }
    for (const id of ["facility-search","facility-operator","facility-status","facility-location","facility-state","facility-unlocated"]) byId(id).addEventListener(id === "facility-search" ? "input" : "change",render);
    byId("facility-reset").addEventListener("click",() => { byId("registry-filters").reset(); render(); });
    document.addEventListener("click",event => {
      const open = event.target.closest("[data-open-facility]"); if(open) openFacility(open.dataset.openFacility,true);
      const fit = event.target.closest("[data-fit-facility]"); if(fit) fitFacility(fit.dataset.fitFacility);
      const close = event.target.closest("[data-close-facility]"); if(close) {selectedId=null;byId("facility-details").hidden=true;render();}
      const cell = event.target.closest("[data-facility-cell]");
      if(cell) { try { explorer.controller.assign(explorer.controller.getState().activeSlot,cell.dataset.facilityCell); tab("comparison"); } catch(error) { byId("registry-map-summary").textContent=error.message; } }
    });
    const context = document.createElement("section"); context.id="facility-cell-context"; context.className="facility-cell-context";
    byId("preserved-comparison").insertBefore(context, byId("preserved-comparison").firstChild);
    function renderCellContext() {
      const selection = explorer.controller.getState();
      let html = '<h3>Facility evidence in selected cells</h3>';
      for(const slot of ["A","B"]) {
        const id = selection[slot]; if(!id) continue;
        const associated = relations.filter(r => r.cell_id === id).map(r => records.get(r.registry_id)).filter(f => f && ["A","B"].includes(f.location_class));
        html += '<p><strong>' + esc(slot + " · " + id) + '</strong>: ' + (associated.length ? associated.map(f => '<button type="button" data-open-facility="' + esc(f.registry_id) + '">' + esc(f.name_original) + '</button>').join(" ") : 'No sufficiently supported physical/campus location is linked here. This is not evidence that no data centres exist in the cell.') + '</p>';
      }
      context.innerHTML = html + '<p>Approximate locality references are excluded from precise cell joins. Baseline scores remain unchanged.</p>';
    }
    for(const method of ["assign","clear","clearAll"]) {
      const original = explorer.controller[method];
      explorer.controller[method] = function () { const result = original.apply(explorer.controller,arguments); renderCellContext(); if(method === "assign") tab("comparison"); return result; };
    }
    map.on("zoomend",renderMarkers);
    render(); renderCellContext(); tab("registry");
    return {data,layer,markers,featuresById,render,openFacility,fitFacility,tab,getFiltered:()=>filtered.slice(),getSelected:()=>selectedId,getTab:()=>activeTab,renderMarkers};
  }
  return {STATUS,LOCATION,escapeHtml:esc,sourceLink,statusInfo,filterFacilities,countsBy,capacitiesFor,detailHtml,boot};
});
