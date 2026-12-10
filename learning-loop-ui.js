// BARATAYUDA X — Learning Loop wiring (forecast benchmarking only).
// Aggregates the existing, real /api/forecast-archive snapshots across gameweeks
// and calls the pure, tested aggregateForecastHistory() from learning-loop.mjs.
// No new projection, score or decision is computed here — only arithmetic over
// numbers the backend already settled against finalized Official FPL results.
// Decision regret is explicitly NOT part of this panel: per docs/PREDICTION_LEDGER.md
// gap G5, only per-player predictions are recorded, not the decisions (captain,
// transfers) actually taken, so regret cannot be computed honestly yet.
let learningLoopState=null,learningLoopBusy=false;
const LEARNING_LOOP_MAX_GWS=8;
async function fetchArchiveGw(gw){
 const r=await fetch('/api/forecast-archive?gw='+gw,{signal:AbortSignal.timeout(90000)});
 const data=await r.json();
 if(!r.ok||data.status!=='ready')return null;
 return data;
}
async function loadLearningLoop(){
 if(learningLoopBusy)return;learningLoopBusy=true;
 try{
  const first=await fetch('/api/forecast-archive',{signal:AbortSignal.timeout(90000)});
  const firstData=await first.json();
  if(!first.ok||firstData.status!=='ready'){learningLoopState={ok:false,reason:'ARCHIVE_UNAVAILABLE'};return;}
  const gws=[...new Set((firstData.archives||[]).map(a=>Number(a.gw)))].filter(Number.isFinite).sort((a,b)=>b-a).slice(0,LEARNING_LOOP_MAX_GWS);
  if(!gws.length){learningLoopState={ok:false,reason:'NO_ARCHIVED_GAMEWEEKS'};return;}
  const perGw=await Promise.all(gws.map(gw=>fetchArchiveGw(gw).then(data=>({gw,data})).catch(()=>({gw,data:null}))));
  const perSourceGwResults={};
  for(const {gw,data} of perGw){
   if(!data||!Array.isArray(data.results))continue;
   for(const r of data.results){
    (perSourceGwResults[r.source]=perSourceGwResults[r.source]||[]).push({gw,status:r.status,rows:r.rows||[]});
   }
  }
  const aggregate=aggregateForecastHistory(perSourceGwResults);
  learningLoopState=aggregate.ok?{ok:true,gwsChecked:gws,bySource:aggregate.bySource}:{ok:false,reason:aggregate.reason};
 }catch{learningLoopState={ok:false,reason:'ARCHIVE_UNAVAILABLE'};}
 finally{learningLoopBusy=false;renderLearningLoop();}
}
function renderLearningLoop(){
 const root=$('learningLoopPanel');if(!root)return;
 if(!learningLoopState){root.innerHTML=panel('Learning Loop — forecast benchmarking','<p class="adv-note">Checking archived snapshots…</p>');return;}
 if(!learningLoopState.ok){
  const reasons={ARCHIVE_UNAVAILABLE:'Archive not yet accessible.',NO_ARCHIVED_GAMEWEEKS:'No archived gameweeks yet — the archive starts from the first recorded snapshot.',NO_SETTLED_GAMEWEEKS:'No archived gameweek has a finalized Official FPL result yet.'};
  root.innerHTML=panel('Learning Loop — forecast benchmarking','<div class="notice">'+esc(reasons[learningLoopState.reason]||'Benchmarking unavailable.')+'</div>');
  return;
 }
 const rows=Object.entries(learningLoopState.bySource).map(([source,s])=>{
  const label=source==='official-fpl'?'Official FPL | ep_next':source==='fpl-iphoenk-python-v1'?'FPL iphoenk Python':'FPL iphoenk / FPLens';
  const acc=s.accuracy;
  return '<tr><td>'+esc(label)+'</td><td>'+(s.gwsIncluded.length?'GW'+s.gwsIncluded.join(', GW'):'—')+'</td><td>'+(acc.ok?acc.n:'—')+'</td><td>'+(acc.ok?fmt(acc.mae,3):'—')+'</td><td>'+(acc.ok?fmt(acc.bias,3):'—')+'</td><td>'+(acc.ok?fmt(acc.rmse,3):'—')+'</td></tr>';
 }).join('');
 root.innerHTML=panel('Learning Loop — forecast benchmarking',
  '<p class="adv-note">Bias/MAE/RMSE computed only over archived snapshots that were frozen before deadline and finalized against Official FPL results (checked across the last '+learningLoopState.gwsChecked.length+' archived gameweek'+(learningLoopState.gwsChecked.length===1?'':'s')+'). No new score is computed; V12 remains the sole decision authority.</p>'
  +'<div class="table-wrap"><table><thead><tr><th>Source</th><th>Gameweeks included</th><th>Players scored</th><th>MAE ↓</th><th>Bias</th><th>RMSE ↓</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
  +'<p class="adv-note">Decision regret (captain/transfer choices vs. the field) is not computed here: the frozen prediction ledger records only per-player predictions, not the decisions actually taken, so regret cannot be computed honestly yet — tracked in the acceptance matrix.</p>');
}
const learningLoopAccuracyBefore=renderAccuracy;renderAccuracy=async function(){
 await learningLoopAccuracyBefore();
 if(!$('learningLoopPanel')){const node=document.createElement('section');node.id='learningLoopPanel';$('forecastArchivePanel').after(node);}
 renderLearningLoop();
 loadLearningLoop();
};
