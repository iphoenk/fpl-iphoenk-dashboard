import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aggregateForecastHistory} from '../learning-loop.mjs';

function finalGw(gw,rows){return {gw,status:'final',rows};}
function pendingGw(gw){return {gw,status:'pending',rows:[]};}

test('aggregates settled gameweeks across sources with real MAE/bias/RMSE',()=>{
 const result=aggregateForecastHistory({
  'official-fpl':[
   finalGw(8,[{predicted:5,actual:5},{predicted:3,actual:1}]),
   finalGw(9,[{predicted:2,actual:4}])
  ],
  'fpl-iphoenk-python-v1':[
   finalGw(8,[{predicted:4,actual:6}])
  ]
 });
 assert.equal(result.ok,true);
 assert.deepEqual(result.bySource['official-fpl'].gwsIncluded,[8,9]);
 assert.equal(result.bySource['official-fpl'].accuracy.ok,true);
 assert.equal(result.bySource['official-fpl'].accuracy.n,3);
 // errors: 0, 2, -2 -> mae=4/3, bias=0, rmse=sqrt(8/3)
 assert.ok(Math.abs(result.bySource['official-fpl'].accuracy.mae-4/3)<1e-9);
 assert.ok(Math.abs(result.bySource['official-fpl'].accuracy.bias-0)<1e-9);
 assert.equal(result.bySource['fpl-iphoenk-python-v1'].accuracy.n,1);
});

test('excludes pending/partial gameweeks and rows with no settled actual',()=>{
 const result=aggregateForecastHistory({
  'official-fpl':[
   finalGw(8,[{predicted:5,actual:null},{predicted:3,actual:1}]),
   pendingGw(9)
  ]
 });
 assert.equal(result.ok,true);
 assert.deepEqual(result.bySource['official-fpl'].gwsIncluded,[8]);
 assert.equal(result.bySource['official-fpl'].gwsFetched,2);
 assert.equal(result.bySource['official-fpl'].accuracy.n,1);
});

test('fails closed when no gameweek anywhere is final',()=>{
 const result=aggregateForecastHistory({'official-fpl':[pendingGw(9)]});
 assert.equal(result.ok,false);
 assert.equal(result.reason,'NO_SETTLED_GAMEWEEKS');
});

test('fails closed on invalid or empty input rather than guessing',()=>{
 assert.equal(aggregateForecastHistory(null).ok,false);
 assert.equal(aggregateForecastHistory([]).ok,false);
 assert.equal(aggregateForecastHistory({}).ok,false);
});
