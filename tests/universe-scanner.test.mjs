import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyUniverse,venOverlay,candidateShortlist} from '../universe-scanner.mjs';

const players=[
 {id:'p1',name:'A',position:'MID',price:7.0},
 {id:'p2',name:'B',position:'MID',price:6.4},
 {id:'p3',name:'C',position:'FWD',price:8.0},
 {id:'p4',name:'D',position:'DEF',price:5.2},
];
const our15Ids=new Set(['p1','p4']);
const startingXiIds=new Set(['p1']);
const eligibleIds=new Set(['p1','p2','p3','p4']);

test('classifies owned-starting, owned-bench, not-owned and excluded groups',()=>{
 const r=classifyUniverse(players,{our15Ids,startingXiIds,eligibleIds});
 assert.equal(r.ok,true);
 const byId=Object.fromEntries(r.entries.map(e=>[e.id,e]));
 assert.deepEqual(byId.p1,{id:'p1',ok:true,group:'OUR15',reasons:['OWNED_STARTING']});
 assert.deepEqual(byId.p4,{id:'p4',ok:true,group:'OUR15',reasons:['OWNED_BENCH']});
 assert.deepEqual(byId.p2,{id:'p2',ok:true,group:'UNIVERSE_CANDIDATE',reasons:['NOT_OWNED']});
});

test('excludes players outside the eligible universe without guessing a reason',()=>{
 const r=classifyUniverse(players,{our15Ids,startingXiIds,eligibleIds:new Set(['p1','p4'])});
 const p2=r.entries.find(e=>e.id==='p2');
 assert.equal(p2.group,'EXCLUDED');assert.deepEqual(p2.reasons,['OUTSIDE_ELIGIBLE_UNIVERSE']);
});

test('invalid player record is flagged, not silently dropped',()=>{
 const r=classifyUniverse([...players,{id:'p5',name:'',position:'MID',price:5}],{our15Ids,startingXiIds,eligibleIds});
 assert.equal(r.entries.find(e=>e.id==='p5').ok,false);
});

test('Venn overlay regions match set membership and reject inconsistent XI',()=>{
 const v=venOverlay({our15Ids,startingXiIds,eligibleIds});
 assert.equal(v.ok,true);
 assert.deepEqual(v.regions.ourBench,['p4']);
 assert.deepEqual(v.regions.ourStartingXi,['p1']);
 assert.deepEqual(v.regions.eligibleNotOwned,['p2','p3']);
 const bad=venOverlay({our15Ids,startingXiIds:new Set(['p1','p9']),eligibleIds});
 assert.equal(bad.ok,false);assert.equal(bad.reason,'STARTING_XI_NOT_SUBSET_OF_OUR15');
});

test('shortlist ranks only by caller-supplied evidence score, never invents one',()=>{
 const classified=classifyUniverse(players,{our15Ids,startingXiIds,eligibleIds});
 const byId=new Map([
  ['p2',{position:'MID',evidence_score:0.81}],
  ['p3',{position:'FWD',evidence_score:0.5}],
 ]);
 const r=candidateShortlist(classified,byId,{position:'MID',limit:5});
 assert.equal(r.ok,true);
 assert.equal(r.shortlist.length,1);
 assert.equal(r.shortlist[0].id,'p2');
 assert.equal(candidateShortlist(classified,byId,{position:'XXX',limit:5}).ok,false);
});
