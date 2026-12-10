/* BARATAYUDA X — AI Analyst governed read-only tool registry (public dashboard).
   Every tool here reuses an existing, already-validated public dashboard
   service or pure module — it never computes an independent/competing
   authoritative prediction. Canonical V12 is surfaced only when the
   underlying service actually returned it (model_mode==='CANONICAL_V12_SERVICE');
   every other result is explicitly labelled PUBLIC_ADVISORY or the model_mode
   the underlying service itself reports. No tool mutates any account: all are
   GET-only reads against Official FPL / V6 / the dashboard's own public
   services. A tool failure returns {ok:false,reason} — it is never upgraded
   into a fabricated number. */
import {createPublicDecisionService} from './multiuser-decision-server.mjs';
import {classifyUniverse,candidateShortlist} from './universe-scanner.mjs';
import {rivalGapBoard} from './rival-radar.mjs';
import {featureReadiness} from './feature-readiness.mjs';
import {archiveResponse} from './phase-one-server.mjs';
import {valueMetricNumber} from './domain.mjs';
import {publicNewsHeadlines} from './server.mjs';

const ROOT='https://fantasy.premierleague.com/api/';
const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;

/* Shared, process-local (per-instance, not distributed — same honestly
   documented limitation as multiuser-decision-server.mjs) bootstrap/fixture
   cache so every tool call in a burst of conversation turns does not each
   re-fetch Official FPL from scratch. */
export function createToolContext({fetcher=fetch,clock=Date.now,timeoutMs=9000}={}){
 const cache=new Map(),inflight=new Map();
 const decisionService=createPublicDecisionService({fetcher,clock});
 async function official(path,ttl=90000,byteLimit=6500000){
  const key='fpl:'+path,now=clock(),hit=cache.get(key);
  if(hit&&hit.expires>now)return hit.value;
  if(inflight.has(key))return inflight.get(key);
  const p=(async()=>{
   const res=await fetcher(ROOT+path,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(timeoutMs)});
   if(!res.ok)throw Error('UPSTREAM_'+res.status);
   const raw=await res.text();if(raw.length>byteLimit)throw Error('UPSTREAM_TOO_LARGE');
   const value=JSON.parse(raw);
   cache.set(key,{value,expires:clock()+ttl});
   while(cache.size>200)cache.delete(cache.keys().next().value);
   return value;
  })();
  inflight.set(key,p);
  try{return await p;}finally{inflight.delete(key);}
 }
 async function bootstrap(){
  const v=await official('bootstrap-static/',120000,6500000);
  if(!Array.isArray(v?.elements)||!Array.isArray(v?.events))throw Error('BAD_BOOTSTRAP');
  return v;
 }
 async function fixtures(){return official('fixtures/',120000,3500000);}
 return {official,bootstrap,fixtures,decisionService,clock};
}

function playerRow(p,teamsById){
 return {
  id:p.id,name:p.web_name,full_name:(p.first_name+' '+p.second_name).trim(),
  team:teamsById.get(p.team)?.short_name||null,
  position:['','GK','DEF','MID','FWD'][p.element_type]||null,
  price:num(p.now_cost)!==null?num(p.now_cost)/10:null,
  selected_by_percent:num(p.selected_by_percent),
  form:num(p.form),total_points:num(p.total_points),
  ep_next:num(p.ep_next),ep_this:num(p.ep_this),
  minutes:num(p.minutes),goals_scored:num(p.goals_scored),assists:num(p.assists),
  clean_sheets:num(p.clean_sheets),bonus:num(p.bonus),
  status:p.status,chance_of_playing_next_round:num(p.chance_of_playing_next_round),
  news:p.news||null,
  value_form:valueMetricNumber(p,'VALUE_FORM'),value_season:valueMetricNumber(p,'VALUE_SEASON'),
  source:'Official FPL',authority:'OFFICIAL_FPL'
 };
}

function findPlayers(elements,query){
 const q=String(query||'').trim().toLowerCase();
 if(!q)return [];
 return elements.filter(p=>(p.web_name||'').toLowerCase().includes(q)||
   (p.first_name+' '+p.second_name).toLowerCase().includes(q));
}

