/* BARATAYUDA X — Rival Radar (pure, audit-only).
   Ranks mini-league participants by their already-published FPL total
   points and reports the gap to the viewer's own entry. This computes no
   independent score, projection, or recommendation: `total` is the exact
   figure the official FPL classic-league standings endpoint already
   returns for each entry. V12 remains the sole decision authority; this
   module only classifies and orders evidence that already exists. */

function validRow(r){
 return r&&r.row
  &&Number.isFinite(Number(r.row.entry))&&Number(r.row.entry)>0
  &&Number.isFinite(Number(r.row.total))
  &&typeof r.row.entry_name==='string'&&r.row.entry_name.trim().length>0;
}

export function rivalGapBoard(records,ownEntryId){
 if(!Array.isArray(records)||records.length<2)return {ok:false,reason:'INSUFFICIENT_RECORDS'};
 if(!records.every(validRow))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 if(!Number.isFinite(Number(ownEntryId))||Number(ownEntryId)<=0)return {ok:false,reason:'OWN_ENTRY_UNKNOWN'};
 const own=records.find(r=>Number(r.row.entry)===Number(ownEntryId));
 if(!own)return {ok:false,reason:'OWN_ENTRY_NOT_IN_SAMPLE'};
 const ownTotal=Number(own.row.total);
 const rivals=records
  .filter(r=>Number(r.row.entry)!==Number(ownEntryId))
  .map(r=>{
   const total=Number(r.row.total);
   const gap=total-ownTotal;
   const status=gap===0?'TIED':(gap>0?'AHEAD':'BEHIND');
   return {entry:Number(r.row.entry),name:r.row.entry_name,total,gap,status};
  })
  .sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name));
 const ahead=rivals.filter(r=>r.status==='AHEAD').length;
 const behind=rivals.filter(r=>r.status==='BEHIND').length;
 const tied=rivals.length-ahead-behind;
 return {ok:true,ownTotal,rivals,summary:{ahead,behind,tied,sampleSize:rivals.length+1}};
}
