import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyStrategyPreset,STRATEGY_PRESETS} from '../strategy-presets.mjs';

function s(gain,horizon){return {out:{id:1},incoming:{id:2},gain,horizon,remaining:0};}

test('STRATEGY_PRESETS exposes the three named risk tolerances',()=>{
 assert.deepEqual(STRATEGY_PRESETS.map(p=>p.id),['conservative','balanced','aggressive']);
});

test('conservative preset keeps only short-horizon, high-gain suggestions',()=>{
 const suggestions=[s(3,1),s(0.5,1),s(3,5)];
 const out=applyStrategyPreset(suggestions,'conservative');
 assert.equal(out.ok,true);
 assert.equal(out.count,1);
 assert.equal(out.suggestions[0].gain,3);
 assert.equal(out.suggestions[0].horizon,1);
});

test('aggressive preset allows a longer horizon and any positive gain, sorted by gain',()=>{
 const suggestions=[s(0.2,6),s(5,6),s(1,3)];
 const out=applyStrategyPreset(suggestions,'aggressive');
 assert.equal(out.ok,true);
 assert.equal(out.count,3);
 assert.deepEqual(out.suggestions.map(x=>x.gain),[5,1,0.2]);
});

test('fails closed on an unknown preset id instead of guessing a default',()=>{
 const out=applyStrategyPreset([s(3,1)],'yolo');
 assert.equal(out.ok,false);
 assert.equal(out.reason,'UNKNOWN_PRESET');
});

test('fails closed on malformed suggestion records',()=>{
 const out=applyStrategyPreset([{out:{id:1},incoming:{id:2},gain:'lots',horizon:1}],'balanced');
 assert.equal(out.ok,false);
 assert.equal(out.reason,'UNAVAILABLE_OR_INVALID');
});

test('fails closed on non-array input',()=>{
 assert.equal(applyStrategyPreset(null,'balanced').ok,false);
 assert.equal(applyStrategyPreset(undefined,'balanced').ok,false);
});