/* 1. get_player_intelligence — Official FPL facts for a named/ID'd player. */
export async function getPlayerIntelligence(ctx,{query,player_id}={}){
 try{
  const data=await ctx.bootstrap();
  const teamsById=new Map(data.teams.map(t=>[t.id,t]));
  let matches;
  if(Number.isFinite(Number(player_id)))matches=data.elements.filter(p=>p.id===Number(player_id));
  else matches=findPlayers(data.elements,query);
  if(!matches.length)return {ok:false,reason:'NO_MATCHING_PLAYER',query:query||player_id||null};
  return {ok:true,players:matches.slice(0,5).map(p=>playerRow(p,teamsById)),
   truncated:matches.length>5,match_count:matches.length};
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 2. compare_players — side-by-side Official FPL facts, no synthesized verdict. */
export async function comparePlayers(ctx,{queries=[]}={}){
 try{
  if(!Array.isArray(queries)||queries.length<2)return {ok:false,reason:'NEED_AT_LEAST_TWO_PLAYERS'};
  const data=await ctx.bootstrap();
  const teamsById=new Map(data.teams.map(t=>[t.id,t]));
  const rows=[];
  for(const q of queries.slice(0,6)){
   const hit=Number.isFinite(Number(q))?data.elements.find(p=>p.id===Number(q)):findPlayers(data.elements,q)[0];
   rows.push(hit?playerRow(hit,teamsById):{ok:false,query:q,reason:'NO_MATCHING_PLAYER'});
  }
  return {ok:true,players:rows};
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 3. scan_universe — classification only (universe-scanner.mjs); no new scores. */
export async function scanUniverse(ctx,{position=null,entry_squad_ids=[]}={}){
 try{
  const data=await ctx.bootstrap();
  const our15Ids=new Set((entry_squad_ids||[]).map(id=>String(Number(id))));
  const eligible=data.elements.filter(p=>['a','d'].includes(p.status)&&(!position||['','GK','DEF','MID','FWD'][p.element_type]===position));
  const eligibleIds=new Set(eligible.map(p=>String(p.id)));
  // universe-scanner.mjs's pure schema requires every id to be a non-empty
  // string (its own nonEmptyName() check) — ids are stringified here and
  // mapped back to Official's numeric ids only inside this tool.
  const classified=classifyUniverse(
   eligible.map(p=>({id:String(p.id),name:p.web_name,position:['','GK','DEF','MID','FWD'][p.element_type],price:p.now_cost/10})),
   {our15Ids,startingXiIds:new Set(),eligibleIds});
  if(!classified.ok)return {ok:false,reason:classified.reason};
  const playersById=new Map(eligible.map(p=>[String(p.id),{...p,position:['','GK','DEF','MID','FWD'][p.element_type],
   evidence_score:num(p.ep_next)}]));
  const shortlist=position?candidateShortlist(classified,playersById,{position,limit:15}):null;
  return {ok:true,eligible_count:eligible.length,classified_count:classified.entries.length,
   shortlist:shortlist?.ok?shortlist.shortlist.map(s=>({...s,player:playerRow(playersById.get(s.id),new Map(data.teams.map(t=>[t.id,t])))})):null,
   evidence_basis:'Official FPL ep_next (public advisory ranking, not Canonical V12)'};
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 4. analyze_squad — reuses the SAME public decision service as the dashboard;
   never builds a second scoring engine. */
export async function analyzeSquad(ctx,{entry_id,horizon=1}={}){
 const id=Number(entry_id);
 if(!Number.isSafeInteger(id)||id<1)return {ok:false,reason:'INVALID_ENTRY_ID'};
 try{
  const decision=await ctx.decisionService.get(id,horizon);
  if(decision.status==='unavailable')return {ok:false,reason:decision.reason||'DECISION_UNAVAILABLE'};
  return {ok:true,decision};
 }catch(error){
  const busy=error?.message==='BUSY';
  return {ok:false,reason:busy?'SERVICE_BUSY_RETRY_SHORTLY':'ENTRY_LOOKUP_FAILED',detail:String(error?.message||error)};
 }
}

/* 5. analyze_opponent — Official fixture difficulty for a team, plus rival
   gap if a mini-league sample is supplied (reuses rival-radar.mjs). */
export async function analyzeOpponent(ctx,{team_query,entry_id,league_rows}={}){
 try{
  const data=await ctx.bootstrap();
  const team=data.teams.find(t=>t.short_name?.toLowerCase()===String(team_query||'').toLowerCase()||
    t.name?.toLowerCase().includes(String(team_query||'').toLowerCase()));
  if(!team)return {ok:false,reason:'NO_MATCHING_TEAM',query:team_query||null};
  const fx=await ctx.fixtures();
  const upcoming=fx.filter(f=>!f.finished&&(f.team_h===team.id||f.team_a===team.id)).slice(0,5)
   .map(f=>({event:f.event,is_home:f.team_h===team.id,
    opponent:data.teams.find(t=>t.id===(f.team_h===team.id?f.team_a:f.team_h))?.short_name||null,
    difficulty:f.team_h===team.id?f.team_h_difficulty:f.team_a_difficulty}));
  const out={ok:true,team:{id:team.id,name:team.name,short_name:team.short_name,strength:team.strength},
   upcoming_fixtures:upcoming,source:'Official FPL'};
  if(Array.isArray(league_rows)&&league_rows.length&&Number.isFinite(Number(entry_id))){
   const gap=rivalGapBoard(league_rows,Number(entry_id));
   out.rival_gap=gap.ok?gap:{ok:false,reason:gap.reason};
  }
  return out;
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 6. simulate_transfers — surfaces the already-computed HOLD/one/two-transfer
   scenarios from the same decision service; does not invent a new plan. */
export async function simulateTransfers(ctx,{entry_id,horizon=1}={}){
 const squad=await analyzeSquad(ctx,{entry_id,horizon});
 if(!squad.ok)return squad;
 const {scenarios}=squad.decision;
 return {ok:true,entry_id:Number(entry_id),planning_gw:squad.decision.planning_gw,
  model_mode:squad.decision.source?.model_mode||null,
  hold:scenarios?.A||null,one_transfer:scenarios?.B||null,two_transfer:scenarios?.C||null,
  economics_status:squad.decision.economics_status,assumptions:squad.decision.assumptions};
}

/* 7. analyze_captaincy — captain/vice already selected by the same optimizer
   used for the public squad decision. */
export async function analyzeCaptaincy(ctx,{entry_id,horizon=1}={}){
 const squad=await analyzeSquad(ctx,{entry_id,horizon});
 if(!squad.ok)return squad;
 const hold=squad.decision.scenarios?.A;
 if(!hold)return {ok:false,reason:'NO_HOLD_SCENARIO'};
 try{
  const data=await ctx.bootstrap();
  const map=new Map(data.elements.map(p=>[p.id,p]));
  const cap=map.get(hold.captain),vice=map.get(hold.vice_captain);
  return {ok:true,captain:cap?{id:cap.id,name:cap.web_name,ep_next:num(cap.ep_next)}:null,
   vice_captain:vice?{id:vice.id,name:vice.web_name,ep_next:num(vice.ep_next)}:null,
   basis:'Official FPL ep_next, exact legal-XI optimizer (public advisory, not Canonical V12 unless model_mode says so)',
   model_mode:squad.decision.source?.model_mode||null};
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 8. analyze_mini_league — rival-radar.mjs on an already-fetched standings
   sample; this tool fetches the standings page itself (Official, read-only). */
export async function analyzeMiniLeague(ctx,{league_id,entry_id,page=1}={}){
 const lid=Number(league_id);
 if(!Number.isSafeInteger(lid)||lid<1)return {ok:false,reason:'INVALID_LEAGUE_ID'};
 try{
  const data=await ctx.official('leagues-classic/'+lid+'/standings/?page_standings='+(Number(page)||1),60000,2000000);
  if(Number(data?.league?.id)!==lid||!Array.isArray(data?.standings?.results))
   return {ok:false,reason:'LEAGUE_NOT_FOUND_OR_INVALID'};
  const records=data.standings.results.map(row=>({row}));
  const board=Number.isFinite(Number(entry_id))?rivalGapBoard(records,Number(entry_id)):null;
  return {ok:true,league:{id:data.league.id,name:data.league.name},
   has_next_page:Boolean(data.standings.has_next),page:Number(page)||1,
   standings:data.standings.results.map(r=>({entry:r.entry,name:r.entry_name,player:r.player_name,rank:r.rank,total:r.total,event_total:r.event_total})),
   rival_gap:board?.ok?board:(board?{ok:false,reason:board.reason}:null)};
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 9. plan_chips — discussion-only: there is no dedicated chip optimizer in
   this codebase, so this tool returns Official chip-availability facts and
   fixture congestion context, never a fabricated "best GW to play X". */
export async function planChips(ctx,{entry_id,chips_available=[]}={}){
 try{
  const data=await ctx.bootstrap();
  const upcoming=data.events.filter(e=>!e.finished).slice(0,8).map(e=>({id:e.id,name:e.name,deadline:e.deadline_time}));
  return {ok:true,scope:'DISCUSSION_ONLY_NO_DEDICATED_OPTIMIZER',
   chips_available:Array.isArray(chips_available)?chips_available:[],
   upcoming_gameweeks:upcoming,
   note:'No chip-timing optimizer exists in this codebase; this tool surfaces Official fixture/calendar facts for the model to reason over, it does not recommend a GW itself.'};
 }catch(error){return {ok:false,reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 10. get_football_news — reuses server.mjs's existing allowlisted public
   news aggregator; this tool fetches no new source of its own. */
export async function getFootballNews(ctx,{topic}={}){
 try{
  const headlines=await publicNewsHeadlines();
  const articles=(headlines?.sources||[]).flatMap(s=>(s.articles||[]).map(a=>({...a,feed:s.name,feed_type:s.type})));
  const q=String(topic||'').trim().toLowerCase();
  const filtered=q?articles.filter(a=>(a.title||'').toLowerCase().includes(q)):articles;
  return {ok:true,articles:filtered.slice(0,25),source_feeds:(headlines?.sources||[]).map(s=>({name:s.name,status:s.status})),
   authority:'ALLOWLISTED_PUBLIC_NEWS_FEEDS'};
 }catch(error){return {ok:false,reason:'NEWS_SOURCES_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 11. evaluate_predictions — reuses the SAME /api/forecast-archive evaluation
   pipeline (phase-one-server.mjs's archiveResponse, backed by the real
   evaluateForecast() MAE/by-position comparison against Official live data,
   fail-closed to "pending" until Official marks the gameweek finished AND
   data_checked). This tool does not build a second evaluation path. */
export async function evaluatePredictions(args={}){
 try{
  const gw=Number.isFinite(Number(args.gameweek))?Number(args.gameweek):null;
  const url='https://internal.ai-analyst/api/forecast-archive'+(gw?'?gw='+gw:'');
  const response=await archiveResponse(new Request(url,{method:'GET'}));
  const body=await response.json();
  if(body.status!=='ready')return {ok:false,reason:body.error||'FORECAST_ARCHIVE_UNAVAILABLE'};
  return {ok:true,gameweek:body.gameweek,archives:body.archives,results:body.results,
   note:'MAE/by-position results are only "final" once Official FPL marks the gameweek finished and data_checked; otherwise "pending"/"partial".'};
 }catch(error){return {ok:false,reason:'FORECAST_ARCHIVE_UNAVAILABLE',detail:String(error?.message||error)};}
}

/* 12. check_data_quality — feature-readiness.mjs + Official bootstrap health,
   same classifier the dashboard's own status surfaces already use. */
export async function checkDataQuality(ctx){
 try{
  const started=ctx.clock();
  const data=await ctx.bootstrap();
  const latency=ctx.clock()-started;
  const facts={http_status:200,valid:Array.isArray(data?.elements)&&data.elements.length>400,
   source_as_of:new Date().toISOString(),checked_at:new Date().toISOString()};
  const readiness=featureReadiness({facts});
  return {ok:true,readiness,bootstrap_latency_ms:latency,player_count:data.elements.length,
   events_count:data.events.length,authority:'OFFICIAL_FPL'};
 }catch(error){
  return {ok:true,readiness:featureReadiness({facts:null}),reason:'OFFICIAL_FPL_UNAVAILABLE',detail:String(error?.message||error)};
 }
}

export const TOOL_IMPLEMENTATIONS={
 get_player_intelligence:getPlayerIntelligence,
 compare_players:comparePlayers,
 scan_universe:scanUniverse,
 analyze_squad:analyzeSquad,
 analyze_opponent:analyzeOpponent,
 simulate_transfers:simulateTransfers,
 analyze_captaincy:analyzeCaptaincy,
 analyze_mini_league:analyzeMiniLeague,
 plan_chips:planChips,
 get_football_news:getFootballNews,
 evaluate_predictions:(ctx,args)=>evaluatePredictions(args),
 check_data_quality:checkDataQuality
};
