/* Gameweek Plan: squad strength plus transfers, chip, lineup and captain on one page.
   Renders the gameweek_plan object of /api/decision. It ranks nothing itself. */
(function(){
 const PLAN_HORIZON=3;
 const planning=menuGroups.find(([group])=>group==='PLANNING');
 if(planning&&!planning[1].some(([id])=>id==='gwplan'))planning[1].unshift(['gwplan','Gameweek Plan']);
 advancedViews.add('gwplan');
 if(!$('view-gwplan')){const view=document.createElement('div');view.id='view-gwplan';view.className='page-view hidden';$('view-planner').after(view);}
 const CHIPS={wildcard:'Wildcard',freehit:'Free Hit',bboost:'Bench Boost','3xc':'Triple Captain'};
 const PARTS={starting_xi:'Starting XI',captain:'Captain',bench:'Bench',start_security:'Likely to start'};
 const plan={key:null,loading:false,report:null,error:null,route:null,request:0};
 const keyNow=()=>state.entry?.id&&state.next?.id?state.entry.id+':'+state.next.id:null;
 const name=id=>esc(state.players[id]?.web_name||'Unknown');
 const signed=(n,d=1)=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n),d);
 const plural=(n,word)=>n+' '+word+(n===1?'':'s');
 const doneKey=()=>'fpl-iphoenk-gwplan-'+keyNow();
 const done=()=>{const saved=safeRead(doneKey(),{});return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};};
 // Ticks belong to the exact advice shown: a different transfer or captain is a new step.
 const signature=(key,s)=>({transfers:'t:'+key+':'+(plan.report.scenarios[key]?.changes||[]).map(c=>c.out.id+'>'+c.in.id).join(','),
  chip:'c:'+(s.chips.recommended||'none'),lineup:'l:'+[...s.lineup.starting_xi].sort((a,b)=>a-b).join(',')+'|'+s.lineup.bench.join(','),
  captain:'a:'+s.lineup.captain+','+s.lineup.vice_captain});
 const gwRange=p=>'GW '+p.planning_gw+(p.horizon>1?'–'+Math.min(38,p.planning_gw+p.horizon-1):'');

 function validReport(report,entry,gw){
  const team=report?.team_state,ids=rows=>(rows||[]).map(p=>Number(p.element)).sort((a,b)=>a-b).join();
  return Number(report?.entry_id)===entry&&Number(report?.planning_gw)===gw&&
   report?.gameweek_plan?.contract==='PUBLIC_GAMEWEEK_PLAN_V1'&&
   (!team||Number(team.published_squad_gameweek)!==Number(state.gw)||ids(team.squad)===ids(state.picks?.picks));
 }
 async function load(){
  const key=keyNow();if(!key)return;
  const token=++plan.request,entry=Number(state.entry.id),gw=Number(state.next.id);
  Object.assign(plan,{key,loading:true,report:null,error:null,route:null});draw();
  try{
   const report=await api('decision?entry_id='+entry+'&horizon='+PLAN_HORIZON);
   if(token!==plan.request||keyNow()!==key)return;
   if(!validReport(report,entry,gw))throw Error('The plan is not available for this squad and gameweek yet.');
   plan.report=report;
  }catch(error){if(token===plan.request)plan.error=error?.message||'The plan could not be loaded.';}
  if(token===plan.request){plan.loading=false;draw();}
 }
 const step=(id,title,summary,body,checked)=>'<section class="gwp-step'+(checked?' is-done':'')+'" data-gwp-step="'+id+'"><header><div><h3>'+title+'</h3><p>'+summary+'</p></div>'+
  '<label class="gwp-check"><input type="checkbox" data-gwp-done="'+id+'"'+(checked?' checked':'')+'> Done<span class="sr-only"> '+title+'</span></label></header>'+body+'</section>';

 function strengthCard(p,key,s){
  const x=s.strength;
  if(!x)return panel('Squad strength',emptyState('A score needs projections and ownership data for the whole player pool, and that is not available right now.'));
  const base=p.scenarios.A.strength,diff=key!=='A'&&base?x.score-base.score:null;
  const ring='<div class="gwp-ring" role="img" aria-label="Squad strength '+x.score+' out of 100, '+x.band+'" style="--gwp:'+x.score+'"><strong>'+x.score+'</strong><span>/ 100</span></div>';
  const bars=Object.entries(PARTS).map(([id,label])=>{const v=x.components[id];
   return '<li><span>'+label+'</span><i aria-hidden="true"><b style="width:'+(v??0)+'%"></b></i><strong>'+(v??'n/a')+'</strong></li>';}).join('');
  const weak=s.weak_spots.length?'<div class="gwp-weak"><h3>Where points are missing</h3><ul>'+s.weak_spots.map(w=>'<li><button type="button" data-player="'+w.id+'">'+name(w.id)+'</button><span>'+fmt(w.xp,1)+' xP a week, popular picks in this position average '+fmt(w.template_xp,1)+'</span></li>').join('')+'</ul></div>':'';
  return panel('Squad strength','<div class="gwp-strength">'+ring+'<div class="gwp-verdict"><strong>'+x.band+(diff?' <em>'+signed(diff,0)+' vs holding</em>':'')+'</strong><p>About '+fmt(x.xp_per_gameweek,0)+' points a gameweek from your best XI. A team of the most-owned players projects '+fmt(x.template_xp_per_gameweek,0)+'.</p></div><ul class="gwp-bars">'+bars+'</ul></div>'+weak+
   '<details class="gwp-how"><summary>How the score works</summary><p>70 means level with a squad built from the most-owned players. 100 is the best legal squad with no budget limit. Starting XI counts for '+p.weights.starting_xi+'%, captain '+p.weights.captain+'%, likely to start '+p.weights.start_security+'% and bench '+p.weights.bench+'%.'+(x.excluded_components.length?' Start probabilities are missing today, so that part is left out and the rest is reweighted.':'')+'</p></details>',
   gwRange(p)+' · '+(p.projection_basis==='PUBLIC_MODEL'?'public projection model':'official FPL projection'));
 }
 function transferStep(p,key,s,checked){
  const source=plan.report.scenarios[key];
  const ft=p.free_transfers===null?'Free transfers unknown, one assumed':plural(p.free_transfers,'free transfer')+' from your published history';
  if(!s.transfers){
   const why=p.recommended==='A'?(p.scenarios.B?'No move clears +'+p.rules.min_net_gain+' xP after a hit.':'No affordable move improves this squad, or your bank balance is not public.'):'You chose to hold.';
   return step('transfers','Transfers','Keep all 15 players. '+why,'<p class="gwp-note">'+ft+'.</p>',checked);
  }
  const rows=source.changes.map(c=>{const a=p.players[c.out.id],b=p.players[c.in.id];const total=x=>x?fmt(x.xp.reduce((m,n)=>m+n,0),1)+' xP':'—';
   return '<li><button type="button" data-player="'+c.out.id+'"><small>Out</small><strong>'+esc(c.out.web_name)+'</strong><span>'+total(a)+'</span></button><i aria-hidden="true">→</i><button type="button" data-player="'+c.in.id+'"><small>In</small><strong>'+esc(c.in.web_name)+'</strong><span>'+total(b)+'</span></button></li>';}).join('');
  return step('transfers','Transfers','<b>'+signed(s.estimated_net_gain)+' xP</b> over '+gwRange(p)+(s.estimated_hit?', after an estimated −'+s.estimated_hit+' hit':', no hit expected'),
   '<ul class="gwp-moves">'+rows+'</ul><p class="gwp-note">'+ft+'. '+(source.bank_after_indicative===null?'':'About £'+fmt(source.bank_after_indicative,1)+'m left. ')+'Prices use the current market, so check your real selling prices in FPL.</p>',checked);
 }
 function chipStep(p,s,checked){
  const advice=s.chips,chosen=advice.options.find(o=>o.name===advice.recommended);
  const left=Object.entries(p.chips).filter(([,c])=>c.status==='AVAILABLE').map(([id])=>CHIPS[id]);
  const unknown=Object.values(p.chips).some(c=>c.status==='UNKNOWN');
  const summary=chosen?'Play <b>'+CHIPS[chosen.name]+'</b>, worth about '+fmt(chosen.now_xp,1)+' extra points.':advice.expiring.length?'Decide on <b>'+advice.expiring.map(id=>CHIPS[id]).join(', ')+'</b> now. It cannot be saved for later.':p.chips&&!left.length&&!unknown?'No chip to play.':'Save your chips this gameweek.';
  const rows=advice.options.filter(o=>p.chips[o.name].status!=='USED').map(o=>'<li><span>'+CHIPS[o.name]+'</span><div>'+o.weeks.map(w=>'<b'+(w.gw===o.best_gw&&o.weeks.length>1?' class="best"':'')+'><small>GW '+w.gw+'</small>'+signed(w.xp)+'</b>').join('')+'</div></li>').join('');
  const expiring=advice.expiring.length?'<p class="gwp-alert">Last chance: '+advice.expiring.map(id=>CHIPS[id]).join(', ')+' '+(advice.expiring.length===1?'expires':'expire')+' after GW '+p.planning_gw+'. You can play one chip per gameweek.</p>':'';
  return step('chip','Chip',summary,expiring+(rows?'<ul class="gwp-chips">'+rows+'</ul>':'')+'<p class="gwp-note">'+(unknown?'Chip status could not be confirmed. ':left.length?'Still available: '+left.join(', ')+'. ':'No chips left in this half of the season. ')+'Wildcard and Free Hit depend on a full rebuild, so they are not scored here. <button type="button" class="gwp-link" data-goto="chips">Open chip planner</button></p>',checked);
 }
 function lineupStep(p,s,checked){
  const l=s.lineup,c=s.changes,players=l.starting_xi.map(id=>state.players[id]).filter(Boolean);
  const gain=c.gain_vs_published,same=!c.start.length;
  const summary=same?'Your published XI is already the best one ('+esc(l.formation)+').':'Start '+c.start.map(name).join(', ')+(c.bench.length?' and bench '+c.bench.map(name).join(', '):'')+'.'+(gain>0?' <b>'+signed(gain)+' xP</b> with the captain below.':'');
  const risk=s.doubts.length?'<p class="gwp-alert">Check before the deadline: '+s.doubts.map(d=>name(d.id)+(d.chance!==null&&d.chance<100?' ('+d.chance+'% to play)':d.pstart!==null?' ('+Math.round(d.pstart*100)+'% to start)':'')).join(', ')+'.</p>':'';
  return step('lineup','Starting XI',summary,risk+'<div class="gwp-pitch">'+pitchFor(players,x=>p.players[x.id]?.xp?.[0]??null,l.captain)+'</div><ol class="gwp-bench" aria-label="Bench order">'+l.bench.map(id=>'<li><button type="button" data-player="'+id+'"><strong>'+name(id)+'</strong><span>'+fmt(p.players[id]?.xp?.[0],1)+' xP</span></button></li>').join('')+'</ol>',checked);
 }
 function captainStep(p,s,checked){
  const l=s.lineup,top=[...l.starting_xi].sort((a,b)=>p.players[b].xp[0]-p.players[a].xp[0]||a-b).slice(0,3);
  return step('captain','Captain','<b>'+name(l.captain)+'</b>, with '+name(l.vice_captain)+' as vice.'+(s.changes.captain_changed===true?' Your published captain is '+name(s.changes.published_captain)+'.':''),
   '<ul class="gwp-captains">'+top.map(id=>'<li><button type="button" data-player="'+id+'"><strong>'+name(id)+'</strong><span>'+fmt(p.players[id].xp[0]*2,1)+' xP as captain</span></button></li>').join('')+'</ul>',checked);
 }
 const routeLabel=n=>n?plural(n,'transfer'):'Hold';
 function draw(){
  const target=$('view-gwplan');if(!target||state.view!=='gwplan')return;
  if(!state.entry||!state.picks){target.innerHTML=panel('Gameweek Plan',emptyState('Connect your Entry ID to rate your squad and plan the next gameweek.'));return;}
  if(!state.next){target.innerHTML=panel('Gameweek Plan',emptyState('There is no upcoming gameweek to plan.'));return;}
  if(plan.loading){target.innerHTML=panel('Gameweek Plan','<div class="section-loading" role="status"><span class="loader"></span> Building your plan…</div>');return;}
  const p=plan.report?.gameweek_plan;
  if(plan.error||p?.status!=='ready'){target.innerHTML=panel('Gameweek Plan',emptyState(esc(plan.error||'Projections for your full squad are not available right now. No plan is shown instead of a guess.'))+'<button type="button" class="btn" data-gwp-retry>Try again</button>');return;}
  const key=plan.route&&p.scenarios[plan.route]?plan.route:p.recommended,s=p.scenarios[key],ticks=done(),now=signature(key,s);
  const is=id=>ticks[id]===now[id],count=Object.keys(now).filter(is).length;
  const routes=['A','B','C'].filter(k=>p.scenarios[k]).map(k=>{const r=p.scenarios[k];
   return '<button type="button" data-gwp-route="'+k+'" aria-pressed="'+(k===key)+'"><strong>'+routeLabel(r.transfers)+'</strong><span>'+(r.transfers?signed(r.estimated_net_gain)+' xP':'Roll it')+(r.strength?' · score '+r.strength.score:'')+'</span>'+(k===p.recommended?'<em>Suggested</em>':'')+'</button>';}).join('');
  const stale=p.horizon<PLAN_HORIZON?'<p class="gwp-alert">The '+PLAN_HORIZON+'-week model is out of date, so this plan only looks at GW '+p.planning_gw+' using official FPL projections.</p>':'';
  const freeHit=p.warnings.includes('FREE_HIT_SQUAD_RESTORED')?'<p class="gwp-note">You played Free Hit last gameweek. This plan uses the squad FPL restores for GW'+esc(p.planning_gw)+'.</p>':p.warnings.includes('FREE_HIT_SQUAD_PUBLISHED')?'<p class="gwp-alert">Your published squad was a Free Hit team. FPL has restored your earlier squad, so this plan may not match it.</p>':'';
  target.innerHTML=stale+freeHit+strengthCard(p,key,s)+
   '<div class="gwp-routes" role="group" aria-label="Transfer route">'+routes+'</div>'+
   panel('Your GW '+p.planning_gw+' plan','<div class="gwp-steps">'+transferStep(p,key,s,is('transfers'))+chipStep(p,s,is('chip'))+lineupStep(p,s,is('lineup'))+captainStep(p,s,is('captain'))+'</div>'+
    '<div class="gwp-actions"><a class="btn primary" href="https://fantasy.premierleague.com/my-team" target="_blank" rel="noopener noreferrer">Make changes in FPL ↗</a><button type="button" class="btn" data-gwp-copy>Copy plan</button><span role="status" id="gwpCopyStatus"></span></div>',
    '<span id="gwpProgress">'+count+' of 4 done</span>')+
   '<div class="adv-note">Based on your last published squad. Changes you made since then are not visible here, and nothing is saved to FPL. Projections are estimates, not canonical V12.</div>';
 }
 function planText(){
  const p=plan.report.gameweek_plan,key=plan.route||p.recommended,s=p.scenarios[key],l=s.lineup,plain=id=>state.players[id]?.web_name||'Unknown';
  const moves=(plan.report.scenarios[key].changes||[]).map(c=>c.out.web_name+' → '+c.in.web_name).join(', ');
  return ['GW '+p.planning_gw+' plan · '+(state.entry.name||'FPL team'),s.strength?'Squad strength: '+s.strength.score+'/100 ('+s.strength.band+')':null,'Transfers: '+(moves||'Hold'),
   'Chip: '+(CHIPS[s.chips.recommended]||'None'),'XI ('+l.formation+'): '+l.starting_xi.map(plain).join(', '),'Bench: '+l.bench.map(plain).join(', '),'Captain: '+plain(l.captain)+' · Vice: '+plain(l.vice_captain)].filter(Boolean).join('\n');
 }
 $('view-gwplan').addEventListener('click',async e=>{
  const route=e.target.closest('[data-gwp-route]');
  if(route){plan.route=route.dataset.gwpRoute;draw();$('view-gwplan').querySelector('[data-gwp-route="'+plan.route+'"]')?.focus({preventScroll:true});return;}
  if(e.target.closest('[data-gwp-retry]')){load();return;}
  if(e.target.closest('[data-gwp-copy]')){
   const status=$('gwpCopyStatus');
   try{await navigator.clipboard.writeText(planText());status.textContent='Plan copied';}catch{status.textContent='Copying is blocked in this browser';}
  }
 });
 $('view-gwplan').addEventListener('change',e=>{
  const id=e.target.dataset?.gwpDone;if(!id)return;
  const p=plan.report.gameweek_plan,key=plan.route||p.recommended,now=signature(key,p.scenarios[key]),ticks=done();
  if(e.target.checked)ticks[id]=now[id];else delete ticks[id];
  safeWrite(doneKey(),ticks);
  e.target.closest('.gwp-step').classList.toggle('is-done',e.target.checked);
  $('gwpProgress').textContent=Object.keys(now).filter(k=>ticks[k]===now[k]).length+' of 4 done';
 });
 const before=renderAdvanced;
 renderAdvanced=async function(view=state.view){
  if(view!=='gwplan')return before(view);
  if(keyNow()&&state.picks&&plan.key!==keyNow())return load();
  draw();
 };
 // A reload of the same team must fetch again; a new team changes the key by itself.
 document.addEventListener('fpl:decision-updated',()=>{if(plan.loading)return;plan.key=null;if(state.view==='gwplan')load();});
})();
