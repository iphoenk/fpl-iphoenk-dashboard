// BARATAYUDA X presentation integrity helpers. No independent scoring or advice.
const integer=x=>Number.isSafeInteger(x)&&x>0;
const string=x=>typeof x==='string'&&x.trim().length>0;
const validContext=c=>c&&integer(c.entry_id)&&integer(c.planning_gw)&&[1,3,5].includes(c.horizon)&&integer(c.source_squad_gw)&&c.source_squad_gw<=c.planning_gw&&string(c.season)&&string(c.input_fingerprint)&&string(c.revision);
const keys=['entry_id','planning_gw','horizon','source_squad_gw','season','input_fingerprint','revision'];

// Input must be normalized server-side, with canonical provenance validated independently.
export function sameDecisionContext(a,b){
 return Boolean(validContext(a)&&validContext(b)&&keys.every(k=>a[k]===b[k]));
}
export function presentationState(snapshot,expected,now=Date.now()){
 if(!snapshot||!sameDecisionContext(snapshot.context,expected))return {status:'BLOCK',reason:'CONTEXT_MISMATCH'};
 const built=Date.parse(snapshot.built_at),expires=Date.parse(snapshot.expires_at);
 if(!Number.isFinite(now)||!Number.isFinite(built)||!Number.isFinite(expires)||built>now||expires<=now||expires<=built)return {status:'BLOCK',reason:'STALE_OR_INVALID'};
 if(snapshot.authority!=='CANONICAL_V12')return {status:'ADVISORY_ONLY',reason:'NON_CANONICAL'};
 if(snapshot.status!=='ready')return {status:'BLOCK',reason:'NOT_READY'};
 if(!['HOLD','PREPARE','ACT','BLOCK'].includes(snapshot.gate))return {status:'BLOCK',reason:'MISSING_GATE'};
 if(snapshot.gate==='ACT'&&(snapshot.account_verified!==true||snapshot.economics_verified!==true))return {status:'BLOCK',reason:'UNVERIFIED_ACCOUNT_ECONOMICS'};
 return {status:snapshot.gate,reason:'ENGINE_GATE'};
}
// Audit numbers already produced by one engine; do not compute an alternative recommendation.
export function reconcileTransferNumbers(hold,act,hit,reportedNet,tolerance=.05){
 if(![hold,act,hit,reportedNet,tolerance].every(Number.isFinite)||hold<0||act<0||hit<0||hit%4!==0||tolerance<0)return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const delta=act-hold-hit;
 return Math.abs(delta-reportedNet)<=tolerance+Number.EPSILON*100?{ok:true}:{ok:false,reason:'NET_GAIN_MISMATCH'};
}
