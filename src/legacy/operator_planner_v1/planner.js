/* Operator requirements editing and in-memory project workspace. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.OperatorPlanner=api;
  if(typeof document!=="undefined"){
    try{root.OperatorPlannerApp=api.boot(document,root.OperatorPlannerCore,root.OperatorPlannerEvidence,root.OperatorPlannerReport,root.SiteExplorerV4App,root.FacilityRegistryApp);}
    catch(error){const e=document.getElementById("planner-status");if(e){e.textContent="Planner could not initialise: "+error.message;e.classList.add("is-error");}}
  }
})(typeof window!=="undefined"?window:null,function(){
  "use strict";
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const CATEGORY=[["unspecified","Unspecified"],["hyperscale","Hyperscale"],["colocation","Colocation"],["enterprise_private","Enterprise / private"],["edge","Edge"],["ai_hpc","AI / HPC"],["other","Other"]];
  const DEVELOPMENT=[["unspecified","Unspecified"],["new_development","New development"],["expansion","Expansion"]];
  const COOLING=[["undecided","Undecided"],["air","Air cooling"],["evaporative","Evaporative cooling"],["liquid","Liquid cooling"],["hybrid","Hybrid systems"]];
  const SOURCES=[["potable_utility","Potable utility supply"],["reclaimed","Reclaimed water"],["onsite_treated","On-site treated water"],["mixed","Mixed supply"],["undecided","Undecided"]];
  const STATES=["Johor","Negeri Sembilan","Selangor","Kuala Lumpur","Putrajaya","Melaka","Penang","Perak","Kedah","Perlis","Kelantan","Terengganu","Pahang","Sabah","Sarawak","Labuan"];
  const FIELDS={
    identity:[
      ["name","Project name","text",null,"wide"],["category","Project category","select",CATEGORY],
      ["development_type","Development type","select",DEVELOPMENT],["commissioning_year","Proposed commissioning year","number"],
      ["preferred_state","Preferred state","select",[["","No preference / unknown"],...STATES.map(s=>[s,s])]],
      ["description","Project description (optional)","textarea",null,"wide"]
    ],
    electrical:[
      ["it_design_load_mw","IT design load · MW","number",null,"","Design power for IT equipment; not total facility power."],
      ["peak_facility_demand_mw","Peak facility electricity demand · MW","number",null,"","Leave blank if unknown. Annual PUE does not establish peak demand."],
      ["requested_grid_connection_mw","Requested grid connection · MW","number"],
      ["contracted_utility_capacity_mw","Contracted utility capacity · MW (if known)","number",null,"","Operator input only; not independently verified utility capacity."],
      ["redundancy_preference","Electrical redundancy preference","text"],["preferred_connection_voltage_kv","Preferred connection voltage · kV","number"],
      ["annual_average_utilisation_pct","Annual-average IT load utilisation · %","number",null,"","0–100% of IT design load, averaged over the year."],
      ["annual_pue","Assumed annual PUE","number",null,"","Annual facility electricity / annual IT electricity; minimum 1."],
      ["onsite_renewable_capacity_mw","On-site renewable nameplate · MW","number"],
      ["onsite_renewable_annual_mwh","Expected annual on-site renewable production · MWh","number"],
      ["backup_generation_capacity_mw","Emergency backup generation · MW","number",null,"wide","Renewables and emergency backup are not treated as firm grid supply."]
    ],
    water:[
      ["average_daily_demand_m3","Planned average water demand · m³/day","number",null,"","Independent operator requirement; kept separate from the WUE calculation."],
      ["peak_daily_supply_m3","Required peak water supply · m³/day","number",null,"","Leave unknown if no independent peak requirement is available."],
      ["annual_wue_l_per_kwh","Assumed annual WUE · L/kWh IT","number"],
      ["minimum_reclaimed_share_pct","Minimum reclaimed-water share · %","number"],
      ["preferred_sources","Preferred water sources","sources",SOURCES,"wide"],
      ["cooling_water_quality","Cooling-water quality requirements (optional)","textarea",null,"wide"],
      ["supply_redundancy","Water supply redundancy (optional)","text",null,"wide"]
    ],
    cooling:[
      ["system_type","Cooling system type","select",COOLING],
      ["operating_conditions","Expected operating conditions","textarea",null,"wide"],
      ["redundancy_requirements","Cooling redundancy requirements","text",null,"wide"],
      ["efficiency_assumptions","Optional efficiency assumptions","textarea",null,"wide"]
    ],
    telecom:[
      ["minimum_carrier_count","Minimum carrier count","number"],
      ["route_diversity_requirements","Fibre route diversity requirements","textarea",null,"wide"],
      ["latency_requirement_ms","Latency requirement · ms","number"],
      ["redundancy_preference","Connectivity redundancy preference","text",null,"wide"]
    ],
    land:[
      ["required_area_ha","Required land area · hectares","number"],
      ["expansion_area_ha","Additional future expansion area · hectares","number"],
      ["phase_count","Development phase count","number",null,"wide"]
    ]
  };
  const NUMERIC_PATHS=new Set(Object.entries(FIELDS).flatMap(([group,rows])=>rows.filter(r=>r[2]==="number").map(r=>group+"."+r[0])));
  function fieldValue(value){
    if(value==="")return null;
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())&&Number.isFinite(Number(value))?Number(value):value;
  }
  function getPath(p,path){return path.split(".").reduce((v,k)=>v==null?undefined:v[k],p);}
  function setPath(p,path,value){const keys=path.split(".");let ref=p;for(const key of keys.slice(0,-1))ref=ref[key];ref[keys[keys.length-1]]=value;}
  const normalizedPath=path=>String(path||"").replace(/^\$\./,"").replace(/\[(\d+)\]/g,".$1");
  function fieldLabel(path){
    path=normalizedPath(path);const phase=path.match(/^land\.phases\.(\d+)\.(.+)$/);
    if(phase)return "Phase "+(Number(phase[1])+1)+" · "+({name:"Phase label",future_power_demand_mw:"Future power requirement · MW",commissioning_year:"Expected commissioning year"}[phase[2]]||phase[2]);
    const [group,key]=path.split("."),row=FIELDS[group]?.find(r=>r[0]===key);
    return row?row[1]:path.replace(/_/g," ").replace(/\./g," · ");
  }
  function fieldHtml(group,row,p){
    const [key,label,type,options,width,help]=row,path=group+"."+key,id="planner-field-"+path.replace(/\./g,"-");
    const value=getPath(p,path),common=' id="'+esc(id)+'" data-planner-path="'+esc(path)+'"';
    let input;
    if(type==="select")input='<select'+common+'>'+options.map(([v,text])=>'<option value="'+esc(v)+'"'+(value===v?' selected':'')+'>'+esc(text)+'</option>').join("")+(!options.some(([v])=>v===value)&&value!=null?'<option value="'+esc(value)+'" selected>Imported value: '+esc(value)+'</option>':'')+'</select>';
    else if(type==="sources")return '<fieldset class="planner-field wide planner-source-checks"><legend>'+esc(label)+'</legend>'+options.map(([v,text])=>'<label><input type="checkbox" data-planner-source="'+esc(v)+'"'+((value||[]).includes(v)?' checked':'')+'> '+esc(text)+'</label>').join("")+'</fieldset>';
    else if(type==="textarea")input='<textarea'+common+' rows="3" maxlength="4000">'+esc(value)+'</textarea>';
    else input='<input'+common+' type="text"'+(type==="number"?' inputmode="decimal" autocomplete="off"':' maxlength="500"')+' value="'+esc(value)+'">';
    return '<label class="planner-field '+esc(width||"")+'" for="'+esc(id)+'"><span>'+esc(label)+'</span>'+input+(help?'<small>'+esc(help)+'</small>':'')+'</label>';
  }
  function boot(document,C,E,R,explorer,registry){
    if(!C||!E||!R||!explorer||!registry)throw new Error("Planner core or preserved map/evidence integration is unavailable");
    const byId=id=>document.getElementById(id),view=document.defaultView;
    const comparison=JSON.parse(byId("site-evidence-data").textContent),publicRegistry=registry.data;
    const cells=new Map(comparison.cells.map(c=>[c.cell_id,c]));
    const demos=JSON.parse(byId("operator-planner-demos").textContent);
    let projects=[],activeId=null,activeTab="planner",restoring=false,sequence=0;
    const queries={A:"",B:""};
    function uid(){sequence++;return view.crypto?.randomUUID?view.crypto.randomUUID():"project-"+Date.now().toString(36)+"-"+sequence;}
    const current=()=>projects.find(p=>p.project_id===activeId)||null;
    function status(message,error){byId("planner-status").textContent=message;byId("planner-status").className="planner-status "+(error?"is-error":"is-success");}
    function showTab(name){
      activeTab=name;
      byId("operator-planner-panel").hidden=name!=="planner";
      byId("registry-panel").hidden=name!=="registry";
      byId("preserved-comparison").hidden=name!=="comparison";
      for(const [key,id] of [["planner","operator-planner-tab"],["registry","registry-tab"],["comparison","comparison-tab"]])byId(id).setAttribute("aria-selected",String(name===key));
      byId("comparison-panel").setAttribute("aria-labelledby",name==="planner"?"operator-planner-title":name==="registry"?"registry-title":"comparison-title");
      if(byId("comparison-panel").hidden)byId("panel-toggle").click();
      explorer.map.invalidateSize({animate:false});
    }
    byId("operator-planner-tab").addEventListener("click",()=>showTab("planner"));
    byId("registry-tab").addEventListener("click",()=>showTab("registry"));
    byId("comparison-tab").addEventListener("click",()=>showTab("comparison"));
    // Keep the original registry API useful while coordinating the third panel.
    const registryTab=registry.tab;
    registry.tab=function(name){registryTab(name);showTab(name);};
    byId("facility-show-register").addEventListener("click",()=>showTab("registry"));
    byId("facility-map-state").addEventListener("change",()=>showTab("registry"));
    document.addEventListener("click",event=>{if(event.target.closest("[data-open-facility]"))showTab("registry");});
    explorer.map.on("popupopen",event=>{const text=String(event.popup.getContent()||"");if(text.includes('class="facility-popup"'))showTab("registry");});
    function validation(p){
      return C.calculateProject(p,[...cells.keys()]).validation;
    }
    function selectedCells(){const s=explorer.controller.getState();return {A:s.A||null,B:s.B||null};}
    function restoreCells(project){
      restoring=true;
      try{explorer.controller.clearAll();for(const slot of ["A","B"])if(project?.selected_cells?.[slot])explorer.controller.assign(slot,project.selected_cells[slot]);}
      finally{restoring=false;}
    }
    for(const method of ["assign","clear","clearAll"]){
      const original=explorer.controller[method];
      explorer.controller[method]=function(){
        const previousTab=activeTab;
        const result=original.apply(explorer.controller,arguments);
        if(!restoring){const p=current();if(p){p.selected_cells=selectedCells();renderOutputs();renderSelectors();}showTab(previousTab==="planner"&&p?"planner":"comparison");}
        return result;
      };
    }
    function renderProjects(){
      byId("planner-project-switch").hidden=!projects.length;
      byId("planner-start").hidden=projects.length>0;
      byId("planner-editor").hidden=!current();
      byId("planner-export").disabled=!current();
      byId("planner-scenario").innerHTML=projects.map((p,i)=>'<option value="'+esc(p.project_id)+'"'+(p.project_id===activeId?' selected':'')+'>'+esc(p.identity.name||"Untitled project "+(i+1))+(p.fictional?' · fictional':'')+'</option>').join("");
    }
    function renderFields(){
      const p=current();if(!p)return;
      for(const [group,rows]of Object.entries(FIELDS))byId("planner-fields-"+group).innerHTML=rows.map(row=>fieldHtml(group,row,p)).join("");
      byId("planner-phases").innerHTML=(p.land.phases||[]).map((phase,i)=>'<section class="planner-phase"><h4>Phase '+(i+1)+'</h4><div class="planner-fields">'+[
        ["name","Phase label","text",null,"wide"],
        ["future_power_demand_mw","Future power requirement · MW","number",null,"","A separate phase requirement; not added to current annual energy."],
        ["commissioning_year","Expected commissioning year","number"]
      ].map(row=>fieldHtml("land.phases."+i,row,p)).join("")+'</div><button type="button" data-remove-phase="'+i+'">Remove phase</button></section>').join("");
    }
    function renderSelectors(){
      const p=current();if(!p)return;
      byId("planner-cell-selectors").innerHTML=["A","B"].map(slot=>{
        const selected=p.selected_cells[slot],query=queries[slot].toLowerCase();
        const matches=comparison.cells.filter(c=>(c.cell_id+" "+c.state).toLowerCase().includes(query));
        if(selected&&!matches.some(c=>c.cell_id===selected))matches.unshift(cells.get(selected));
        return '<div class="planner-location-card"><h3>Location '+slot+'</h3><label for="planner-cell-search-'+slot+'">Find cell ID or state<input id="planner-cell-search-'+slot+'" data-cell-search="'+slot+'" type="search" value="'+esc(queries[slot])+'" autocomplete="off"></label><label for="planner-cell-'+slot+'">Screening cell<select id="planner-cell-'+slot+'" data-cell-slot="'+slot+'"><option value="">No cell selected</option>'+matches.filter(Boolean).map(c=>'<option value="'+esc(c.cell_id)+'"'+(selected===c.cell_id?' selected':'')+'>'+esc(c.cell_id+" · "+c.state)+'</option>').join("")+'</select></label><p class="planner-cell-selected">'+esc(selected||"No cell selected")+'</p><button type="button" data-map-slot="'+slot+'">Map clicks select '+slot+'</button></div>';
      }).join("");
    }
    function renderValidation(result,p){
      const htmlIssues=(items,cls)=>'<ul class="'+cls+'">'+items.map((x,i)=>'<li'+(cls==="planner-errors"?' id="planner-error-'+i+'"':'')+'>'+esc(typeof x==="string"?x:(x.path?fieldLabel(x.path)+": ":"")+(x.message||x.code||"Review input"))+'</li>').join("")+'</ul>';
      let html=p.fictional?'<p class="planner-fictional">Fictional illustrative scenario. All project values are assumptions, not measured facility observations.</p>':"";
      if(result.errors?.length)html+='<h3>Inputs to correct</h3>'+htmlIssues(result.errors,"planner-errors");
      if(result.warnings?.length)html+='<h3>Assumptions to review</h3>'+htmlIssues(result.warnings,"planner-warnings");
      if(result.missing?.length)html+='<p class="planner-missing">Missing information: '+esc(result.missing.map(x=>typeof x==="string"?x:fieldLabel(x.path)||x.message||"Unspecified").join("; "))+'</p>';
      byId("planner-validation").innerHTML=html;
      for(const e of byId("planner-form").querySelectorAll("[data-planner-path]")){const index=(result.errors||[]).findIndex(x=>normalizedPath(x.path)===e.dataset.plannerPath);e.setAttribute("aria-invalid",String(index>=0));if(index>=0)e.setAttribute("aria-describedby","planner-error-"+index);else e.removeAttribute("aria-describedby");}
    }
    function resultValue(value,unit){return typeof value==="number"&&Number.isFinite(value)?value.toLocaleString("en-GB",{maximumFractionDigits:2})+" "+unit:"Unknown";}
    function renderOutputs(){
      const p=current();if(!p)return;
      const calculation=C.calculateProject(p,[...cells.keys()]),valid=calculation.validation,values=calculation.values||{};
      renderValidation(valid,p);
      byId("planner-calculation-results").innerHTML='<div class="planner-result-grid">'+[
        ["annual_it_energy_mwh","Annual IT electricity","MWh/year"],
        ["annual_facility_energy_mwh","Annual facility electricity","MWh/year"],
        ["annual_site_water_litres","Annual on-site water","L/year"],
        ["average_daily_water_m3","WUE-derived average daily water","m³/day"]
      ].map(([key,label,unit])=>'<div class="planner-result"><strong>'+esc(resultValue(valid.valid?values[key]:null,unit))+'</strong><span>'+esc(label)+' · derived scenario</span></div>').join("")+'</div><p class="planner-explicit-values">Direct operator input: peak facility demand <strong>'+esc(resultValue(p.electrical.peak_facility_demand_mw,"MW"))+'</strong>; requested grid connection <strong>'+esc(resultValue(p.electrical.requested_grid_connection_mw,"MW"))+'</strong>; peak water supply <strong>'+esc(resultValue(p.water.peak_daily_supply_m3,"m³/day"))+'</strong>. Unknown values remain unknown; no peak is inferred.</p>';
      const invalidCells=(valid.errors||[]).some(x=>String(x.path).includes("selected_cells"));
      byId("planner-evidence").innerHTML=invalidCells?'<p class="planner-empty">Correct the selected screening-cell identities before evaluating geographical evidence.</p>':E.renderMatrix(E.buildEvidence(p,comparison,publicRegistry));
      const comparisons=projects.map(q=>({project:q,calculation:C.calculateProject(q)}));
      const compareRows=[
        ["IT design load · MW",q=>q.project.electrical.it_design_load_mw],
        ["Annual-average utilisation · %",q=>q.project.electrical.annual_average_utilisation_pct],
        ["Assumed annual PUE",q=>q.project.electrical.annual_pue],
        ["Peak facility demand · MW",q=>q.project.electrical.peak_facility_demand_mw],
        ["Requested grid connection · MW",q=>q.project.electrical.requested_grid_connection_mw],
        ["Annual IT electricity · MWh",q=>q.calculation.values?.annual_it_energy_mwh],
        ["Annual facility electricity · MWh",q=>q.calculation.values?.annual_facility_energy_mwh],
        ["Annual WUE · L/kWh IT",q=>q.project.water.annual_wue_l_per_kwh],
        ["Planned average water · m³/day",q=>q.project.water.average_daily_demand_m3],
        ["Peak water supply · m³/day",q=>q.project.water.peak_daily_supply_m3],
        ["WUE-derived average daily water · m³/day",q=>q.calculation.values?.average_daily_water_m3],
        ["Required land · hectares",q=>q.project.land.required_area_ha],
        ["Additional expansion land · hectares",q=>q.project.land.expansion_area_ha]
      ];
      compareRows.push(
        ["Renewable nameplate · MW",q=>q.project.electrical.onsite_renewable_capacity_mw],
        ["Annual on-site renewable production · MWh",q=>q.project.electrical.onsite_renewable_annual_mwh],
        ["Emergency backup capacity · MW",q=>q.project.electrical.backup_generation_capacity_mw],
        ["Minimum reclaimed-water share · %",q=>q.project.water.minimum_reclaimed_share_pct],
        ["Water source preferences",q=>(q.project.water.preferred_sources||[]).map(x=>SOURCES.find(s=>s[0]===x)?.[1]||x).join("; "),"text"],
        ["Cooling system",q=>COOLING.find(x=>x[0]===q.project.cooling.system_type)?.[1]||q.project.cooling.system_type,"text"],
        ["Minimum carrier count",q=>q.project.telecom.minimum_carrier_count],
        ["Route diversity requirements",q=>q.project.telecom.route_diversity_requirements,"text"],
        ["Latency requirement · ms",q=>q.project.telecom.latency_requirement_ms],
        ["Development phase count",q=>q.project.land.phase_count],
        ["Phase power and commissioning inputs",q=>(q.project.land.phases||[]).map((p,i)=>(p.name||"Phase "+(i+1))+": "+(p.future_power_demand_mw??"Unknown")+" MW; year "+(p.commissioning_year??"Unknown")).join(" · "),"text"]
      );
      byId("planner-comparison-results").innerHTML='<p>Side-by-side requirements and assumptions. These scenarios are not ranked by attractiveness. Unknown or invalid assumptions do not become zero.</p><div class="planner-table-scroll" tabindex="0" role="region" aria-label="Scenario requirements comparison"><table class="planner-comparison-table"><thead><tr><th scope="col">Requirement / scenario</th>'+comparisons.map(q=>'<th scope="col">'+esc(q.project.identity.name||"Untitled project")+(q.project.fictional?' · fictional':'')+'</th>').join("")+'</tr></thead><tbody>'+compareRows.map(([label,get,type])=>'<tr><th scope="row">'+esc(label)+'</th>'+comparisons.map(q=>{const v=get(q);return '<td>'+esc(type==="text"?(v||"Not specified"):typeof v==="number"&&Number.isFinite(v)?v.toLocaleString("en-GB",{maximumFractionDigits:2}):v==null?"Unknown":"Invalid input; review")+'</td>';}).join("")+'</tr>').join("")+'</tbody></table></div>';
      for(const id of ["planner-preview-report","planner-download-report","planner-print-report","planner-export-report-json"])if(byId(id))byId(id).disabled=!valid.valid;
      byId("planner-report-preview").hidden=true;
      byId("planner-report-preview").innerHTML="";
    }
    function render(){renderProjects();if(current()){renderFields();renderSelectors();renderOutputs();}}
    function createProject(project){
      if(projects.length>=20)throw new Error("This local prototype supports up to 20 independent scenarios. Export or delete one before adding another.");
      const p=project?clone(project):C.blankProject(uid());p.project_id=uid();projects.push(p);activeId=p.project_id;restoreCells(p);render();showTab("planner");status(p.fictional?"Fictional scenario loaded. Revise its assumptions independently.":"Blank project created. Unknown resource inputs remain blank.");return clone(p);
    }
    function selectProject(id){
      const p=projects.find(q=>q.project_id===id);if(!p)throw new Error("Project scenario was not found.");activeId=id;restoreCells(p);render();showTab("planner");status("Selected "+(p.identity.name||"untitled project")+". Its inputs and A/B cells are independent.");return clone(p);
    }
    function updateProject(id,project){
      const index=projects.findIndex(p=>p.project_id===id);if(index<0)throw new Error("Project scenario was not found.");
      const p=clone(project);p.project_id=id;projects[index]=p;if(id===activeId){restoreCells(p);render();showTab("planner");}return clone(p);
    }
    function duplicateProject(id=activeId){
      const p=projects.find(q=>q.project_id===id);if(!p)throw new Error("Choose a project to duplicate.");
      const copy=clone(p);copy.identity.name=(copy.identity.name||"Untitled project")+" — copy";return createProject(copy);
    }
    function deleteProject(id=activeId){
      const index=projects.findIndex(p=>p.project_id===id);if(index<0)return false;
      projects.splice(index,1);if(activeId===id){activeId=projects[Math.min(index,projects.length-1)]?.project_id||null;restoreCells(current());}
      render();showTab("planner");status("Project deleted from browser memory.");return true;
    }
    function clearProject(){
      if(!current())return;const id=activeId;projects[projects.findIndex(p=>p.project_id===id)]=C.blankProject(id);queries.A="";queries.B="";restoreCells(current());render();showTab("planner");status("Project inputs cleared. No defaults were imposed.");
    }
    function loadDemos(){
      if(projects.length+3>20)throw new Error("Export or delete scenarios before loading three more examples.");
      const list=Array.isArray(demos)?demos:demos.projects||demos.scenarios||[];
      if(list.length<3)throw new Error("Three fictional demonstration scenarios are unavailable.");
      const ids=[];for(const p of list.slice(0,3))ids.push(createProject(p).project_id);selectProject(ids[0]);status("Three fictional scenarios loaded. All values are editable assumptions.");return ids;
    }
    function exportProject(id=activeId){const p=projects.find(q=>q.project_id===id);if(!p)throw new Error("Choose a project to export.");const result=validation(p);if(!result.valid)throw new Error("Correct invalid inputs before exporting this project.");return C.exportProject(p);}
    function importProject(text){const parsed=C.parseProject(text),p=parsed.project||parsed;const v=validation(p);if(!v.valid)throw new Error((v.errors||[]).map(e=>(e.path?e.path+": ":"")+e.message).join("; "));return createProject(p);}
    function reportData(){const p=current();if(!p)throw new Error("Create a project first.");const v=validation(p);if(!v.valid)throw new Error("Correct invalid inputs before generating the report.");return R.buildReportData(p,C.calculateProject(p,[...cells.keys()]),E.buildEvidence(p,comparison,publicRegistry));}
    function reportHtml(){const report=reportData();return R.renderReport(report.project,report.calculation,report.evidence);}
    function fileName(extension){return (current()?.identity.name||"site-operator-project").replace(/[^a-zA-Z0-9_-]+/g,"-").slice(0,80)+extension;}
    function download(contents,type,name){const url=view.URL.createObjectURL(new Blob([contents],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();view.setTimeout(()=>view.URL.revokeObjectURL(url),1000);}
    function previewReport(print){
      const html=reportHtml(),holder=byId("planner-report-preview");holder.innerHTML="";holder.hidden=false;
      const frame=document.createElement("iframe");frame.className="planner-report-frame";frame.title="Project Requirements and Evidence Report preview";frame.setAttribute("sandbox","allow-same-origin allow-modals");
      frame.addEventListener("load",()=>{if(print){frame.contentWindow.focus();frame.contentWindow.print();}},{once:true});
      frame.srcdoc=html;holder.appendChild(frame);holder.scrollIntoView({block:"start"});return html;
    }
    function safe(fn){return function(...args){try{return fn(...args);}catch(error){status(error.message,true);return null;}};}
    byId("planner-create").addEventListener("click",safe(()=>createProject()));
    byId("planner-new").addEventListener("click",safe(()=>createProject()));
    byId("planner-load-demos").addEventListener("click",safe(loadDemos));
    byId("planner-duplicate").addEventListener("click",safe(()=>duplicateProject()));
    byId("planner-delete").addEventListener("click",safe(()=>deleteProject()));
    byId("planner-clear").addEventListener("click",safe(clearProject));
    byId("planner-scenario").addEventListener("change",safe(event=>selectProject(event.target.value)));
    byId("planner-import").addEventListener("click",()=>byId("planner-import-file").click());
    byId("planner-import-file").addEventListener("change",async event=>{
      const file=event.target.files[0];if(!file)return;
      try{if(file.size>100*1024)throw new Error("Project JSON exceeds the 100 KiB import limit.");importProject(await file.text());status("Project imported into browser memory. It has not been saved or sent elsewhere.");}
      catch(error){status("Import rejected: "+error.message,true);}finally{event.target.value="";}
    });
    byId("planner-export").addEventListener("click",safe(()=>{download(exportProject(),"application/json",fileName(".json"));status("Project JSON exported explicitly. Browser memory remains the active workspace.");}));
    byId("planner-preview-report").addEventListener("click",safe(()=>previewReport(false)));
    byId("planner-download-report").addEventListener("click",safe(()=>{download(reportHtml(),"text/html;charset=utf-8",fileName("-evidence-report.html"));status("Print-friendly evidence report downloaded.");}));
    byId("planner-print-report").addEventListener("click",safe(()=>previewReport(true)));
    const reportJSON=document.createElement("button");reportJSON.id="planner-export-report-json";reportJSON.type="button";reportJSON.textContent="Export evidence report JSON";byId("planner-download-report").after(reportJSON);
    reportJSON.addEventListener("click",safe(()=>{download(JSON.stringify(reportData(),null,2)+"\n","application/json",fileName("-evidence-report.json"));status("Project and selected evidence exported explicitly as report JSON.");}));
    byId("planner-form").addEventListener("submit",event=>event.preventDefault());
    byId("planner-form").addEventListener("input",event=>{
      const p=current(),path=event.target.dataset.plannerPath;if(!p||!path)return;
      const numeric=NUMERIC_PATHS.has(path)||/^land\.phases\.\d+\.(future_power_demand_mw|commissioning_year)$/.test(path);
      setPath(p,path,numeric?fieldValue(event.target.value):event.target.value);renderProjects();renderOutputs();
    });
    byId("planner-form").addEventListener("change",event=>{
      const p=current();if(!p)return;
      if(event.target.dataset.plannerSource){p.water.preferred_sources=[...byId("planner-form").querySelectorAll("[data-planner-source]:checked")].map(e=>e.dataset.plannerSource);renderOutputs();}
      else if(event.target.tagName==="SELECT"&&event.target.dataset.plannerPath){setPath(p,event.target.dataset.plannerPath,event.target.value);renderOutputs();}
    });
    byId("planner-add-phase").addEventListener("click",safe(()=>{const p=current();if(p.land.phases.length>=100)throw new Error("Up to 100 phases can be described in one local scenario.");p.land.phases.push({name:"",future_power_demand_mw:null,commissioning_year:null});renderFields();byId("planner-section-land").open=true;renderOutputs();}));
    byId("planner-form").addEventListener("click",event=>{const b=event.target.closest("[data-remove-phase]");if(b){current().land.phases.splice(Number(b.dataset.removePhase),1);renderFields();byId("planner-section-land").open=true;renderOutputs();}});
    byId("planner-cell-selectors").addEventListener("input",event=>{
      const slot=event.target.dataset.cellSearch;if(!slot)return;queries[slot]=event.target.value;
      const select=byId("planner-cell-"+slot),p=current(),selected=p.selected_cells[slot],query=queries[slot].toLowerCase();
      const matches=comparison.cells.filter(c=>(c.cell_id+" "+c.state).toLowerCase().includes(query));
      if(selected&&!matches.some(c=>c.cell_id===selected))matches.unshift(cells.get(selected));
      select.innerHTML='<option value="">No cell selected</option>'+matches.filter(Boolean).map(c=>'<option value="'+esc(c.cell_id)+'"'+(selected===c.cell_id?' selected':'')+'>'+esc(c.cell_id+" · "+c.state)+'</option>').join("");
    });
    byId("planner-cell-selectors").addEventListener("change",safe(event=>{const slot=event.target.dataset.cellSlot;if(!slot)return;try{if(event.target.value)explorer.controller.assign(slot,event.target.value);else explorer.controller.clear(slot);status("Location "+slot+" updated in the shared map and this project.");}catch(error){renderSelectors();throw error;}}));
    byId("planner-cell-selectors").addEventListener("click",event=>{const b=event.target.closest("[data-map-slot]");if(b){explorer.controller.setActiveSlot(b.dataset.mapSlot);status("Map clicks now select Location "+b.dataset.mapSlot+" for the active project.");}});
    for(const button of document.querySelectorAll("[data-planner-section]"))button.addEventListener("click",()=>{const group=button.dataset.plannerSection,ids=group==="other"?["cooling","telecom","land"]:[group];for(const id of ids)byId("planner-section-"+id).open=true;byId("planner-section-"+ids[0]).scrollIntoView({block:"start"});byId("planner-section-"+ids[0]).querySelector("summary").focus();});
    render();showTab("planner");
    return {getProjects:()=>clone(projects),getActiveProject:()=>clone(current()),getActiveId:()=>activeId,getTab:()=>activeTab,createProject,selectProject,updateProject,duplicateProject,deleteProject,clearProject,loadDemos,render,showTab,importProject,exportProject,reportData,reportHtml,previewReport,compareScenarios:()=>C.compareScenarios(clone(projects)),getEvidence:()=>current()?E.buildEvidence(current(),comparison,publicRegistry):null,getCalculation:()=>current()?C.calculateProject(current(),[...cells.keys()]):null};
  }
  return {FIELDS,escapeHtml:esc,fieldValue,getPath,setPath,fieldLabel,fieldHtml,boot};
});
