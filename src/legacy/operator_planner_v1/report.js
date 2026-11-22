/* Standalone print-friendly report, made only on explicit operator action. */
(function(root,factory){const node=typeof module!=="undefined"&&module.exports,api=factory(node?require("./core.js"):root.OperatorPlannerCore,node?require("./evidence.js"):root.OperatorPlannerEvidence);if(node)module.exports=api;if(root)root.OperatorPlannerReport=api;})(typeof window!=="undefined"?window:null,function(Core,E){
  "use strict";
  const esc=E.escapeHtml,clone=value=>JSON.parse(JSON.stringify(value));
  const STYLE='body{font:15px/1.5 system-ui,sans-serif;color:#183b47;max-width:1040px;margin:32px auto;padding:0 24px}h1,h2,h3{line-height:1.2}h2{border-bottom:2px solid #0d7474;padding-top:18px;padding-bottom:8px}dl{display:grid;grid-template-columns:minmax(180px,1fr) 2fr;gap:6px 22px}dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;margin:12px 0;font-size:13px}th,td{border:1px solid #bcced1;text-align:left;padding:7px;vertical-align:top}p,li,dd{overflow-wrap:anywhere}.notice{background:#fff7e8;border-left:4px solid #b98625;padding:12px}.source{font-size:13px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px}.report-row{border-top:1px solid #c8d9dc;padding:10px 0}.status{font-weight:600;color:#725525}a{color:#075d77}@media print{body{margin:0;max-width:none;font-size:10pt}h2,h3{break-after:avoid}tr{break-inside:avoid}a{color:inherit}details>summary{display:none}details>*{display:block!important}.report-row{break-inside:avoid}}';
  const number=value=>typeof value==="number"&&Number.isFinite(value)?value.toFixed(3).replace(/\.?0+$/,"")||"0":"Unknown";
  const percent=value=>typeof value==="number"?number(value*100)+"%":"Unknown";
  const link=(url,title)=>/^https?:\/\//i.test(String(url||""))?'<a href="'+esc(url)+'" rel="noopener noreferrer">'+esc(title)+'</a>':esc(title);
  const derivedLabels={annual_it_energy_mwh:"Calculated annual IT electricity (MWh)",annual_facility_energy_mwh:"Calculated annual facility electricity (MWh)",annual_site_water_litres:"Calculated annual on-site water (litres)",average_daily_water_m3:"WUE-derived average daily water (m³/day)"};
  function derived(values){return'<dl>'+Object.entries(values).map(([key,value])=>'<dt>'+esc(derivedLabels[key]||E.humanLabel(key))+'</dt><dd>'+esc(value===null?"Unknown — required assumptions missing":String(value))+'</dd>').join('')+'</dl>';}
  function buildReportData(project,calculation,evidence){
    const actual=Core.calculateProject(project);
    if(!actual.valid)throw new Error("Correct invalid project fields before exporting a report");
    if(evidence.project_id!==project.project_id)throw new Error("Evidence does not belong to this project");
    for(const slot of ["A","B"])if((evidence.cells[slot]?.cell_id??null)!==project.selected_cells[slot])throw new Error("Evidence selections differ from the current project");
    return{schema_version:"site.operator.report.v1",project:clone(project),calculation:actual,evidence:clone(evidence),assessment:"Research scenario and evidence inventory; not an engineering feasibility study, statutory approval or investment recommendation."};
  }
  function renderReport(project,calculation,evidence){
    const data=buildReportData(project,calculation,evidence),calc=data.calculation;
    let html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>Project Requirements and Evidence Report</title><style>'+STYLE+'</style></head><body><main><p>S.I.T.E. Malaysia · Operator Requirements Planner v1.0</p><h1>Project Requirements and Evidence Report</h1><p class="notice">'+esc(data.assessment)+'</p><p>'+(project.fictional?'<strong>Fictional illustrative scenario.</strong> ':'')+'Generated locally from the current project; data is not independently verified or automatically saved.</p>';
    const identity=Object.fromEntries(["name","category","development_type","commissioning_year","preferred_state","description"].map(k=>[k,project.identity[k]]));
    html+='<h2>Project identification and development stage</h2>'+E.renderInputs(identity);
    html+='<h2>Electricity requirements · direct operator inputs</h2>'+E.renderInputs(project.electrical)+'<p>MW is power; MWh is electricity over a period. IT power, facility demand, requested utility connection, operator-stated contracted capacity, renewable generation and emergency backup are distinct. Annual PUE cannot establish peak demand or firm connection capacity. Contracted capacity is an unverified operator statement.</p>';
    html+='<h2>Annual resource scenarios · calculated from stated assumptions</h2>'+derived(calc.values)+'<p>IT MWh = IT MW × 8,760 × utilisation / 100. Facility MWh = IT MWh × PUE. Site water litres = IT MWh × 1,000 × WUE. Average daily m³ = litres / 1,000 / 365. These are illustrative planning scenarios, not predictions of actual performance.</p>';
    html+='<h2>Water requirements · direct operator inputs</h2>'+E.renderInputs(project.water)+'<p>Independently specified average and peak water requirements are retained. WUE-derived water does not overwrite either input or establish peak supply. Reclaimed-water access requires provider verification.</p>';
    html+='<h2>Cooling requirements</h2>'+E.renderInputs(project.cooling)+'<h2>Connectivity requirements</h2>'+E.renderInputs(project.telecom)+'<h2>Land and phased expansion requirements</h2>'+E.renderInputs(project.land)+'<p>A screening cell is not an available parcel, ownership record or evidence of development rights. Future phase power basis must be clarified; phase values are not added to current demand.</p>';
    html+='<h2>Validation, missing information and reconciliation</h2>';
    for(const group of ["errors","warnings","missing"])html+='<h3>'+esc(group)+'</h3><ul>'+calc.validation[group].map(m=>'<li>'+esc(m.path+': '+m.message)+'</li>').join('')+'</ul>';
    html+='<h2>Selected screening cells and source-specific geographical evidence</h2>';
    for(const slot of ["A","B"]){
      const cell=evidence.cells[slot];if(!cell){html+='<h3>Location '+slot+': not selected</h3>';continue;}
      html+='<h3>Location '+slot+' · '+esc(cell.cell_id)+' · '+esc(cell.state)+'</h3>'+E.renderInputs(cell.stored_screening)+'<p>Stored experimental indices and straight-line distances are preserved context, not project suitability or verified utility serviceability.</p><table><thead><tr><th>Flood product</th><th>Valid support (% of cell)</th><th>Mean depth (m, valid support including zeros)</th><th>Positive (% of valid support)</th><th>Unknown area (m²)</th></tr></thead><tbody>';
      for(const f of cell.flood_products){const x=f.phase2b||{};html+='<tr><td>'+esc(f.label)+'</td><td>'+esc(percent(x.valid_fraction_of_cell))+'</td><td>'+esc(number(x.depth_mean_valid_m))+'</td><td>'+esc(percent(x.positive_fraction_of_valid))+'</td><td>'+esc(number(x.unknown_area_m2))+'</td></tr>';}
      html+='</tbody></table><p>Conditional historical modelled findings only. NoData is unknown; modelled zero is not proof of safety. Riverine/coastal products must not be added. Full records and assumption bounds remain below.</p>';
      const context=cell.facility_context;html+='<h3>Existing development context: '+esc(context.state)+'</h3><p>'+esc(context.limitation)+'</p>';
      for(const f of context.records){
        const capacities=f.capacity_observations.map(o=>o.value_mw+' MW ('+o.basis_normalized+'; workbook as of '+o.as_of+(o.publisher_capacity_as_of?'; publisher disclosure '+o.publisher_capacity_as_of:'')+')').join('; ')||'No usable disclosed MW';
        html+='<p><strong>'+esc(f.name_original)+'</strong> · '+esc(f.operator_original)+'<br>'+esc(f.status_original+'; inventory as of '+f.status_date+'; location class '+f.location_class+'; '+f.coordinate_precision_class)+'<br>'+esc(capacities)+'<br>Campus/phase identity: '+esc(f.campus_id||'Unresolved')+' / '+esc(f.phase_id||'Unresolved')+' · '+link(f.source_url,'Original directory source')+'</p>';
        for(const o of f.capacity_observations)if(o.publisher_capacity_source_url)html+='<p class="source">'+link(o.publisher_capacity_source_url,'Publisher-linked capacity disclosure')+'</p>';
      }
    }
    html+='<h2>Requirements-evidence matrix and external verification</h2>';
    for(const row of evidence.matrix)html+='<section class="report-row"><h3>'+esc(row.slot+' · '+row.requirement)+'</h3><p class="status">'+esc(E.EVIDENCE_STATES[row.status]||row.status)+'</p><p>'+esc(row.finding)+'</p><ul>'+row.evidence.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul><p><strong>Required verification</strong></p><ul>'+row.verification.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></section>';
    html+='<h2>Model assumptions and limitations</h2><ul>'+[...calc.assumptions,...evidence.limitations].map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul><h2>Source information, dates and attribution</h2><p>'+esc(evidence.sources.temporal_notice||'Mixed source reference dates are preserved.')+'</p>';
    for(const product of evidence.sources.products||[])html+='<p class="source"><strong>'+esc(product.label||product.product_id)+'</strong> · '+esc(product.model_reference_period?.interpretation||'')+'<br>'+esc(product.licence?.attribution||'')+'<br>'+Object.entries(product.provider_metadata_urls||{}).map(([key,url])=>link(url,key.replace(/_/g,' '))).join(' · ')+'</p>';
    for(const source of evidence.sources.facility_sources||[])html+='<p class="source">'+esc(source.title||source.name||source.source_id||'Directory source')+' · '+esc(source.attribution||source.licence||'See recorded source terms')+' '+link(source.url,'Source')+'</p>';
    html+='<details><summary>Exact project, source records and preserved evidence identity</summary><pre>'+esc(JSON.stringify(data,null,2))+'</pre></details><p class="notice">'+esc(data.assessment)+'</p></main></body></html>';
    return html;
  }
  return{renderReport,buildReportData};
});
