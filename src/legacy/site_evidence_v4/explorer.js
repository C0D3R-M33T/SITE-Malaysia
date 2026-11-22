/* S.I.T.E. Malaysia Unified Explorer v4: display and selection only. */
(function (root, factory) {
  "use strict";
  const evidence = typeof module !== "undefined" && module.exports ? require("../site_evidence_v3/comparison.js") : root.SiteEvidenceV3;
  const api = factory(evidence);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SiteExplorerV4 = api;
  if (typeof document !== "undefined") {
    try { root.SiteExplorerV4App = api.boot(document, root.L); }
    catch (error) { const status = document.getElementById("map-status"); if (status) status.textContent = "Explorer could not initialise: " + error.message + ". Existing source files remain available."; }
  }
})(typeof window !== "undefined" ? window : null, function (E) {
  "use strict";
  const esc = E.escapeHtml;
  const OSM_ATTRIBUTION='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>';
  function scoreColor(score) {
    if (typeof score !== "number" || !Number.isFinite(score)) return "#b0b0b0";
    return score >= 65 ? "#267d51" : score >= 45 ? "#dfbd41" : "#c44942";
  }
  function cellStyle(cell) {
    const score = Object.prototype.hasOwnProperty.call(cell, "score") ? cell.score : cell.score_baseline;
    return { color: "#364b52", weight: 0.65, opacity: 0.7, fillColor: scoreColor(score), fillOpacity: 0.60 };
  }
  function selectionStyle(slot) {
    if (slot !== "A" && slot !== "B") throw new Error("Choose Location A or Location B.");
    return { color: slot === "A" ? "#006c70" : "#7040a0", weight: 4, opacity: 1, fillOpacity: 0,
      dashArray: slot === "B" ? "9 6" : null, interactive: false };
  }
  function leafletBounds(bounds) {
    if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[0] >= bounds[2] || bounds[1] >= bounds[3]) throw new Error("Invalid geographical extent.");
    return [[bounds[1], bounds[0]], [bounds[3], bounds[2]]];
  }
  function navigationBounds(geography, target) {
    const bounds = target === "study" ? geography.study_bounds : geography.state_bounds && geography.state_bounds[target];
    if (!bounds) throw new Error("Unknown study-area view.");
    return leafletBounds(bounds);
  }
  function filteredCells(cells, query) {
    const text = String(query || "").trim().toLowerCase();
    return cells.filter(c => (c.cell_id + " " + c.state).toLowerCase().includes(text));
  }
  function layerDescriptors(geography) {
    return [
      { id: "grid", label: "Experimental screening grid", available: true, defaultVisible: true, count: geography.cells.features.length },
      { id: "boundaries", label: "Study-area boundaries", available: true, defaultVisible: true, count: geography.boundaries.features.length },
      { id: "substations", label: "Mapped substations", available: true, defaultVisible: false, count: geography.substations.features.length },
      { id: "roads", label: "Mapped major roads", available: true, defaultVisible: false, count: geography.roads.features.length },
      { id: "transmission", label: "Transmission lines", available: false, defaultVisible: false, count: 0, reason: geography.transmission && geography.transmission.reason || "Transmission-line geometry is not supplied." }
    ];
  }
  function createController(cells, onChange) {
    const ids = new Set(cells.map(c => c.cell_id));
    if (ids.size !== cells.length) throw new Error("Duplicate cell identity.");
    let selection = E.createSelection();
    let activeSlot = "A";
    const getState = () => ({ A: selection.A, B: selection.B, activeSlot });
    function notify(type, slot, id) { if (onChange) onChange(getState(), { type, slot, id }); return getState(); }
    return {
      getState,
      assign(slot, id) { selection = E.chooseCell(selection, slot, id, ids); return notify("assign", slot, id); },
      clear(slot) { selection = E.clearCell(selection, slot); return notify("clear", slot, null); },
      clearAll() { selection = E.createSelection(); return notify("clear_all", null, null); },
      setActiveSlot(slot) { if (slot !== "A" && slot !== "B") throw new Error("Choose Location A or Location B."); activeSlot = slot; return notify("active_slot", slot, null); }
    };
  }
  function renderSummary(a, b, payload) {
    function value(cell, key, decimals, unit) { return cell ? esc(E.formatNumber(cell[key], decimals, unit)) : '<span class="unavailable">Choose a cell</span>'; }
    const heading = '<thead><tr><th scope="col">Recorded indicator</th><th scope="col" class="value-a">A</th><th scope="col" class="value-b">B</th></tr></thead>';
    const rows = [["Baseline index · experimental", "score_baseline", 2, "points"], ["Qualifying substation · proxy", "power_km", 2, "km"], ["Major road · proxy", "road_km", 2, "km"], ["Population density · 2020", "population_density_km2", 2, "people/km²"]];
    let html = '<table class="summary-table"><caption class="sr-only">Summary of preserved baseline indicators</caption>' + heading + '<tbody>' + rows.map(([label,key,digits,unit]) => '<tr><th scope="row">' + esc(label) + '</th><td>' + value(a,key,digits,unit) + '</td><td>' + value(b,key,digits,unit) + '</td></tr>').join("") + '</tbody></table>';
    html += '<p class="summary-note">Distances are straight-line proxies. Population is a historical modelled estimate. A higher index is not an investment recommendation.</p><h4>Historical modelled flood exposure</h4><p class="summary-note">For each product: support as % of cell; mean depth over valid support (including zeros); positive depth as % of valid support. Unknown area is excluded from conditional statistics.</p>';
    for (const product of payload.products) {
      const id = product.product_id;
      html += '<section class="summary-product"><h5>' + esc(product.label || id) + '</h5><div class="summary-product-pair">';
      for (const [slot, cell] of [["A",a],["B",b]]) {
        const row = cell && cell.exposure && cell.exposure[id];
        html += '<div><strong class="value-' + slot.toLowerCase() + '">Location ' + slot + '</strong>';
        if (!cell) html += '<p class="unavailable">Choose a cell</p>';
        else if (!row) html += '<p class="unavailable">Exposure unavailable</p>';
        else html += '<p>' + esc(E.coverageLabel(row.coverage_state)) + ' · ' + E.exposureValue(cell,id,"valid_fraction_of_cell","fraction") + ' of cell</p><p>Mean: ' + E.exposureValue(cell,id,"depth_mean_valid_m") + '</p><p>Positive: ' + E.exposureValue(cell,id,"positive_fraction_of_valid","fraction") + ' of valid support</p>';
        html += '</div>';
      }
      html += '</div></section>';
    }
    return html + '<p class="summary-note"><strong>Modelled zero is not a flood-free finding.</strong> Four products remain separate. Unknown support and full-cell assumption bounds are explained in the full evidence below.</p>';
  }
  function renderInfrastructurePopup(properties,kind) {
    const p=properties||{};
    let html='<strong>'+esc(kind)+'</strong><p>'+esc(p.name||"Unnamed mapped feature")+'</p><p>OSM ID: '+esc(p.osm_id||"Unavailable")+'</p>';
    if(kind==="Mapped substation") {
      html+='<p>Recorded baseline voltage: '+esc(E.formatNumber(p.voltage_v,0,"V"))+'</p>';
      html+='<p>Raw voltage tag: '+esc(p.voltage_original||"Missing")+'</p>';
      html+='<p>Audit parsing: '+esc(p.voltage_parse_status||"Unavailable")+'</p>';
      if(p.voltage_parse_reason) html+='<p>'+esc(p.voltage_parse_reason)+'</p>';
      html+='<p>Audit parsed voltage: '+esc(E.formatNumber(p.audit_voltage_v,0,"V"))+'</p>';
      if(typeof p.high_voltage==="boolean") html+='<p>Qualifies for the preserved baseline proximity proxy: '+(p.high_voltage?'Yes':'No')+'. This is a tagging rule, not verified utility service.</p>';
      if(p.substation_tag) html+='<p>Original substation tag: '+esc(p.substation_tag)+'</p>';
      html+='<p>Mapped presence does not establish spare MW capacity, service, reliability or connection feasibility. Baseline classifications and distances remain unchanged.</p>';
    } else html+='<p>Road class: '+esc(p.class||"Unavailable")+'</p><p>Mapped proximity does not establish legal access, travel time or road capacity.</p>';
    return '<div class="infrastructure-popup">'+html+'</div>';
  }
  function renderGeographySources(geography) {
    const descriptions=layerDescriptors(geography);
    let html='<ul>'+descriptions.map(d => '<li>'+esc(d.label)+': '+(d.available?esc(d.count.toLocaleString("en-GB")+' embedded features'):esc(d.reason))+'</li>').join('')+'</ul><p>Layers are reused from the preserved local sources. Geometry and identifiers are checked at build time. Duplicate mapped objects may describe the same physical infrastructure; counts are source features, not a verified asset inventory.</p>';
    for(const [id,metadata] of Object.entries(geography.layer_metadata||{})) {
      html+='<h4>'+esc(descriptions.find(d=>d.id===id)?.label||id)+'</h4><p>'+esc(metadata.source||"Existing local source")+(metadata.snapshot_utc?'<br>Snapshot: '+esc(metadata.snapshot_utc):'')+(metadata.reference_year?'<br>Reference year: '+esc(metadata.reference_year):'')+(metadata.publication_year?'<br>Publication year: '+esc(metadata.publication_year):'')+'<br>'+esc(metadata.limitations||"")+'</p>';
    }
    html+='<details><summary>Display-layer input identity and provenance</summary><pre class="exact-record" tabindex="0" role="region" aria-label="Display layer input identity">'+esc(JSON.stringify(geography.provenance||{},null,2))+'</pre></details>';
    return html;
  }
  function boot(document, L, suppliedPayload) {
    if (!L || typeof L.map !== "function") throw new Error("The embedded Leaflet library is unavailable");
    const payload = suppliedPayload || JSON.parse(document.getElementById("site-evidence-data").textContent);
    const geo = payload.geography;
    const byId = id => document.getElementById(id);
    const cells = new Map(payload.cells.map(c => [c.cell_id,c]));
    const features = new Map(geo.cells.features.map(f => [f.properties.cell_id,f]));
    if (cells.size !== payload.cells.length || features.size !== cells.size || [...cells.keys()].some(id => !features.has(id))) throw new Error("Map and evidence cell identities differ");
    const view = document.defaultView || (typeof window !== "undefined" ? window : null);
    // Separate full-viewport Canvas renderers in higher panes intercept lower
    // grid clicks even when their own paths are non-interactive. SVG confines
    // pointer hit areas to each interactive path; optional layers stay lazy.
    const map = L.map(byId("map"), { preferCanvas: false, zoomControl: true, keyboard: true, minZoom: 3, maxZoom: 19, attributionControl: true });
    if (L.control && L.control.scale) L.control.scale({ imperial:false }).addTo(map);
    for (const [name,z] of [["gridPane",410],["roadsPane",420],["boundariesPane",430],["substationsPane",440],["selectionPane",620]]) { const pane = map.createPane(name); pane.style.zIndex = z; if (name === "selectionPane" || name === "boundariesPane") pane.style.pointerEvents = "none"; }
    const layerObjects = {};
    const selectedLayers = { A:L.layerGroup().addTo(map), B:L.layerGroup().addTo(map) };
    let basemapFailed = false;
    const protocol = view && view.location && view.location.protocol || "file:";
    const onlineAllowed = protocol === "http:" || protocol === "https:";
    const tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19, attribution:OSM_ATTRIBUTION, updateWhenIdle:true, keepBuffer:1 });
    function mapStatus() {
      if (!onlineAllowed) byId("map-status").textContent = "Embedded vector map is ready. For the optional OpenStreetMap basemap, serve this folder over HTTP; file-opened pages do not supply the required web referrer.";
      else if (basemapFailed) byId("map-status").textContent = "Some OpenStreetMap tiles could not load. Embedded cells, boundaries and comparison remain available; turn the basemap off for a vector-only view.";
      else byId("map-status").textContent = byId("layer-basemap").checked ? "OpenStreetMap provides online geographical context. Cells and analytical evidence are embedded locally." : "Vector-only view. Embedded cells, boundaries, infrastructure and evidence remain available without a basemap.";
    }
    tileLayer.on("tileerror", () => { basemapFailed = true; mapStatus(); });
    byId("layer-basemap").checked = onlineAllowed;
    byId("layer-basemap").disabled = !onlineAllowed;
    if (onlineAllowed) tileLayer.addTo(map);
    // Keep required infrastructure attribution visible even in vector-only mode.
    if (map.attributionControl) map.attributionControl.addAttribution(OSM_ATTRIBUTION);
    function status(message, error) { byId("selection-status").textContent = message; byId("selection-status").classList.toggle("is-error",Boolean(error)); }
    function refreshSize() { map.closePopup(); map.invalidateSize({ pan:true,animate:false }); }
    const legend=byId("map-legend");
    const mobileQuery=view&&view.matchMedia?view.matchMedia("(max-width: 860px)"):null;
    if(legend&&mobileQuery) {
      if(mobileQuery.matches) legend.open=false;
      const collapseOnMobile=event=>{if(event.matches)legend.open=false;};
      if(mobileQuery.addEventListener) mobileQuery.addEventListener("change",collapseOnMobile);
      else if(mobileQuery.addListener) mobileQuery.addListener(collapseOnMobile);
    }
    const controller = createController(payload.cells, (state,event) => {
      if (event.type === "assign") status("Location " + event.slot + " selected: " + event.id + ".",false);
      else if (event.type === "clear") status("Location " + event.slot + " cleared.",false);
      else if (event.type === "clear_all") status("Both locations cleared.",false);
      else { status("Map clicks now assign Location " + state.activeSlot + ".",false); syncTarget(); return; }
      render();
    });
    function update(slot,id) {
      try { if (id) controller.assign(slot,id); else controller.clear(slot); }
      catch(error) { status(error.message,true); populate(slot); }
    }
    function popupForCell(feature,layer) {
      const cell = cells.get(feature.properties.cell_id);
      layer.bindTooltip(esc(cell.cell_id + " · " + cell.state),{sticky:true});
      layer.bindPopup('<div class="cell-popup"><strong>' + esc(cell.cell_id) + '</strong><p>' + esc(cell.state) + ' · ' + esc(E.formatNumber(cell.area_km2,2,"km²")) + '</p><p>Map clicks assign the active location shown above. Use the Location A / B controls to change the target, then click a cell. A cell cannot occupy both locations.</p></div>');
      layer.on("click", () => { update(controller.getState().activeSlot,cell.cell_id); });
    }
    function infrastructurePopup(feature,layer,kind) {
      layer.bindPopup(renderInfrastructurePopup(feature.properties,kind));
    }
    function ensureLayer(id) {
      if (layerObjects[id]) return layerObjects[id];
      if (id === "grid") layerObjects[id] = L.geoJSON(geo.cells,{ pane:"gridPane",style:f => cellStyle(cells.get(f.properties.cell_id)),onEachFeature:popupForCell });
      else if (id === "boundaries") layerObjects[id] = L.geoJSON(geo.boundaries,{ pane:"boundariesPane",style:{color:"#243e4a",weight:2.2,opacity:0.9,fill:false,dashArray:"6 4"},interactive:false });
      else if (id === "roads") layerObjects[id] = L.geoJSON(geo.roads,{ pane:"roadsPane",style:{color:"#385b83",weight:1.6,opacity:0.8},onEachFeature:(f,l) => infrastructurePopup(f,l,"Mapped major road") });
      else if (id === "substations") layerObjects[id] = L.geoJSON(geo.substations,{ pane:"substationsPane",pointToLayer:(f,latlng) => L.circleMarker(latlng,{radius:4,color:"#244d86",weight:1.2,fillColor:"#f5f9ff",fillOpacity:0.95,pane:"substationsPane"}),onEachFeature:(f,l) => infrastructurePopup(f,l,"Mapped substation") });
      else throw new Error("Unavailable map layer.");
      return layerObjects[id];
    }
    for (const desc of layerDescriptors(geo).filter(d => d.available)) {
      const control = byId("layer-" + desc.id);
      control.checked = desc.defaultVisible;
      if (desc.defaultVisible) ensureLayer(desc.id).addTo(map);
      control.addEventListener("change", () => { const layer=ensureLayer(desc.id); if (control.checked) layer.addTo(map); else map.removeLayer(layer); });
    }
    byId("layer-basemap").addEventListener("change", () => { if (onlineAllowed && byId("layer-basemap").checked) tileLayer.addTo(map); else map.removeLayer(tileLayer); mapStatus(); });
    function fitView(target) { map.fitBounds(navigationBounds(geo,target),{ padding:[26,26], maxZoom:11 }); return target; }
    function populate(slot) {
      const state=controller.getState(); const selected=state[slot]; const query=byId("filter-"+slot).value;
      const matching=filteredCells(payload.cells,query); const options=matching.slice();
      if (selected && !options.some(c => c.cell_id===selected)) options.unshift(cells.get(selected));
      byId("select-"+slot).innerHTML='<option value="">Choose a cell…</option>'+options.map(c => '<option value="'+esc(c.cell_id)+'">'+esc(c.cell_id+' · '+c.state)+'</option>').join("");
      byId("select-"+slot).value=selected||"";
    }
    function render() {
      const selection=controller.getState(); const a=cells.get(selection.A)||null; const b=cells.get(selection.B)||null;
      for (const [slot,cell] of [["A",a],["B",b]]) {
        populate(slot);
        byId("selected-"+slot).innerHTML=cell?'<strong>'+esc(cell.cell_id)+'</strong><span>'+esc(cell.state)+' · '+esc(E.formatNumber(cell.area_km2,2,"km²"))+'</span><span>'+(cell.rankable?'Baseline rankable':'Baseline unrankable · scores unavailable')+'</span>':'<span>No cell selected</span>';
        byId("clear-"+slot).disabled=!cell; byId("fit-"+slot).disabled=!cell;
        byId("flood-"+slot).innerHTML=E.renderFlood(cell,payload.products);
        byId("evidence-"+slot).innerHTML=E.renderEvidence(cell,payload);
        selectedLayers[slot].clearLayers();
        if (cell) {
          const outline=L.geoJSON(features.get(cell.cell_id),{pane:"selectionPane",style:selectionStyle(slot),interactive:false});
          outline.eachLayer(layer => { if(layer.bindTooltip) layer.bindTooltip(esc(slot+' · '+cell.cell_id),{permanent:true,direction:"center",className:"selection-label selection-label-"+slot.toLowerCase(),interactive:false}); });
          selectedLayers[slot].addLayer(outline);
        }
      }
      byId("clear-both").disabled=!a&&!b;
      byId("summary-content").innerHTML=renderSummary(a,b,payload);
      byId("comparison-content").innerHTML=E.renderComparison(a,b,payload);
      byId("exposure-content").innerHTML=E.renderExposure(a,b,payload);
      byId("difference-content").innerHTML='<ul>'+E.compareExplanations(a,b).map(t => '<li>'+esc(t)+'</li>').join("")+'</ul>';
      byId("checklist-content").innerHTML=E.renderChecklist(a,b,payload.products);
      syncTarget();
    }
    function syncTarget() {
      const active=controller.getState().activeSlot;
      for(const radio of document.querySelectorAll('input[name="map-slot"]')) radio.checked=radio.value===active;
      for(const slot of ["A","B"]) byId("map-target-"+slot).setAttribute("aria-pressed",String(active===slot));
    }
    for(const slot of ["A","B"]) {
      byId("filter-"+slot).addEventListener("input",() => populate(slot));
      byId("select-"+slot).addEventListener("change",event => update(slot,event.target.value));
      byId("clear-"+slot).addEventListener("click",() => update(slot,null));
      byId("fit-"+slot).addEventListener("click",() => { const id=controller.getState()[slot]; if(id) map.fitBounds(L.geoJSON(features.get(id)).getBounds(),{padding:[45,45],maxZoom:13}); });
    }
    byId("clear-both").addEventListener("click",() => { byId("filter-A").value=""; byId("filter-B").value=""; controller.clearAll(); });
    for(const radio of document.querySelectorAll('input[name="map-slot"]')) radio.addEventListener("change",event => { if(event.target.checked) controller.setActiveSlot(event.target.value); });
    for(const slot of ["A","B"]) byId("map-target-"+slot).addEventListener("click",() => controller.setActiveSlot(slot));
    for(const button of document.querySelectorAll("[data-view]")) button.addEventListener("click",() => fitView(button.getAttribute("data-view")));
    function setPanelExpanded(expanded) {
      byId("panel-toggle").setAttribute("aria-expanded",String(expanded));
      byId("panel-toggle").textContent=expanded?"Hide comparison":"Show comparison";
      byId("comparison-panel").hidden=!expanded;
      byId("explorer-workspace").classList.toggle("panel-collapsed",!expanded);
      refreshSize();
    }
    byId("panel-toggle").addEventListener("click",() => setPanelExpanded(byId("panel-toggle").getAttribute("aria-expanded")==="false"));
    if(byId("skip-to-comparison")) byId("skip-to-comparison").addEventListener("click",() => setPanelExpanded(true));
    if(view&&view.addEventListener) view.addEventListener("resize",refreshSize);
    // Delegation survives every evidence rerender and opens the linked disclosure.
    byId("comparison-panel").addEventListener("click",event => { const link=event.target.closest&&event.target.closest('a[href="#verification"]'); if(link) byId("verification").open=true; });
    byId("scope-count").textContent=payload.grid.cell_count.toLocaleString("en-GB")+' frozen cells';
    byId("temporal-note").textContent=payload.temporal_notice||"Reference periods differ: WorldPop 2020, OSM 2026 and historical WRI flood-model forcing.";
    byId("sources-content").innerHTML=E.renderSources(payload);
    const descriptions=layerDescriptors(geo);
    const qualifying=geo.layer_metadata&&geo.layer_metadata.substations&&geo.layer_metadata.substations.qualifying_baseline_count;
    byId("layer-notes").textContent=descriptions.filter(d => d.id==='substations'||d.id==='roads').map(d => d.count.toLocaleString("en-GB")+' '+d.label.toLowerCase()).join(' · ')+'. The substation overlay includes all mapped points; baseline proximity uses '+(Number.isInteger(qualifying)?qualifying+' qualifying points':'only its qualifying tagged subset')+'. State filtering is not a utility-service boundary. Transmission-line geometry is not supplied.';
    byId("geography-sources").innerHTML=renderGeographySources(geo);
    render(); fitView("study"); mapStatus();
    return {map,controller,layers:layerObjects,selectedLayers,render,fitView,refreshSize};
  }
  return {scoreColor,cellStyle,selectionStyle,leafletBounds,navigationBounds,filteredCells,layerDescriptors,createController,renderSummary,renderInfrastructurePopup,renderGeographySources,boot};
});
