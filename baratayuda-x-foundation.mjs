// BARATAYUDA X presentation integrity helpers. No independent scoring or advice.
const integer=x=>Number.isSafeInteger(x)&&x>0;
const string=x=>typeof x==='string'&&x.trim().length>0;
const validContext=c=>c&&integer(c.entry_id)&&integer(c.planning_gw)&&[1,3,5].includes(c.horizon)&&integer(c.source_squad_gw)&&c.source_squad_gw<=c.planning_gw&&string(c.season)&&string(c.input_fingerprint)&&string(c.revision);
const DECISION_CONTEXT_KEYS=['entry_id','planning_gw','horizon','source_squad_gw','season','input_fingerprint','revision'];

// Input must be normalized server-side, with canonical provenance validated independently.
export function sameDecisionContext(a,b){
 return Boolean(validContext(a)&&validContext(b)&&DECISION_CONTEXT_KEYS.every(k=>a[k]===b[k]));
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

// Screening evidence only (adoption step 4): surfaces whether a short run of points is
// dominated by one match, so UI must not label a player "consistent" on that basis alone.
// Does not judge the player; V12 interprets the ratio. actualMinutes must be known per match.
export function haulConcentrationFlag(matches){
 if(!Array.isArray(matches)||matches.length<1)return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 if(!matches.every(m=>m&&Number.isFinite(m.points)&&m.points>=0&&Number.isFinite(m.actual_minutes)&&m.actual_minutes>=0))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const total=matches.reduce((s,m)=>s+m.points,0);
 const played=matches.filter(m=>m.actual_minutes>0).length;
 if(total===0)return {ok:true,concentration:0,singleMatchDriven:false,matchesPlayed:played};
 const maxOne=Math.max(...matches.map(m=>m.points));
 const concentration=maxOne/total;
 return {ok:true,concentration,singleMatchDriven:concentration>=.7&&matches.length>1,matchesPlayed:played};
}

// Rival Radar (adoption step 5): compares only published, same-context effective points.
// Refuses silently rather than inferring any unpublished rival squad or captain choice.
export function rivalRelativeGain(ours,rival){
 const valid=s=>s&&s.published===true&&sameDecisionContext(s.context,s.context)&&Number.isFinite(s.effective_points)&&(s.captain_multiplier===1||s.captain_multiplier===2||s.captain_multiplier===3);
 if(!valid(ours)||!valid(rival)||!DECISION_CONTEXT_KEYS.every(k=>ours.context[k]===rival.context[k]))return {ok:false,reason:'UNPUBLISHED_OR_CONTEXT_MISMATCH'};
 return {ok:true,gap:ours.effective_points-rival.effective_points,oursCaptainMultiplier:ours.captain_multiplier,rivalCaptainMultiplier:rival.captain_multiplier};
}

// Learning Loop (adoption step 8): evaluates only predictions frozen before the deadline they
// forecast, against finalized actuals. Any entry missing that freeze guarantee voids the batch
// rather than silently mixing in a look-ahead-tainted sample.
export function forecastAccuracy(entries){
 if(!Array.isArray(entries)||entries.length<1)return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 if(!entries.every(e=>e&&Number.isFinite(e.predicted)&&Number.isFinite(e.actual)&&e.frozen_before_deadline===true&&e.finalized===true))return {ok:false,reason:'NOT_FROZEN_OR_NOT_FINALIZED'};
 const n=entries.length;
 const errors=entries.map(e=>e.predicted-e.actual);
 const mae=errors.reduce((s,e)=>s+Math.abs(e),0)/n;
 const bias=errors.reduce((s,e)=>s+e,0)/n;
 const rmse=Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/n);
 return {ok:true,n,mae,bias,rmse};
}
