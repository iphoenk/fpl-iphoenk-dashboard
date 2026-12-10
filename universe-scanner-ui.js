// BARATAYUDA X — Universe Scanner wiring. Real FPL data only: OUR15/Starting XI
// from the connected team's actual picks, eligible universe from live bootstrap
// availability, last-three-GW evidence from the real official element-summary
// history endpoint. No mock/sample data; every field traces to an API response.
menuGroups.find(([group])=>group==='SCOUTING')[1].push(['universe','Universe Scanner']);
advancedViews.add('universe');
(function(){const view=document.createElement('div');view.id='view-universe';view.className='page-view hidden';$('view-planner').after(view);})();

function universeSets(){
 const our15Ids=new Set((state.picks?.picks||[]).map(p=>String(p.element)));
 const startingXiIds=new Set((state.picks?.picks||[]).filter(p=>p.position<=11).map(p=>String(p.element)));
 const eligibleIds=new Set(allPlayers().filter(p=>p.status==='a').map(p=>String(p.id)));
 return {our15Ids,startingXiIds,eligibleIds};
}
function universePlayerRecords(){
 return allPlayers().map(p=>({id:String(p.id),name:p.web_name,position:positions[p.element_type],price:p.now_cost/10}));
}
async function ourFifteenConsistency(){
 const ids=(state.picks?.picks||[]).map(p=>Number(p.element));
 const results=await Promise.all(ids.map(async id=>{
  let history;
  try{history=(await extraData('elsum-'+id,'element-summary/'+id+'/')).history;}catch{return {id,ok:false,reason:'UNAVAILABLE'};}
  if(!Array.isArray(history)||!history.length)return {id,ok:false,reason:'UNAVAILABLE'};
  const lastThree=history.slice(-3).map(h=>({points:Number(h.total_points),actual_minutes:Number(h.minutes)}));
  const flag=haulConcentrationFlag(lastThree);
  return {id,ok:flag.ok,...flag,insufficientHistory:history.length<3};
 }));
 return new Map(results.map(r=>[String(r.id),r]));
}

async function renderUniverseScanner(target){
 if(!state.picks){target.innerHTML=panel('Universe Scanner',emptyState('Connect your Entry ID to classify your squad against the full eligible universe.'));return;}
 const {our15Ids,startingXiIds,eligibleIds}=universeSets();
 const classified=classifyUniverse(universePlayerRecords(),{our15Ids,startingXiIds,eligibleIds});
 const overlay=venOverlay({our15Ids,startingXiIds,eligibleIds});
 target.innerHTML='<div class="section-loading"><span class="loader"></span> Checking last-three-gameweek evidence…</div>';
 const consistency=await ourFifteenConsistency();
 if(state.view!=='universe')return;
 const regionCounts=overlay.ok?[['Owned, starting XI',overlay.regions.ourStartingXi.length],['Owned, on the bench',overlay.regions.ourBench.length],['Eligible, not owned',overlay.regions.eligibleNotOwned.length]]:null;
 const our15Rows=(state.picks.picks||[]).map(pick=>{
  const p=state.players[pick.element];if(!p)return '';
  const c=consistency.get(String(pick.element));
  const flagLabel=!c||!c.ok?'<span class="muted">No history yet</span>':c.singleMatchDriven?'<span class="badge warn">One-haul driven'+(c.insufficientHistory?' · &lt;3 GW':'')+'</span>':'<span class="badge">Evenly spread'+(c.insufficientHistory?' · &lt;3 GW':'')+'</span>';
  return '<tr><td>'+esc(p.web_name)+(pick.position<=11?' <span class="muted">(XI)</span>':' <span class="muted">(Bench)</span>')+'</td><td>'+positions[p.element_type]+'</td><td>'+money(p.now_cost)+'</td><td>'+flagLabel+'</td></tr>';
 }).join('');
 const excludedCount=classified.ok?classified.entries.filter(e=>e.ok&&e.group==='EXCLUDED').length:0;
 const candidateCount=classified.ok?classified.entries.filter(e=>e.ok&&e.group==='UNIVERSE_CANDIDATE').length:0;
 target.innerHTML=
  panel('Universe overlay',(regionCounts?'<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">'+regionCounts.map(([label,n])=>'<div class="stat"><div class="eyebrow">'+esc(label)+'</div><div class="stat-num">'+n+'</div></div>').join('')+'</div>':'<div class="notice">'+esc(overlay.reason||'Overlay unavailable.')+'</div>')
   +'<p class="muted" style="margin-top:14px;font-size:11px">Universe candidates (currently eligible, outside your squad): <strong>'+candidateCount+'</strong> · Excluded (outside eligible universe): <strong>'+excludedCount+'</strong>. Eligible universe = players Official FPL currently reports as available.</p>')
  +panel('OUR15 — last three gameweeks','<div class="table-wrap"><table><thead><tr><th>Player</th><th>Pos</th><th>Price</th><th>Points concentration</th></tr></thead><tbody>'+our15Rows+'</tbody></table></div>','Source: Official FPL element-summary history, most recent three entries per player.')
  +sourceNote('Classification and concentration flags only — no independent score is computed here; V12 remains the sole decision authority.');
}

const universeRenderBefore=renderAdvanced;
renderAdvanced=async function(view=state.view){
 if(view!=='universe')return universeRenderBefore(view);
 const target=$('view-universe');
 if(!state.bootstrap){target.innerHTML='<div class="section-loading"><span class="loader"></span> Preparing FPL data…</div>';return;}
 try{await renderUniverseScanner(target);}
 catch(error){target.innerHTML='<div class="notice">'+esc(error.message)+' <button class="btn small" data-retry-view="universe">Try again</button></div>';}
};
