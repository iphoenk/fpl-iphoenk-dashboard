import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gameweekPlan,scaleAgainst,chipStates,strengthBand} from '../gameweek-plan.mjs';
import {planResponse} from './browser/gameweek-plan-response.mjs';
test('score scale: half the template is 0, template is 70, ceiling is 100, unknown stays null',()=>{
 assert.equal(scaleAgainst(25,50,80),0);assert.equal(scaleAgainst(10,50,80),0);
 assert.equal(scaleAgainst(50,50,80),70);assert.equal(scaleAgainst(80,50,80),100);assert.equal(scaleAgainst(95,50,80),100);
 assert.equal(scaleAgainst(null,50,80),null);assert.equal(scaleAgainst(40,0,80),null);assert.equal(strengthBand(null),null);
});
test('plan follows the decision scenarios exactly and keeps their unknown economics untouched',async()=>{
 const r=await planResponse(),p=r.gameweek_plan;
 assert.equal(p.status,'ready');assert.equal(p.horizon,3);assert.equal(p.canonical_v12,false);assert.equal(p.executable,false);
 for(const key of ['A','B','C']){
  const s=p.scenarios[key],source=r.scenarios[key];
  assert.equal(source.hit_points,null);assert.equal(source.net_gain,null);
  assert.equal(s.transfers,source.transfers);assert.equal(s.lineup.captain,source.captain);
  assert.deepEqual([...s.lineup.starting_xi].sort(),[...source.starting_xi].sort());
  assert.ok(s.strength.score>=0&&s.strength.score<=100);
  assert.equal(s.estimated_hit,4*Math.max(0,s.transfers-(p.free_transfers??1)));
 }
});
test('a better squad never scores lower on the starting XI',async()=>{
 const {scenarios:s}=(await planResponse()).gameweek_plan;
 assert.ok(s.B.strength.components.starting_xi>=s.A.strength.components.starting_xi);
});
test('stale model falls back to one official gameweek and leaves start probability out',async()=>{
 const p=(await planResponse({stale:true})).gameweek_plan;
 assert.equal(p.horizon,1);assert.equal(p.projection_basis,'OFFICIAL_EP_NEXT');
 assert.equal(p.scenarios.A.strength.components.start_security,null);
 assert.deepEqual(p.scenarios.A.strength.excluded_components,['start_security']);
});
test('after a Free Hit the plan and every scenario use the restored squad',async()=>{
 const normal=await planResponse(),fh=await planResponse({freeHit:true});
 assert.deepEqual(fh.gameweek_plan.warnings,['FREE_HIT_SQUAD_RESTORED']);
 assert.deepEqual(fh.team_state.squad.map(p=>p.element),normal.team_state.squad.map(p=>p.element));
 assert.deepEqual(fh.scenarios.A.starting_xi,normal.scenarios.A.starting_xi);
 assert.equal(fh.team_state.free_hit_restored,true);
 assert.equal(fh.team_state.squad_gameweek,fh.team_state.published_squad_gameweek-1);
});
test('chips: windows, use in the other half, last chance and unknown history',()=>{
 const chips=[{name:'bboost',start_event:1,stop_event:19},{name:'bboost',start_event:20,stop_event:38},{name:'3xc',start_event:1,stop_event:19}];
 const s=chipStates(chips,{chips:[{name:'3xc',event:4}]},19);
 assert.equal(s.bboost.status,'AVAILABLE');assert.equal(s.bboost.last_chance,true);
 assert.equal(s['3xc'].status,'USED');assert.equal(s.wildcard.status,'UNKNOWN');
 assert.equal(chipStates(chips,{chips:[{name:'bboost',event:4}]},20).bboost.status,'AVAILABLE');
 assert.equal(chipStates(chips,null,19).bboost.status,'UNKNOWN');
});
test('unavailable decisions never produce a plan',()=>{
 assert.equal(gameweekPlan({decision:{status:'unavailable'}}).status,'unavailable');
 assert.equal(gameweekPlan({decision:null}).status,'unavailable');
});
