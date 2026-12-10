import test from 'node:test';
import assert from 'node:assert/strict';
import {sameDecisionContext,presentationState,reconcileTransferNumbers,haulConcentrationFlag,rivalRelativeGain,forecastAccuracy} from '../baratayuda-x-foundation.mjs';
const now=Date.parse('2026-12-10T00:00:00Z');
const c={entry_id:1,planning_gw:15,horizon:1,source_squad_gw:14,season:'2026-27',input_fingerprint:'abc',revision:'rev1'};
const s={context:c,built_at:'2026-12-09T23:00:00Z',expires_at:'2026-12-10T01:00:00Z',authority:'CANONICAL_V12',status:'ready',gate:'ACT',account_verified:true,economics_verified:true};
test('context identity matches every field',()=>{assert.equal(sameDecisionContext(c,{...c}),true);for(const k of Object.keys(c))assert.equal(sameDecisionContext(c,{...c,[k]:null}),false)});
test('cross entry, GW, horizon and revision blocked',()=>{for(const p of [{entry_id:2},{planning_gw:16},{horizon:3},{revision:'rev2'}])assert.equal(presentationState(s,{...c,...p},now).status,'BLOCK')});
test('canonical ACT requires verified economics',()=>{assert.equal(presentationState(s,c,now).status,'ACT');assert.equal(presentationState({...s,economics_verified:false},c,now).status,'BLOCK');assert.equal(presentationState({...s,account_verified:false},c,now).status,'BLOCK')});
test('public decision cannot appear as ACT',()=>assert.equal(presentationState({...s,authority:'PUBLIC'},c,now).status,'ADVISORY_ONLY'));
test('stale, future, degraded and missing gate blocked',()=>{for(const p of [{expires_at:'2026-12-10T00:00:00Z'},{built_at:'2026-12-10T00:01:00Z'},{status:'degraded'},{gate:null}])assert.equal(presentationState({...s,...p},c,now).status,'BLOCK')});
test('transfer audit accepts reconciled net and blocks contradictory display',()=>{assert.equal(reconcileTransferNumbers(56.3,55.1,0,-1.2).ok,true);assert.equal(reconcileTransferNumbers(56.3,55.1,0,1.4).ok,false);assert.equal(reconcileTransferNumbers(50,56,4,2).ok,true);assert.equal(reconcileTransferNumbers(50,56,null,6).ok,false);assert.equal(reconcileTransferNumbers(50,56,2,4).ok,false)});

test('one-haul concentration is flagged, not judged',()=>{
 const haul=haulConcentrationFlag([{points:2,actual_minutes:90},{points:1,actual_minutes:90},{points:15,actual_minutes:90}]);
 assert.equal(haul.ok,true);assert.equal(haul.singleMatchDriven,true);
 const even=haulConcentrationFlag([{points:6,actual_minutes:90},{points:5,actual_minutes:90},{points:7,actual_minutes:90}]);
 assert.equal(even.singleMatchDriven,false);
 assert.equal(haulConcentrationFlag([]).ok,false);
 assert.equal(haulConcentrationFlag([{points:3,actual_minutes:null}]).ok,false);
 const blank=haulConcentrationFlag([{points:0,actual_minutes:0}]);
 assert.equal(blank.ok,true);assert.equal(blank.concentration,0);
});

test('rival gap requires published same-context picks on both sides',()=>{
 const ours={context:c,published:true,effective_points:56.3,captain_multiplier:2};
 const rival={context:c,published:true,effective_points:48.1,captain_multiplier:3};
 assert.equal(rivalRelativeGain(ours,rival).ok,true);
 assert.equal(rivalRelativeGain(ours,rival).gap,56.3-48.1);
 assert.equal(rivalRelativeGain({...ours,published:false},rival).ok,false);
 assert.equal(rivalRelativeGain(ours,{...rival,context:{...c,planning_gw:16}}).ok,false);
 assert.equal(rivalRelativeGain(ours,{...rival,captain_multiplier:4}).ok,false);
});

test('forecast accuracy requires frozen, finalized entries and reports mae/bias/rmse',()=>{
 const good=forecastAccuracy([{predicted:6,actual:4,frozen_before_deadline:true,finalized:true},{predicted:3,actual:5,frozen_before_deadline:true,finalized:true}]);
 assert.equal(good.ok,true);assert.equal(good.n,2);assert.equal(good.mae,2);assert.equal(good.bias,0);
 assert.equal(forecastAccuracy([]).ok,false);
 assert.equal(forecastAccuracy([{predicted:6,actual:4,frozen_before_deadline:false,finalized:true}]).ok,false);
 assert.equal(forecastAccuracy([{predicted:6,actual:4,frozen_before_deadline:true,finalized:false}]).ok,false);
});
