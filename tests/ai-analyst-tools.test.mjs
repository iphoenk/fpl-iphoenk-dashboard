import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createToolContext,TOOL_IMPLEMENTATIONS} from '../ai-analyst-tools.mjs';

function bootstrapFixture(){
 return {
  events:[{id:14,is_next:false,finished:true,deadline_time:'2026-11-20T11:00:00Z'},
   {id:15,is_next:true,finished:false,deadline_time:'2026-12-12T13:30:00Z'}],
  teams:[{id:1,name:'Arsenal',short_name:'ARS',strength:4},{id:2,name:'Bournemouth',short_name:'BOU',strength:2}],
  elements:[
   {id:1,web_name:'Haaland',first_name:'Erling',second_name:'Haaland',team:1,element_type:4,
    now_cost:158,selected_by_percent:'77.1',form:'6.2',total_points:95,ep_next:'6.2',ep_this:'6.2',
    minutes:1249,goals_scored:18,assists:3,clean_sheets:0,bonus:12,status:'a',chance_of_playing_next_round:null,news:''},
   {id:2,web_name:'Palmer',first_name:'Cole',second_name:'Palmer',team:1,element_type:3,
    now_cost:95,selected_by_percent:'17.7',form:'2.8',total_points:60,ep_next:'3.5',ep_this:'3.5',
    minutes:900,goals_scored:5,assists:4,clean_sheets:0,bonus:4,status:'a',chance_of_playing_next_round:null,news:''},
   {id:3,web_name:'Gabriel',first_name:'Gabriel',second_name:'Magalhaes',team:1,element_type:2,
    now_cost:60,selected_by_percent:'20',form:'4',total_points:70,ep_next:'4.0',ep_this:'4.0',
    minutes:1300,goals_scored:3,assists:0,clean_sheets:7,bonus:5,status:'a',chance_of_playing_next_round:null,news:''}
  ]
 };
}

function mockFetcher({bootstrapGenerator=bootstrapFixture,fixturesData=[],leagueData=null}={}){
 return async(url)=>{
  const u=String(url);
  if(u.includes('bootstrap-static'))return new Response(JSON.stringify(bootstrapGenerator()),{status:200});
  if(u.includes('/fixtures/'))return new Response(JSON.stringify(fixturesData),{status:200});
  if(u.includes('leagues-classic'))return new Response(JSON.stringify(leagueData||{league:{id:0},standings:{results:[]}}),{status:200});
  return new Response('not found',{status:404});
 };
}

test('getPlayerIntelligence returns real-shaped facts for a matched query, never fabricated fields',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher()});
 const result=await TOOL_IMPLEMENTATIONS.get_player_intelligence(ctx,{query:'Haaland'});
 assert.equal(result.ok,true);
 assert.equal(result.players[0].name,'Haaland');
 assert.equal(result.players[0].position,'FWD');
 assert.equal(result.players[0].price,15.8);
 assert.equal(result.players[0].authority,'OFFICIAL_FPL');
});

test('getPlayerIntelligence fails closed (ok:false) for no match, never invents a player',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher()});
 const result=await TOOL_IMPLEMENTATIONS.get_player_intelligence(ctx,{query:'Nobody Such Player'});
 assert.equal(result.ok,false);
 assert.equal(result.reason,'NO_MATCHING_PLAYER');
});

test('comparePlayers reports a per-query miss rather than dropping or guessing the player',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher()});
 const result=await TOOL_IMPLEMENTATIONS.compare_players(ctx,{queries:['Haaland','Nobody']});
 assert.equal(result.ok,true);
 assert.equal(result.players[0].name,'Haaland');
 assert.equal(result.players[1].ok,false);
 assert.equal(result.players[1].reason,'NO_MATCHING_PLAYER');
});

