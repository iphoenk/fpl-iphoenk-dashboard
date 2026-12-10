/* BARATAYUDA X — Strategy Presets (pure, audit-only).
   Filters and re-ranks transfer suggestions that another function has
   already computed (advanced-planning.js's transferSuggestions(), shape
   {out, incoming, gain, horizon, remaining}) by a named risk tolerance.
   This computes no new projection or score of its own — it only decides,
   from fields that already exist on each suggestion, which of them fit a
   chosen risk appetite, and in what order to show them. V12 remains the
   sole decision authority; this is a client-side filter over an existing
   exploratory model's own output, already labeled elsewhere as such. */

export const STRATEGY_PRESETS=[
 {id:'conservative',label:'Conservative',description:'Short horizon, meaningful projected gain only. Fewer, safer-looking moves.',maxHorizon:2,minGain:2},
 {id:'balanced',label:'Balanced',description:'Moderate horizon, modest gain threshold. The default middle ground.',maxHorizon:4,minGain:1},
 {id:'aggressive',label:'Aggressive',description:'Longer horizon, any positive projected gain. More candidates, more uncertainty over a longer window.',maxHorizon:6,minGain:0}
];

function validSuggestion(s){
 return s&&s.out&&s.incoming&&Number.isFinite(s.gain)&&Number.isFinite(s.horizon)&&s.horizon>0;
}

export function applyStrategyPreset(suggestions,presetId){
 const preset=STRATEGY_PRESETS.find(p=>p.id===presetId);
 if(!preset)return {ok:false,reason:'UNKNOWN_PRESET'};
 if(!Array.isArray(suggestions))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 if(!suggestions.every(validSuggestion))return {ok:false,reason:'UNAVAILABLE_OR_INVALID'};
 const filtered=suggestions
  .filter(s=>s.horizon<=preset.maxHorizon&&s.gain>=preset.minGain)
  .sort((a,b)=>b.gain-a.gain);
 return {ok:true,presetId,preset,count:filtered.length,suggestions:filtered};
}
