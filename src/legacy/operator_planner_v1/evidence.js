/* Read-only public evidence adapter. Never applies engineering acceptance rules. */
(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.OperatorPlannerEvidence=api;})(typeof window!=="undefined"?window:null,function(){
  "use strict";
  const clone = value => JSON.parse(JSON.stringify(value));
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const STATES={available_descriptive_evidence:"Available descriptive evidence",supported_conditional_finding:"Supported conditional finding",further_verification_required:"Further verification required",missing_evidence:"Missing evidence",conflicting_evidence:"Conflicting evidence",not_evaluable:"Not evaluable"};
  const LIMITATIONS=[
    "Requirements are operator inputs; geographical records are public source observations and proxies, not provider commitments.",
    "No grid headroom, deliverable water, reclaimed-water serviceability, verified fibre routes or available land parcels are supplied.",
    "Annual resource scenarios cannot establish peak demand, a required grid connection, actual consumption or engineering feasibility.",
    "Historical modelled flood zero is not proof of safety; unknown support remains unknown and four source products remain separate.",
    "Facility context is a state-wide directory of source records, not verified campuses inside the selected cell or current regional demand.",
    "No synthetic Decision Logic Sandbox policy, composite suitability score, acceptance threshold or investment recommendation is applied."
  ];
  const SCALARS=["area_km2","rankable","full_cell","score","score_baseline","score_power_priority","score_road_priority","score_population_priority","power_km","road_km","population_2020","population_density_km2","pop_valid_pixels"];
  const display=(value,digits=3)=>typeof value==="number"&&Number.isFinite(value)?value.toFixed(digits).replace(/\.?0+$/,"")||"0":"Unknown";
  const pct=value=>typeof value==="number"?display(value*100)+"%":"Unknown";
  function facilityContext(state,registry){
    const fields=["registry_id","canonical_id","campus_id","facility_id","phase_id","name_original","operator_original","state","locality","status_original","status_normalized","status_date","location_class","location_label","coordinate_precision_class","source_url","source_record_id"];
    const records=(registry.facilities||[]).filter(f=>f.state===state).map(f=>({...Object.fromEntries(fields.map(k=>[k,clone(f[k]??null)])),capacity_observations:clone((registry.capacities||[]).filter(o=>o.registry_id===f.registry_id))}));
    return{scope:"state_wide_source_directory_not_cell_membership",state,source_record_count:records.length,records,limitation:"Approximate locality records are not assigned to this cell. Source capacities are not measured regional demand and are never subtracted from utility capacity."};
  }
  function buildEvidence(project,payload,registry){
    const list=payload.cells||[],lookup=new Map(list.map(c=>[c.cell_id,c]));
    if(lookup.size!==list.length)throw new Error("Duplicate screening-cell identity");
    const selection=project.selected_cells||{};
    if(selection.A&&selection.A===selection.B)throw new Error("Locations A and B must be distinct existing cells");
    const result={schema_version:"site.operator.evidence.v1",project_id:project.project_id,cells:{A:null,B:null},matrix:[],limitations:LIMITATIONS.slice(),sources:{baseline:clone(payload.baseline||{}),grid:clone(payload.grid||{}),geographical_sources:clone(payload.sources||{}),products:clone(payload.products||[]),facility_sources:clone(registry.sources||[]),temporal_notice:payload.temporal_notice??null,phase2b:clone(payload.phase2b||{})},utility_capacity_evaluated:false,policy_consequence_adapter_enabled:false,scientific_values_recalculated:false};
    function add(slot,domain,requirement,values,evidence,status,finding,verification){result.matrix.push({slot,domain,requirement,requirement_value:clone(values),evidence,status,finding,verification});}
    for(const slot of ["A","B"]){
      const id=selection[slot];
      if(!id){add(slot,"location","Select a screening cell",{},[],"not_evaluable","No cell selected; no geographical finding is fabricated.",["Choose an existing Johor or Negeri Sembilan screening cell on the main map or by ID."]);continue;}
      if(!lookup.has(id))throw new Error("Unknown screening-cell ID: "+id);
      const cell=lookup.get(id),context=facilityContext(cell.state,registry);
      const record={cell_id:id,state:cell.state,stored_screening:Object.fromEntries(SCALARS.map(k=>[k,clone(cell[k]??null)])),phase2a:clone(cell.flood||{}),phase2b:clone(cell.exposure||{}),flood_products:[],facility_context:context};result.cells[slot]=record;
      const preference=project.identity?.preferred_state,same=preference?preference===cell.state:null;
      add(slot,"preferred_state","Preferred state",{preferred_state:preference??null},["Preserved cell state: "+cell.state],same?"supported_conditional_finding":same===false?"conflicting_evidence":"available_descriptive_evidence",same?"Cell state matches the stated preference; this compares state identity only.":same===false?"Cell state differs from the stated preference; this is an input preference inconsistency, not site rejection.":"No state preference specified; the cell state is descriptive evidence.",["Confirm actual parcel jurisdiction separately."]);
      add(slot,"electricity","Electricity and utility connection",project.electrical||{},["Frozen qualifying-substation straight-line proximity: "+display(cell.power_km)+" km.","Mapped qualifying infrastructure uses preserved voltage/transmission tags; the map is not a utility supply or serviceability commitment."],"further_verification_required","Infrastructure proximity is described. Available connection capacity, contracted capacity verification and network headroom are unknown.",["Utility connection feasibility, deliverable capacity, connection voltage, redundancy, timing and contractual evidence.","Independently specify peak facility demand; annual PUE cannot establish peak demand or firm connection capacity."]);
      add(slot,"water","Average/peak water supply and reclaimed share",project.water||{},["Flood evidence describes historical modelled hazard/support, not water-network supply.","No verified deliverable supply or reclaimed-water network dataset is supplied."],"missing_evidence","Water supply, peak deliverability, quality and reclaimed-water serviceability are not established.",["Water utility/reclamation provider confirmation of capacity, seasonal reliability, quality, network connection and minimum reclaimed share."]);
      add(slot,"cooling","Cooling system and operating conditions",project.cooling||{},["Cooling category and efficiency assumptions are operator inputs; no site-specific performance or environmental validation is supplied."],"not_evaluable","Cooling category does not establish PUE, WUE or environmental suitability.",["Site-specific engineering, operating envelope, climate/design and provider water-quality evidence."]);
      add(slot,"telecom","Carrier count, fibre diversity and latency",project.telecom||{},["No verified carrier-service or physically diverse provider route dataset is supplied."],"missing_evidence","Carrier availability, route diversity and latency cannot be evaluated from the existing map.",["Telecommunications providers: dated route/service evidence, diversity, latency and redundancy commitments."]);
      add(slot,"land","Land, expansion and phases",project.land||{},["Preserved screening-cell area: "+display(cell.area_km2)+" km².","Cell geometry is regional screening support, not an available development parcel or purchasable land area."],"further_verification_required","Parcel area, ownership, available expansion land and statutory use remain unknown.",["Parcel survey, title/landowner, available contiguous area, access rights and local planning authority evidence."]);
      for(const product of payload.products||[]){
        const productId=product.product_id,support=record.phase2a[productId]??null,exposure=record.phase2b[productId]??null,hasSupport=!!(exposure&&typeof exposure.valid_area_m2==="number"&&exposure.valid_area_m2>0);
        record.flood_products.push({product_id:productId,label:product.label||productId,source:clone(product),phase2a:clone(support),phase2b:clone(exposure)});
        const info=exposure?["Coverage: "+exposure.coverage_state+"; valid support "+pct(exposure.valid_fraction_of_cell)+" of cell.","Mean depth over valid support (including modelled zeros): "+display(exposure.depth_mean_valid_m)+" m.","Positive depth occupies "+pct(exposure.positive_fraction_of_valid)+" of valid support; unknown area "+display(exposure.unknown_area_m2)+" m²."]:[];
        add(slot,"flood",(product.label||productId)+" historical modelled flood context",{project_flood_acceptance_rule:null},info,hasSupport?"supported_conditional_finding":"not_evaluable",hasSupport?"Conditional historical modelled exposure only; valid zero is not proof of flood safety and no regulatory/engineering clearance rule is applied.":"No valid source support is available for conditional exposure; unknown is not zero or flood safety.",["Local/site-level flood information and appropriately qualified engineering assessment; define an independently justified project-specific criterion separately."]);
      }
      add(slot,"development_context","Existing documented development in the wider region",{},[context.source_record_count+" state-wide facility-directory source rows; grouped campuses/phases may overlap.",context.limitation],"available_descriptive_evidence","Development activity is contextual evidence, not a regional consumption total or utility loading/headroom finding.",["Resolve physical campus/phase identities, dates and actual demand with operators before any cumulative-demand study."]);
      add(slot,"regulatory","Planning and regulatory applicability",{},["No project-specific parcel, zoning, permit or current agency determination is supplied."],"missing_evidence","No legal compliance, planning approval or regulatory applicability verdict is issued.",["Current authoritative planning, land, environmental and agency evidence for the actual project location."]);
    }
    return result;
  }
  function renderMatrix(evidence){
    let html='<p class="planner-evidence-note">Inputs describe your proposal. Source observations describe the available geographical evidence. No infrastructure requirement is automatically accepted or rejected.</p>';
    for(const slot of ["A","B"]){
      const cell=evidence.cells[slot];
      html+='<section class="planner-evidence-location"><h3>Location '+slot+(cell?' · '+esc(cell.cell_id)+' · '+esc(cell.state):' · not selected')+'</h3>';
      for(const row of evidence.matrix.filter(r=>r.slot===slot))html+='<details class="planner-evidence-row"><summary><span>'+esc(row.requirement)+'</span><span class="planner-status planner-status-'+esc(row.status)+'">'+esc(STATES[row.status]||row.status)+'</span></summary><div><p><strong>Requirement inputs:</strong></p>'+renderInputs(row.requirement_value)+'<p><strong>Available evidence</strong></p><ul>'+row.evidence.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p>'+esc(row.finding)+'</p><p><strong>Required verification</strong></p><ul>'+row.verification.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div></details>';
      html+='</section>';
    }
    return html+'<p class="planner-evidence-note">No policy-consequence adapter is enabled. The fictional Decision Logic Sandbox is not applied to these cells.</p>';
  }
  function humanLabel(key){const overrides={annual_wue_l_per_kwh:"Annual WUE (L/kWh of IT electricity)",average_daily_demand_m3:"Planned average water (m³/day)",peak_daily_supply_m3:"Required peak water (m³/day)",annual_average_utilisation_pct:"Annual-average IT utilisation (%)",annual_pue:"Assumed annual PUE",project_flood_acceptance_rule:"Project-specific flood acceptance rule"};return overrides[key]||key.replace(/_mw$/," (MW)").replace(/_mwh$/," (MWh/year)").replace(/_pct$/," (%)").replace(/_kv$/," (kV)").replace(/_ha$/," (ha)").replace(/_/g," ");}
  function renderInputs(values){
    const entries=Object.entries(values||{});
    if(!entries.length)return'<p>Not separately specified.</p>';
    const val=v=>v===null||v===""?"Not specified":typeof v==="boolean"?v?"Yes":"No":typeof v==="object"?Array.isArray(v)?v.length?v.map(x=>typeof x==="object"?Object.entries(x).map(([k,y])=>humanLabel(k)+": "+(y??"Not specified")).join("; "):String(x)).join(" · "):"Not specified":Object.entries(v).map(([k,x])=>humanLabel(k)+": "+(x??"Not specified")).join("; "):String(v);
    const terms={enterprise_private:"Enterprise / private",ai_hpc:"AI / HPC",new_development:"New development",potable_utility:"Potable utility supply",onsite_treated:"On-site treated water",undecided:"Undecided",unspecified:"Unspecified",colocation:"Colocation",hyperscale:"Hyperscale",edge:"Edge",other:"Other",expansion:"Expansion",air:"Air cooling",evaporative:"Evaporative cooling",liquid:"Liquid cooling",hybrid:"Hybrid systems",reclaimed:"Reclaimed water",mixed:"Mixed supply"};
    const readable=(k,v)=>["category","development_type","system_type","preferred_sources"].includes(k)?Array.isArray(v)?v.length?v.map(x=>terms[x]||x).join(" · "):"Not specified":terms[v]||val(v):val(v);
    return'<dl class="planner-requirement-inputs">'+entries.map(([k,v])=>'<dt>'+esc(humanLabel(k))+'</dt><dd>'+esc(readable(k,v))+'</dd>').join('')+'</dl>';
  }
  return{EVIDENCE_STATES:STATES,LIMITATIONS,buildEvidence,facilityContext,renderMatrix,renderInputs,humanLabel,escapeHtml:esc};
});
