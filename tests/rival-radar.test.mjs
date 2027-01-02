import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rivalGapBoard} from '../rival-radar.mjs';

function row(entry,entry_name,total){return {row:{entry,entry_name,total}};}

test('rivalGapBoard ranks rivals by real total and classifies AHEAD/BEHIND/TIED',()=>{
 const records=[row(1,'Me',50),row(2,'Rival A',62),row(3,'Rival B',41),row(4,'Rival C',50)];
 const out=rivalGapBoard(records,1);
 assert.equal(out.ok,true);
 assert.equal(out.ownTotal,50);
 assert.deepEqual(out.rivals.map(r=>r.name),['Rival A','Rival C','Rival B']);
 assert.equal(out.rivals[0].status,'AHEAD');
 assert.equal(out.rivals[0].gap,12);
 assert.equal(out.rivals[1].status,'TIED');
 assert.equal(out.rivals[1].gap,0);
 assert.equal(out.rivals[2].status,'BEHIND');
 assert.equal(out.rivals[2].gap,-9);
 assert.deepEqual(out.summary,{ahead:1,behind:1,tied:1,sampleSize:4});
});

test('rivalGapBoard fails closed when own entry is not in the sample',()=>{
 const records=[row(2,'Rival A',62),row(3,'Rival B',41)];
 const out=rivalGapBoard(records,999);
 assert.equal(out.ok,false);
 assert.equal(out.reason,'OWN_ENTRY_NOT_IN_SAMPLE');
});

test('rivalGapBoard fails closed on malformed rows instead of guessing',()=>{
 const records=[row(1,'Me',50),{row:{entry:2,entry_name:'Rival A',total:'not-a-number'}}];
 const out=rivalGapBoard(records,1);
 assert.equal(out.ok,false);
 assert.equal(out.reason,'UNAVAILABLE_OR_INVALID');
});

test('rivalGapBoard fails closed with fewer than two records',()=>{
 assert.equal(rivalGapBoard([row(1,'Me',50)],1).ok,false);
 assert.equal(rivalGapBoard([],1).ok,false);
 assert.equal(rivalGapBoard(null,1).ok,false);
});
