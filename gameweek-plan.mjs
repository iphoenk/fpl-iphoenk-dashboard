/* Squad strength (0-100) and one-page gameweek plan.
   Derived ONLY from the scenarios that /api/decision already produced, so this
   is a presentation of the single public advisory and never a second transfer
   engine. Non-canonical, deterministic, no Monte Carlo. Anything unknown stays
   null. See docs/GAMEWEEK_PLAN.md for the formula. */
import {selectPublicXI} from './multiuser-decision.mjs';
import {validateGlobalModel} from './multiuser-horizon.mjs';
export const GAMEWEEK_PLAN_CONTRACT='PUBLIC_GAMEWEEK_PLAN_V1';
export const STRENGTH_WEIGHTS={starting_xi:60,captain:15,bench:10,start_security:15};
export const PLAN_RULES={template_score:70,min_net_gain:1,hit_cost:4,bboost_min_xp:12,triple_captain_min_xp:8,doubt_below:0.7};
const SQUAD_SHAPE={1:2,2:5,3:5,4:3},MAX_PER_CLUB=3;
const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const r2=v=>Math.round(v*100)/100;
const mean=rows=>rows.length?rows.reduce((a,b)=>a+b,0)/rows.length:null;

/* Player projections for the horizon the decision really used. */
export function planProjections({decision,bootstrap,snapshot,planningGw,now}){
 const horizon=decision?.contract==='PUBLIC_FPL_MULTIGW_ADVISORY_V2'?Number(decision.horizon):1;
 if(decision?.contract==='PUBLIC_FPL_MULTIGW_ADVISORY_V2'){
  const verified=validateGlobalModel(snapshot,bootstrap,planningGw,now);
  if(!verified)return null;
  return {horizon,basis:'PUBLIC_MODEL',map:new Map([...verified.map].map(([id,p])=>[id,{...p,xp:p.xpm.slice(0,horizon)}]))};
 }
 const map=new Map();
 for(const p of bootstrap?.elements||[]){
  const ep=num(p.ep_next);
  if(ep!==null&&ep>=0&&ep<=40)map.set(p.id,{...p,xp:[ep],pstart:null});
 }
 return {horizon,basis:'OFFICIAL_EP_NEXT',map};
}
/* Greedy legal 15: an explainable yardstick, not a recommendation. */
function referenceSquad(pool,rank){
 const need={...SQUAD_SHAPE},clubs={},out=[];
 for(const p of [...pool].sort((a,b)=>rank(b)-rank(a)||a.id-b.id)){
  if(!need[p.element_type]||(clubs[p.team]||0)>=MAX_PER_CLUB)continue;
  out.push(p);need[p.element_type]--;clubs[p.team]=(clubs[p.team]||0)+1;
  if(out.length===15)break;
 }
 return out.length===15?out:null;
}
function profile(squad,horizon){
 const weeks=[];
 for(let i=0;i<horizon;i++){
  const xi=selectPublicXI(squad.map(p=>({...p,ep_next:p.xp[i]})));
  if(!xi)return null;
  const at=new Map(squad.map(p=>[p.id,p.xp[i]])),sum=ids=>ids.reduce((a,id)=>a+at.get(id),0);
  weeks.push({...xi,xi_xp:sum(xi.starting_xi),captain_xp:at.get(xi.captain),bench_xp:sum(xi.bench)});
 }
 return {weeks,starting_xi:mean(weeks.map(w=>w.xi_xp)),captain:mean(weeks.map(w=>w.captain_xp)),bench:mean(weeks.map(w=>w.bench_xp))};
}
/* 0 = half of the most-owned template, 70 = equal to it, 100 = no-budget ceiling. */
export function scaleAgainst(own,template,ceiling){
 if([own,template,ceiling].some(v=>num(v)===null)||template<=0)return null;
 const t=PLAN_RULES.template_score;
 if(own<=template)return Math.max(0,Math.round(t*(own-template/2)/(template/2)));
 return ceiling<=template?100:Math.min(100,Math.round(t+(100-t)*(own-template)/(ceiling-template)));
}
export function strengthBand(score){
 return score===null?null:score>=85?'Elite':score>=72?'Strong':score>=58?'Solid':score>=42?'Fair':'Needs work';
}
function strength(squad,own,refs){
 if(!own||!refs)return null;
 const security=own.weeks[0].starting_xi.map(id=>num(squad.find(p=>p.id===id)?.pstart));
 const parts={
  starting_xi:scaleAgainst(own.starting_xi,refs.template.starting_xi,refs.ceiling.starting_xi),
  captain:scaleAgainst(own.captain,refs.template.captain,refs.ceiling.captain),
  bench:scaleAgainst(own.bench,refs.template.bench,refs.ceiling.bench),
  // Only the public model supplies start probabilities. Never guessed.
  start_security:security.every(v=>v!==null)?Math.max(0,Math.min(100,Math.round(mean(security)*100))):null
 };
 if([parts.starting_xi,parts.captain,parts.bench].some(v=>v===null))return null;
 const used=Object.entries(parts).filter(([,v])=>v!==null);
 const weight=used.reduce((a,[k])=>a+STRENGTH_WEIGHTS[k],0);
 const score=Math.round(used.reduce((a,[k,v])=>a+v*STRENGTH_WEIGHTS[k],0)/weight);
 return {score,band:strengthBand(score),components:parts,excluded_components:Object.keys(parts).filter(k=>parts[k]===null),
  xp_per_gameweek:r2(own.starting_xi+own.captain),template_xp_per_gameweek:r2(refs.template.starting_xi+refs.template.captain)};
}
function weakSpots(squad,own,refs){
 const average=p=>mean(p.xp);
 return own.weeks[0].starting_xi.map(id=>squad.find(p=>p.id===id)).map(p=>{
  const peers=refs.template.squad.filter(x=>x.element_type===p.element_type&&refs.template.weeks[0].starting_xi.includes(x.id));
  const reference=mean(peers.map(average));
  return {id:p.id,xp:r2(average(p)),template_xp:r2(reference),gap:r2(average(p)-reference)};
 }).filter(x=>x.gap<=-0.5).sort((a,b)=>a.gap-b.gap||a.id-b.id).slice(0,3);
}
function lineupChanges(squad,picks,week){
 const published=(picks||[]).filter(p=>Number(p.position)<=11).map(p=>Number(p.element));
 const ids=new Set(squad.map(p=>p.id));
 // After a transfer the published XI no longer exists, so there is no fair "before" total.
 const comparable=published.length===11&&published.every(id=>ids.has(id));
 const cap=Number((picks||[]).find(p=>p.is_captain)?.element)||null;
 const at=new Map(squad.map(p=>[p.id,p.xp[0]]));
 const before=comparable&&cap&&published.includes(cap)?published.reduce((a,id)=>a+at.get(id),0)+at.get(cap):null;
 return {start:week.starting_xi.filter(id=>!published.includes(id)),
  bench:published.filter(id=>ids.has(id)&&!week.starting_xi.includes(id)),
  published_captain:cap,captain_changed:cap===null?null:cap!==week.captain,
  gain_vs_published:before===null?null:r2(week.expected_points-before)};
}
export function chipStates(chips,history,gw){
 const played=Array.isArray(history?.chips)?history.chips:null;
 const out={};
 for(const name of ['wildcard','freehit','bboost','3xc']){
  const slot=(Array.isArray(chips)?chips:[]).find(c=>c.name===name&&Number(c.start_event)<=gw&&gw<=Number(c.stop_event));
  if(!slot||!played){out[name]={status:'UNKNOWN',expires_after_gw:null};continue;}
  const spent=played.find(c=>c.name===name&&Number(c.event)>=Number(slot.start_event)&&Number(c.event)<=Number(slot.stop_event));
  out[name]={status:spent?'USED':'AVAILABLE',used_gw:spent?Number(spent.event):null,expires_after_gw:Number(slot.stop_event),last_chance:!spent&&Number(slot.stop_event)===gw};
 }
 return out;
}
function chipAdvice(own,states,gw){
 const option=(name,key,minimum)=>{
  const state=states[name];
  const weeks=own.weeks.map((w,i)=>({gw:gw+i,xp:r2(w[key])})).filter(w=>w.gw<=38&&(state.expires_after_gw===null||w.gw<=state.expires_after_gw));
  const best=[...weeks].sort((a,b)=>b.xp-a.xp||a.gw-b.gw)[0]||null,now=weeks[0]||null;
  const play=state.status==='AVAILABLE'&&!!now&&(state.last_chance||(best.gw===gw&&now.xp>=minimum));
  return {name,weeks,best_gw:best?.gw??null,now_xp:now?.xp??null,minimum_xp:minimum,play};
 };
 const options=[option('bboost','bench_xp',PLAN_RULES.bboost_min_xp),option('3xc','captain_xp',PLAN_RULES.triple_captain_min_xp)];
 // One chip per gameweek: rank by how far each clears its own minimum.
 const pick=options.filter(o=>o.play).sort((a,b)=>b.now_xp/b.minimum_xp-a.now_xp/a.minimum_xp)[0];
 return {recommended:pick?.name??null,options,
  expiring:Object.entries(states).filter(([,s])=>s.last_chance).map(([name])=>name)};
}
export function gameweekPlan({decision,bootstrap,picks,history,snapshot,freeTransfers=null,now=Date.now(),freeHitRestored=false}){
 const unavailable=reason=>({contract:GAMEWEEK_PLAN_CONTRACT,status:'unavailable',reason});
 const gw=Number(decision?.planning_gw);
 if(!['ready','partial'].includes(decision?.status)||!decision?.scenarios?.A||!Number.isInteger(gw))return unavailable('DECISION_UNAVAILABLE');
 const data=planProjections({decision,bootstrap,snapshot,planningGw:gw,now});
 if(!data)return unavailable('PROJECTIONS_UNAVAILABLE');
 const {map,horizon,basis}=data;
 const owned=(picks?.picks||[]).map(p=>map.get(Number(p.element)));
 if(owned.length!==15||owned.some(p=>!p))return unavailable('SQUAD_PROJECTIONS_INCOMPLETE');
 const pool=[...map.values()].filter(p=>p.status!=='u');
 const ownershipKnown=pool.some(p=>num(p.selected_by_percent)>0);
 const reference=rank=>{const squad=referenceSquad(pool,rank),value=squad&&profile(squad,horizon);return value?{...value,squad}:null;};
 const template=ownershipKnown?reference(p=>num(p.selected_by_percent)??0):null;
 const ceiling=reference(p=>p.xp.reduce((a,b)=>a+b,0));
 const refs=template&&ceiling?{template,ceiling}:null;
 const ft=num(freeTransfers),states=chipStates(bootstrap?.chips,history,gw);
 const scenarios={},players={};
 for(const key of ['A','B','C']){
  const s=decision.scenarios[key];
  if(!s){scenarios[key]=null;continue;}
  const squad=owned.map(p=>{const move=(s.changes||[]).find(c=>c.out.id===p.id);return move?map.get(move.in.id):p;});
  const own=squad.every(Boolean)?profile(squad,horizon):null;
  if(!own){scenarios[key]=null;continue;}
  for(const p of [...squad,...owned])players[p.id]={xp:p.xp.map(r2),pstart:num(p.pstart)};
  const week=own.weeks[0],count=Number(s.transfers)||0;
  // Without a verified balance assume the one transfer every gameweek grants.
  const hit=PLAN_RULES.hit_cost*Math.max(0,count-(ft??1));
  scenarios[key]={transfers:count,strength:strength(squad,own,refs),
   lineup:{formation:week.formation,starting_xi:week.starting_xi,bench:week.bench,captain:week.captain,vice_captain:week.vice_captain,expected_points:week.expected_points},
   changes:lineupChanges(squad,picks.picks,week),
   doubts:squad.filter(p=>week.starting_xi.includes(p.id)&&(p.status!=='a'||(num(p.pstart)!==null&&p.pstart<PLAN_RULES.doubt_below)))
    .map(p=>({id:p.id,status:p.status,chance:num(p.chance_of_playing_next_round),pstart:num(p.pstart)})),
   weak_spots:refs?weakSpots(squad,own,refs):[],
   chips:chipAdvice(own,states,gw),
   estimated_hit:hit,estimated_net_gain:r2(Number(s.gross_gain_vs_hold||0)-hit)};
 }
 if(!scenarios.A)return unavailable('LINEUP_UNAVAILABLE');
 const best=['B','C'].filter(k=>scenarios[k]&&scenarios[k].estimated_net_gain>=PLAN_RULES.min_net_gain)
  .sort((a,b)=>scenarios[b].estimated_net_gain-scenarios[a].estimated_net_gain||scenarios[a].transfers-scenarios[b].transfers)[0];
 return {contract:GAMEWEEK_PLAN_CONTRACT,status:'ready',canonical_v12:false,executable:false,planning_gw:gw,horizon,
  projection_basis:basis,recommended:best||'A',scenarios,players,chips:states,
  free_transfers:ft,hit_basis:ft===null?'ASSUMES_ONE_FREE_TRANSFER':'PUBLISHED_HISTORY_FREE_TRANSFERS',
  strength_status:refs?'READY':'REFERENCE_UNAVAILABLE',rules:PLAN_RULES,weights:STRENGTH_WEIGHTS,
  warnings:freeHitRestored?['FREE_HIT_SQUAD_RESTORED']:picks?.active_chip==='freehit'?['FREE_HIT_SQUAD_PUBLISHED']:[]};
}