test('scanUniverse correctly maps 1-indexed element_type (regression: off-by-one would mix positions)',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher()});
 const mid=await TOOL_IMPLEMENTATIONS.scan_universe(ctx,{position:'MID'});
 assert.equal(mid.ok,true);
 assert.equal(mid.eligible_count,1);
 assert.equal(mid.shortlist[0].player.position,'MID');
 assert.equal(mid.shortlist[0].player.name,'Palmer');
 const def=await TOOL_IMPLEMENTATIONS.scan_universe(ctx,{position:'DEF'});
 assert.equal(def.eligible_count,1);
 assert.equal(def.shortlist[0].player.position,'DEF');
 assert.equal(def.shortlist[0].player.name,'Gabriel');
});

test('analyzeOpponent rejects an unknown team rather than guessing a fixture list',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher()});
 const result=await TOOL_IMPLEMENTATIONS.analyze_opponent(ctx,{team_query:'Not A Real Club'});
 assert.equal(result.ok,false);
 assert.equal(result.reason,'NO_MATCHING_TEAM');
});

test('analyzeOpponent reads real upcoming-fixture difficulty for a matched team',async()=>{
 const fixturesData=[{event:15,team_h:1,team_a:2,team_h_difficulty:2,team_a_difficulty:4,finished:false}];
 const ctx=createToolContext({fetcher:mockFetcher({fixturesData})});
 const result=await TOOL_IMPLEMENTATIONS.analyze_opponent(ctx,{team_query:'Arsenal'});
 assert.equal(result.ok,true);
 assert.equal(result.team.short_name,'ARS');
 assert.equal(result.upcoming_fixtures[0].opponent,'BOU');
 assert.equal(result.upcoming_fixtures[0].difficulty,2);
});

test('analyzeMiniLeague rejects a league id the upstream does not recognize',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher({leagueData:{league:{id:999},standings:{results:[]}}})});
 const result=await TOOL_IMPLEMENTATIONS.analyze_mini_league(ctx,{league_id:314});
 assert.equal(result.ok,false);
 assert.equal(result.reason,'LEAGUE_NOT_FOUND_OR_INVALID');
});

test('analyzeMiniLeague surfaces real standings and rival gap for a valid league',async()=>{
 const leagueData={league:{id:314,name:'Overall'},standings:{has_next:false,results:[
  {entry:1,entry_name:'Alpha',player_name:'A',rank:1,total:120,event_total:60},
  {entry:2,entry_name:'Beta',player_name:'B',rank:2,total:100,event_total:55}
 ]}};
 const ctx=createToolContext({fetcher:mockFetcher({leagueData})});
 const result=await TOOL_IMPLEMENTATIONS.analyze_mini_league(ctx,{league_id:314,entry_id:1});
 assert.equal(result.ok,true);
 assert.equal(result.standings.length,2);
 assert.equal(result.rival_gap.ok,true);
 assert.equal(result.rival_gap.rivals[0].status,'BEHIND');
});

test('checkDataQuality fails closed to UNAVAILABLE readiness when Official FPL cannot be reached',async()=>{
 const ctx=createToolContext({fetcher:async()=>new Response('err',{status:500})});
 const result=await TOOL_IMPLEMENTATIONS.check_data_quality(ctx);
 assert.equal(result.ok,true);
 assert.equal(result.readiness.facts.status,'UNAVAILABLE');
});

test('planChips never recommends a gameweek itself; it is explicitly discussion-only',async()=>{
 const ctx=createToolContext({fetcher:mockFetcher()});
 const result=await TOOL_IMPLEMENTATIONS.plan_chips(ctx,{chips_available:['wildcard']});
 assert.equal(result.ok,true);
 assert.equal(result.scope,'DISCUSSION_ONLY_NO_DEDICATED_OPTIMIZER');
 assert.equal(result.upcoming_gameweeks[0].id,15);
});

test('evaluatePredictions fails closed when the forecast archive is unavailable',async()=>{
 const result=await TOOL_IMPLEMENTATIONS.evaluate_predictions();
 assert.equal(result.ok,false);
});
