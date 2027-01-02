/* BARATAYUDA X — Learning Loop, part 1: forecast benchmarking only (pure, audit-only).

   Decision regret is explicitly NOT part of this module and is not computed anywhere in
   this codebase: per docs/PREDICTION_LEDGER.md gap G5, the frozen prediction ledger records
   only per-player predicted points, not the decisions (captain, transfers) actually taken.
   Regret cannot be computed honestly without first capturing decision snapshots, which do
   not exist yet. This module aggregates only what already exists: per-gameweek, per-source
   forecast-archive results (`/api/forecast-archive?gw=N`, already settled server-side against
   finalized Official FPL results) across every gameweek fetched, then applies the same
   frozen/finalized accuracy math already reviewed in baratayuda-x-foundation.mjs's
   forecastAccuracy() (MAE, bias, RMSE). The formula is intentionally duplicated here — not
   imported — because every DOMAIN module in this build is self-contained and concatenated
   into one script; this computes no new projection, score or decision of its own, only
   arithmetic over numbers the backend already settled. */
function accuracyStats(entries){
 if(!Array.isArray(entries)||entries.length<1)return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 if(!entries.every(e=>e&&Number.isFinite(e.predicted)&&Number.isFinite(e.actual)&&e.frozen_before_deadline===true&&e.finalized===true))return {ok:false,reason:'NOT_FROZEN_OR_NOT_FINALIZED'};
 const n=entries.length;
 const errors=entries.map(e=>e.predicted-e.actual);
 const mae=errors.reduce((s,e)=>s+Math.abs(e),0)/n;
 const bias=errors.reduce((s,e)=>s+e,0)/n;
 const rmse=Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/n);
 return {ok:true,n,mae,bias,rmse};
}
function settledEntries(finalGwResults){
 const entries=[];
 for(const gw of finalGwResults){
  if(!gw||!Array.isArray(gw.rows))continue;
  for(const row of gw.rows){
   const actual=row&&row.actual;
   if(actual===null||actual===undefined||!Number.isFinite(Number(row.predicted))||!Number.isFinite(Number(actual)))continue;
   entries.push({predicted:Number(row.predicted),actual:Number(actual),frozen_before_deadline:true,finalized:true});
  }
 }
 return entries;
}
// perSourceGwResults: {[source]: Array<{gw,status,rows}>} — one array entry per gameweek
// fetched for that source from the existing /api/forecast-archive endpoint. Only entries
// with status==='final' (the backend's own settlement flag) are used; 'pending'/'partial'
// gameweeks are excluded rather than scored against incomplete actuals.
export function aggregateForecastHistory(perSourceGwResults){
 if(!perSourceGwResults||typeof perSourceGwResults!=='object'||Array.isArray(perSourceGwResults))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const sources=Object.keys(perSourceGwResults);
 if(!sources.length)return {ok:false,reason:'NO_SOURCES'};
 const bySource={};
 let anyFinal=false;
 for(const source of sources){
  const gwList=perSourceGwResults[source];
  if(!Array.isArray(gwList)||!gwList.length)continue;
  const finalGws=gwList.filter(g=>g&&g.status==='final'&&Number.isFinite(Number(g.gw)));
  const accuracy=accuracyStats(settledEntries(finalGws));
  bySource[source]={gwsIncluded:finalGws.map(g=>Number(g.gw)).sort((a,b)=>a-b),gwsFetched:gwList.length,accuracy};
  if(accuracy.ok)anyFinal=true;
 }
 if(!anyFinal)return {ok:false,reason:'NO_SETTLED_GAMEWEEKS'};
 return {ok:true,bySource};
}
