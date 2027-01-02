// BARATAYUDA X Universe Scanner — candidate classification only.
// Classifies players already in a supplied eligible universe into membership
// groups with explicit reason codes. Computes no new scores and fabricates no
// price, ownership, or form figures; every field it reads must already be on
// the input record, or the player is excluded with an UNAVAILABLE reason.
const UNIVERSE_POSITIONS=['GK','DEF','MID','FWD'];
const nonEmptyName=x=>typeof x==='string'&&x.trim().length>0;
const isFiniteNumber=x=>Number.isFinite(x);

function validPlayer(p){
 return p&&nonEmptyName(p.id)&&nonEmptyName(p.name)&&UNIVERSE_POSITIONS.includes(p.position)&&isFiniteNumber(p.price)&&p.price>0;
}

// Pure set classification: membership in the owner's current 15, the engine's
// published Starting XI for this context, and the supplied eligible universe
// for the position. Every combination gets an explicit, inspectable reason —
// never a bare boolean a UI would have to reinterpret.
export function classifyUniverse(players,{our15Ids,startingXiIds,eligibleIds}){
 if(!Array.isArray(players))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const sets=[our15Ids,startingXiIds,eligibleIds];
 if(!sets.every(s=>s instanceof Set))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const entries=[];
 for(const p of players){
  if(!validPlayer(p)){entries.push({id:p&&p.id,ok:false,reason:'UNAVAILABLE_OR_INVALID'});continue}
  const inOur15=our15Ids.has(p.id),inStartingXi=startingXiIds.has(p.id),inEligible=eligibleIds.has(p.id);
  if(!inEligible){entries.push({id:p.id,ok:true,group:'EXCLUDED',reasons:['OUTSIDE_ELIGIBLE_UNIVERSE']});continue}
  const reasons=[];
  if(inOur15&&inStartingXi)reasons.push('OWNED_STARTING');
  else if(inOur15)reasons.push('OWNED_BENCH');
  else reasons.push('NOT_OWNED');
  entries.push({id:p.id,ok:true,group:inOur15?'OUR15':'UNIVERSE_CANDIDATE',reasons});
 }
 return {ok:true,entries};
}

// Diagram-Venn overlay: counts for OUR15-only, Starting-XI-only (should be
// empty unless data is inconsistent, which is surfaced rather than hidden),
// both, and neither-but-eligible — the four regions the prototype's Venn
// diagram needs, with no player-level detail lost (ids are kept per region).
export function venOverlay({our15Ids,startingXiIds,eligibleIds}){
 const sets=[our15Ids,startingXiIds,eligibleIds];
 if(!sets.every(s=>s instanceof Set))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 if(![...startingXiIds].every(id=>our15Ids.has(id)))return {ok:false,reason:'STARTING_XI_NOT_SUBSET_OF_OUR15'};
 const our15Only=[...our15Ids].filter(id=>!startingXiIds.has(id));
 const startingXi=[...startingXiIds];
 const eligibleOnly=[...eligibleIds].filter(id=>!our15Ids.has(id));
 return {ok:true,regions:{ourBench:our15Only,ourStartingXi:startingXi,eligibleNotOwned:eligibleOnly}};
}

// Per-position candidate shortlist: ranks within the already-classified
// UNIVERSE_CANDIDATE group by a caller-supplied, already-computed evidence
// score (V12's, not this module's) — this file breaks no ties on invented
// criteria and performs no scoring of its own.
export function candidateShortlist(classified,playersById,{position,limit=10}){
 if(!classified||classified.ok!==true||!UNIVERSE_POSITIONS.includes(position)||!Number.isSafeInteger(limit)||limit<1)return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const rows=classified.entries.filter(e=>e.ok&&e.group==='UNIVERSE_CANDIDATE').map(e=>({...e,player:playersById.get(e.id)})).filter(e=>e.player&&e.player.position===position&&isFiniteNumber(e.player.evidence_score));
 rows.sort((a,b)=>b.player.evidence_score-a.player.evidence_score);
 return {ok:true,shortlist:rows.slice(0,limit).map(r=>({id:r.id,evidence_score:r.player.evidence_score,reasons:r.reasons}))};
}
