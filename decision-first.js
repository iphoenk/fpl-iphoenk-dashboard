function publicFormationEvidence(s,planningGw,name){
  const esc1=x=>String(x??'').replace(/[&<>"']/g,'');
  const weeks=s.weeks||[{offset:0,...s}];
  if(!weeks.some(w=>w.formation_comparison?.length))return '';
  return '<details class="decision-optimizer"><summary>Compare 8 formations · XI &amp; bench</summary>'+
    '<p>Public xP optimizer: 550 legal XIs per squad and GW. Total = xP of the eleven starters plus one extra captain xP (captain counts twice). The bench is ordered by xP; autosub chances and vice-captain takeover are not modelled.</p>'+
    weeks.map(w=>'<details class="decision-optimizer-week"'+(weeks.length===1?' open':'')+'><summary>GW '+(planningGw+w.offset)+' · '+esc1(w.formation)+' · '+fmt(w.expected_points,2)+' xP</summary>'+
      '<div class="decision-formation-scroll" role="region" aria-label="Formation comparison GW '+(planningGw+w.offset)+'" tabindex="0"><table><caption>Eight formations · GW '+(planningGw+w.offset)+' · same scenario</caption><thead><tr><th scope="col">Formation</th><th scope="col">xP</th><th scope="col">Gap to best</th><th scope="col">Lineup</th></tr></thead><tbody>'+
      w.formation_comparison.map(row=>'<tr data-formation-row="'+esc1(row.formation)+'"'+(row.selected?' class="formation-selected"':'')+'><th scope="row">'+esc1(row.formation)+(row.selected?'<small>Selected</small>':'')+'</th><td>'+fmt(row.expected_points,2)+'</td><td>'+fmt(row.delta_vs_best,2)+'</td><td><details><summary>View XI &amp; bench</summary><p><strong>XI:</strong> '+row.starting_xi.map(name).join(' · ')+'</p><p><strong>Bench:</strong> '+row.bench.map(name).join(' · ')+'</p><p><strong>C:</strong> '+name(row.captain)+' · <strong>VC:</strong> '+name(row.vice_captain)+'</p></details></td></tr>').join('')+
      '</tbody></table></div></details>').join('')+'</details>';
}
/* END_FORMATION_EVIDENCE */
/* Decision-first dashboard: uses canonical FPL data; never synthesizes results. */
(function(){
  'use strict';
  const root=document.getElementById('dashboardLayout');
  if(!root||document.getElementById('decisionFirst'))return;
  const stage=document.createElement('section');
  stage.id='decisionFirst';
  stage.className='decision-first';
  stage.setAttribute('aria-label','Current team, selected league and next gameweek');
  root.querySelector('.team-hero')?.before(stage);
  const deep=document.createElement('details');
  deep.className='decision-deep';
  deep.innerHTML='<summary>Additional Overview analysis <span>Player news, formations, fixture runs and scouting</span></summary><div class="decision-deep-content"></div>';
  root.append(deep);
  const deepContent=deep.querySelector('.decision-deep-content');
  for(const selector of ['.overview-controls','.dashboard-brief','.overview-gw-switch','.approved-local-tabs','.next-gw-overview','.dashboard-columns','#dashboardPool']){
    const el=root.querySelector(':scope > '+selector);
    if(el)deepContent.append(el);
  }
  const safeName=(x)=>typeof esc==='function'?esc(String(x??'')):String(x??'').replace(/[&<>"']/g,'');
  const number=(n)=>n!==null&&n!==undefined&&n!==''&&Number.isFinite(Number(n))?fmt(Number(n)):'—';
  const leagueList=()=>state.entry?.leagues?.classic||[];
  const currentLeagueId=()=>{
    const leagues=leagueList();
    const saved=!state.visitingTeam&&state.entry?safeRead('fpl-iphoenk-league-'+state.entry.id,null):null;
    const possible=[saved,state.league?.league?.id,leagues[0]?.id].map(Number);
    return possible.find(id=>leagues.some(l=>Number(l.id)===id))||null;
  };
  const availability=(p)=>p?.status==='a'?'Available':p?.chance_of_playing_next_round!=null?String(p.chance_of_playing_next_round)+'%':'Check fitness';
  const chipName=(value)=>({wildcard:'Wildcard',freehit:'Free Hit',bboost:'Bench Boost','3xc':'Triple Captain'}[value]||'No active chip');
  // Official classic standings contain up to 50 teams per page. Show ten at a time.
  function leagueBlockStart(rank){const n=Number(rank);return Number.isInteger(n)&&n>0?Math.floor((n-1)/10)*10+1:1;}
  function leagueStandingsPage(block){return Math.floor((block-1)/50)+1;}
  function leagueBlockRows(rows,block){const i=(block-1)%50;return rows.slice(i,i+10);}
  const validLeagueNumber=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
  const snapshot={leagueId:null,entryId:null,blockStart:1,leader:null,own:null,local:null,loading:false,error:null,request:0};
  const standingsCache=new Map();
  const leagueMember=id=>leagueList().find(l=>Number(l.id)===Number(id));
  async function fetchStandingsPage(id,page){
    const key=id+':'+page+':'+state.gw,prev=standingsCache.get(key);
    if(prev&&Date.now()-prev.time<120000)return prev.promise;
    const promise=api('leagues-classic/'+id+'/standings/?page_standings='+page).then(data=>{
      if(Number(data?.league?.id)!==Number(id)||!Array.isArray(data?.standings?.results))throw Error('Standings data mismatch.');
      return data;
    }).catch(e=>{standingsCache.delete(key);throw e;});
    standingsCache.set(key,{time:Date.now(),promise});return promise;
  }
  async function refreshLeagueSnapshot(id=currentLeagueId(),block=null){
    if(!state.entry||!id||!leagueMember(id))return;
    const entryId=String(state.entry.id),member=leagueMember(id);
    const switched=Number(snapshot.leagueId)!==Number(id)||String(snapshot.entryId)!==entryId;
    const rank=validLeagueNumber(member.entry_rank);
    const start=block!==null?leagueBlockStart(block):switched?leagueBlockStart(rank):snapshot.blockStart;
    const token=++snapshot.request;
    Object.assign(snapshot,{leagueId:Number(id),entryId,blockStart:start,loading:true,error:null,local:null,
      ...(switched?{leader:null,own:null}:{})});
    renderDecision();
    try{
      // Page 1 supplies the leader; page 6 (for rank 274) supplies positions 271–280.
      const [top,local]=await Promise.all([fetchStandingsPage(id,1),fetchStandingsPage(id,leagueStandingsPage(start))]);
      if(token!==snapshot.request||String(state.entry?.id)!==entryId||currentLeagueId()!==Number(id))return;
      const head=top.standings.results[0],own=local.standings.results.find(x=>String(x.entry)===entryId)
        ||top.standings.results.find(x=>String(x.entry)===entryId)||snapshot.own;
      Object.assign(snapshot,{leader:Number(head?.rank)===1?head:null,own:own||null,local,loading:false,error:null});
    }catch(error){
      if(token!==snapshot.request)return;
      Object.assign(snapshot,{local:null,loading:false,error:error?.message||'Failed to load standings'});
    }
    renderDecision();
  }
  function changeLeagueBlock(direction){
    if(snapshot.loading)return;
    const start=snapshot.blockStart+Number(direction)*10;
    if(start<1)return;
    const current=snapshot.local,rows=current?.standings?.results||[];
    if(direction>0&&current&&!current.standings.has_next&&
       leagueStandingsPage(start)>leagueStandingsPage(snapshot.blockStart))return;
    if(direction>0&&current&&leagueStandingsPage(start)===leagueStandingsPage(snapshot.blockStart)&&!leagueBlockRows(rows,start).length)return;
    refreshLeagueSnapshot(currentLeagueId(),start);
  }
  function officialNextEvent(now=Date.now()){
    const future=(state.bootstrap?.events||[]).filter(event=>Number.isFinite(Date.parse(event.deadline_time))&&Date.parse(event.deadline_time)>now).sort((a,b)=>Date.parse(a.deadline_time)-Date.parse(b.deadline_time));
    return future[0]||state.next||null;
  }
  function preparationPhase(seconds){
    if(seconds<=0)return {key:'locked',label:'GAMEWEEK LOCKED'};
    if(seconds<3600)return {key:'final',label:'FINAL COUNTDOWN'};
    if(seconds<21600)return {key:'window',label:'DECISION WINDOW'};
    if(seconds<86400)return {key:'assessment',label:'FINAL ASSESSMENT'};
    if(seconds<=172800)return {key:'planning',label:'STRATEGIC PLANNING'};
    return {key:'early',label:'EARLY PREPARATION'};
  }
  function commandCenterCard(){
    const entry=state.entry||null,picks=state.picks||null,event=officialNextEvent(),history=picks?.entry_history||{};
    const report=entry&&publicPlan.entryId===Number(entry.id)&&publicPlan.gw===Number(event?.id)?publicPlan.report:null;
    const account=report?.team_state,scenario=report?.scenarios?.B||report?.scenarios?.A;
    const deadline=Date.parse(event?.deadline_time||''),seconds=Number.isFinite(deadline)?Math.max(0,Math.ceil((deadline-Date.now())/1000)):null;
    const phase=seconds===null?{key:'missing',label:'DEADLINE UNAVAILABLE'}:preparationPhase(seconds);
    const metric=(label,value,note='')=>'<div class="bx-command-metric"><span>'+safeName(label)+'</span><strong>'+safeName(value==null||value===''?'—':value)+'</strong>'+(note?'<small>'+safeName(note)+'</small>':'')+'</div>';
    const previous=Number(history.previous_overall_rank),rank=Number(entry?.summary_overall_rank??history.overall_rank);
    const movement=Number.isFinite(previous)&&Number.isFinite(rank)?previous-rank:null;
    const moneyValue=value=>Number.isFinite(Number(value))?'£'+(Number(value)/10).toFixed(1)+'m':'—';
    const ft=account?.free_transfers;
    const sourceStatus=report?.canonical_v12===true?'Canonical V12 verified':report?'Public advisory · non-canonical':publicPlan.loading?'Decision source loading':'Decision source unavailable';
    const action=scenario?.changes?.length?scenario.changes.map(change=>safeName(change.out.web_name)+' → '+safeName(change.in.web_name)).join(' · '):scenario?'Hold squad · optimize XI':'Open scouting and fixture intelligence';
    const identity=entry?'<div class="bx-command-identity"><small>01 / COMMAND CENTER</small><h1>'+safeName(entry.name||'FPL Team')+'</h1><p>FPL Entry ID '+safeName(entry.id)+' · Current GW '+safeName(state.gw||'—')+' · Next GW '+safeName(event?.id||'—')+'</p></div>':'<div class="bx-command-identity"><small>01 / COMMAND CENTER</small><h1>Public Football Intelligence</h1><p>Countdown, fixtures and scouting remain available without an FPL Entry ID.</p></div>';
    const countdown=Number.isFinite(deadline)?'<div class="bx-countdown" data-phase="'+phase.key+'"><div class="bx-countdown-top"><div><small>NEXT GAMEWEEK</small><strong>GW '+safeName(event?.id||'—')+'</strong></div><span id="bxPreparationPhase">'+phase.label+'</span></div><div class="bx-countdown-units" role="timer" aria-label="Time remaining until the next official FPL deadline"><div><strong id="bxDays">00</strong><span>DAYS</span></div><div><strong id="bxHours">00</strong><span>HOURS</span></div><div><strong id="bxMinutes">00</strong><span>MINUTES</span></div><div><strong id="bxSeconds">00</strong><span>SECONDS</span></div></div><p id="bxDeadlineLocal">'+safeName(new Date(deadline).toLocaleString(undefined,{dateStyle:'full',timeStyle:'short'}))+'</p></div>':'<div class="bx-countdown bx-countdown-missing" data-phase="missing"><strong>Official deadline unavailable</strong><p>The Official FPL schedule has not supplied a valid next deadline. Countdown values are not estimated.</p></div>';
    const metrics=entry?metric('GW points',history.points)+metric('Total points',entry.summary_overall_points??history.total_points)+metric('Overall rank',Number.isFinite(rank)?rank.toLocaleString():null,movement===null?'Rank movement unavailable':movement>0?'↑ '+movement.toLocaleString():movement<0?'↓ '+Math.abs(movement).toLocaleString():'No movement')+metric('Squad value',moneyValue(history.value))+metric('Public bank',moneyValue(history.bank),'Last published GW')+metric('Free transfers',ft==null?'Unavailable':String(ft),ft==null?'Not fabricated':(account?.free_transfers_source||'Public-history reconstruction'))+metric('Available chips','Unavailable','Not exposed by public Entry ID')+metric('Data freshness',state.bootstrap?'Official FPL loaded':'Unavailable'):metric('Target GW',event?.id||'—')+metric('Official deadline',Number.isFinite(deadline)?'Available':'Unavailable')+metric('Fixtures',state.fixtures?.length?'Available':'Loading')+metric('Entry ID','Optional');
    return '<section class="bx-command-center" aria-labelledby="bxCommandTitle">'+identity+countdown+'<div class="bx-command-metrics">'+metrics+'</div><div class="bx-command-brief"><div><small>AI DECISION BRIEF</small><h2 id="bxCommandTitle">'+safeName(action)+'</h2><p>'+safeName(entry?sourceStatus+' · Facts from Official FPL; projections and assumptions remain labelled.':'Connect a public Entry ID for squad-specific metrics, or continue with fixtures, Universe Scanner and AI Discussion where available.')+'</p></div><div class="bx-command-actions"><button type="button" data-goto="'+(entry?'planning':'fixtures')+'">'+(entry?'Review plan':'View fixtures')+' ↗</button><button type="button" data-goto="universe">Universe Scanner ↗</button></div></div></section>';
  }
  function intelligenceSection(){
    const primary=[
      ['ai','Diskusi AI','Live','Discuss the active GW with grounded tools'],
      ['labs','Player Explorer','Available','Project and filter the player pool'],
      ['market','Price Watch','Available','Track price risk and market movement'],
      ['liga','Mini-League','Available','Open standings and rival context']
    ];
    const advanced=[
      ['universe','Universe Scanner','Available','Screen the public player universe'],
      ['modelinsights','Tactical Intelligence','Available','Review model and match evidence'],
      ['playercompare','Player Comparison','Available','Compare players side by side'],
      ['rivals','Rival Radar','MVP','Read public mini-league rivals'],
      ['transfers','Transfer Lab','Available','Simulate legal transfer ideas'],
      ['planning','Captaincy Intelligence','Available','Review C and VC scenarios'],
      ['transfers','Strategy Presets','Available','Apply transfer risk presets'],
      ['chips','Chip Planner','Available','Plan chips without account mutation']
    ];
    const card=([view,title,status,copy])=>'<button type="button" '+(view==='ai'?'data-open-ai="true"':'data-goto="'+view+'"')+'><span>'+safeName(status)+'</span><strong>'+safeName(title)+'</strong><small>'+safeName(copy)+'</small></button>';
    return '<section class="bx-intelligence" aria-labelledby="bxIntelligenceTitle"><header><small>03 / FOOTBALL INTELLIGENCE</small><h2 id="bxIntelligenceTitle">Decision workspace</h2><p>Start with a task. Facts, projections and assumptions remain explicitly separated.</p></header><div class="bx-intelligence-grid bx-intelligence-primary">'+primary.map(card).join('')+'</div><details class="bx-intelligence-more"><summary>More intelligence <span>'+advanced.length+' tools</span></summary><div class="bx-intelligence-grid">'+advanced.map(card).join('')+'</div></details></section>';
  }
  function learningSection(){
    return '<section class="bx-learning" aria-labelledby="bxLearningTitle"><header><small>04 / LEARNING &amp; PERFORMANCE</small><h2 id="bxLearningTitle">Forecast accountability</h2><p>Only settled, pre-deadline forecasts are evaluated. Decision regret remains unavailable until decision snapshots exist.</p></header><div><button type="button" data-goto="accuracy"><strong>Forecast vs actual</strong><span>Historical accuracy and model benchmarking ↗</span></button><button type="button" data-goto="modelinsights"><strong>Model evidence</strong><span>Inspect sources, freshness and data quality ↗</span></button><article><strong>Learning Loop</strong><span>Partial · forecast archive available; decision evaluation not yet captured</span></article></div></section>';
  }
  function tickCommandCountdown(){
    if(document.hidden)return;
    const event=officialNextEvent(),deadline=Date.parse(event?.deadline_time||'');
    const root=document.querySelector('.bx-command-center');if(!root||!Number.isFinite(deadline))return;
    const total=Math.max(0,Math.ceil((deadline-Date.now())/1000)),phase=preparationPhase(total);
    const values={bxDays:Math.floor(total/86400),bxHours:Math.floor((total%86400)/3600),bxMinutes:Math.floor((total%3600)/60),bxSeconds:total%60};
    for(const [id,value] of Object.entries(values)){const el=document.getElementById(id);if(el)el.textContent=String(value).padStart(2,'0');}
    const phaseEl=document.getElementById('bxPreparationPhase');if(phaseEl)phaseEl.textContent=phase.label;
    root.querySelector('.bx-countdown')?.setAttribute('data-phase',phase.key);
  }
  function pitchCard(){
    const actualPitch=document.getElementById('pitch'),actualBench=document.getElementById('bench');
    const picks=state.picks?.picks||[];
    const starters=picks.filter(p=>p.position<=11);
    const outfield=[2,3,4].map(type=>starters.filter(p=>state.players[p.element]?.element_type===type).length);
    const formation=starters.length===11&&outfield.reduce((sum,count)=>sum+count,0)===10?outfield.join('-'):null;
    const cap=picks.find(p=>p.is_captain),vice=picks.find(p=>p.is_vice_captain);
    const flags=picks.map(p=>state.players[p.element]).filter(p=>p&&p.status!=='a');
    const history=state.picks?.entry_history||{},entry=state.entry||{};
    const gwPoints=history.points,totalPoints=entry.summary_overall_points??history.total_points;
    const overallRank=entry.summary_overall_rank??history.overall_rank,gwRank=history.rank;
    const previousOverall=history.previous_overall_rank;
    const rankChange=Number.isFinite(Number(previousOverall))&&Number.isFinite(Number(overallRank))?Number(previousOverall)-Number(overallRank):null;
    const stat=(label,value)=>'<div class="decision-team-stat"><span>'+label+'</span><strong>'+safeName(value===null||value===undefined||value===''?'—':String(value))+'</strong></div>';
    const squadValue=history.value,publicBank=history.bank;
    const moneyLabel=value=>Number.isFinite(Number(value))?'£'+(Number(value)/10).toFixed(1)+'m':'—';
    const summary='<div class="decision-team-summary"><div class="decision-team-identity"><strong>'+safeName(entry.name||'Current Team')+'</strong><small>Team ID: '+safeName(entry.id||'—')+'</small></div><div class="decision-team-finance"><div><span>Squad market value</span><strong>'+moneyLabel(squadValue)+'</strong></div><div><span>Public bank</span><strong>'+moneyLabel(publicBank)+'</strong></div></div><div class="decision-team-stats">'+stat('GW points',gwPoints)+stat('Total points',totalPoints)+stat('Overall rank',overallRank)+stat('GW rank',gwRank)+stat('OR change',rankChange===null?'—':(rankChange>0?'↑ ':rankChange<0?'↓ ':'')+Math.abs(rankChange))+'<div class="decision-team-chip"><span>Chip</span><strong>'+safeName(state.picks?.active_chip||'None')+'</strong></div></div>'+(state.scoreContext&&(state.scoreContext.warnings.length||state.scoreContext.finality!=='CHECKED')?'<p class="decision-score-basis" role="note">GW '+safeName(state.scoreContext.gameweek)+' · '+safeName(describeScoreBasis(state.scoreContext))+'</p>':'')+'</div>';
    const pitch=actualPitch?.innerHTML||'<div class="decision-empty">Starting XI is loading.</div>';
    const bench=actualBench?.innerHTML||'<div class="decision-empty">Bench is loading.</div>';
    return '<article class="decision-panel decision-team"><header class="decision-panel-head"><div><h2>Current Team'+(formation?'<span class="decision-formation" aria-label="Formation '+formation+'">'+formation+'</span>':'')+'</h2><p>Starting XI and bench from published GW '+safeName(state.gw||'—')+'</p></div></header>'+summary+
      '<div class="decision-pitch"><div class="pitch">'+pitch+'</div></div>'+
      '<div class="decision-bench"><strong>Bench · '+picks.filter(p=>p.position>11).length+' players</strong><div class="bench-row">'+bench+'</div></div>'+
      '</article>';
  }
  function leagueCard(){
    const leagues=leagueList(),selected=currentLeagueId(),member=leagueMember(selected),ownId=String(state.entry?.id||'');
    const active=Number(snapshot.leagueId)===Number(selected)&&String(snapshot.entryId)===ownId?snapshot:null;
    const rank=validLeagueNumber(active?.own?.rank)??validLeagueNumber(member?.entry_rank);
    const block=active?.blockStart??leagueBlockStart(rank),page=leagueStandingsPage(block);
    const local=active&&!active.loading&&active.local?active.local:null;
    const rows=local?leagueBlockRows(local.standings.results,block):[];
    const total=validLeagueNumber(active?.own?.total),leader=validLeagueNumber(active?.leader?.total);
    const gap=total!==null&&leader!==null?Math.max(0,leader-total):null;
    const options=leagues.map(l=>'<option value="'+Number(l.id)+'"'+(Number(l.id)===selected?' selected':'')+'>'+safeName(l.name)+'</option>').join('');
    const lines=rows.map(r=>{
      const previous=validLeagueNumber(r.last_rank),current=validLeagueNumber(r.rank);
      const delta=previous!==null&&current!==null?previous-current:null;
      return '<tr'+(String(r.entry)===ownId?' class="decision-mine" aria-current="true"':'')+'><td>'+number(r.rank)+'</td><td class="decision-team-name"><button data-team="'+Number(r.entry)+'">'+safeName(r.entry_name)+'</button></td><td>'+number(r.event_total)+'</td><td>'+number(r.total)+'</td><td>'+(delta===null?'—':delta>0?'↑ '+number(delta):delta<0?'↓ '+number(-delta):'—')+'</td></tr>';
    }).join('');
    const end=block+Math.max(0,rows.length?rows.length-1:9);
    const atEnd=local&&!local.standings.has_next&&!leagueBlockRows(local.standings.results,block+10).length&&leagueStandingsPage(block+10)>=page;
    const status=active?.loading?'Loading…':active?.error?'Failed to load':local?'Rank '+block+'–'+end+' · P '+page:'Standings not loaded';
    return '<article class="decision-panel decision-league"><header class="decision-panel-head"><div><h2>Mini-league Snapshot</h2><p>Ten teams around your rank in the selected league</p></div><button class="decision-link" data-goto="liga">Standings ↗</button></header>'+
      '<label class="decision-league-label" for="decisionLeagueSelect">Selected league</label><select id="decisionLeagueSelect"'+(!leagues.length?' disabled':'')+'>'+(!leagues.length?'<option>Connect an FPL team</option>':options)+'</select>'+
      '<div class="decision-league-kpis"><div><span>My rank</span><strong>'+number(rank)+'</strong></div><div><span>Gap to leader</span><strong>'+(gap!==null?number(gap)+' pts':'—')+'</strong></div><div><span>GW gross</span><strong>'+number(state.picks?.entry_history?.points)+'</strong>'+(Number(state.picks?.entry_history?.event_transfers_cost)>0?'<small>Hit −'+number(state.picks.entry_history.event_transfers_cost)+' · net '+number(Number(state.picks.entry_history.points)-Number(state.picks.entry_history.event_transfers_cost))+'</small>':'')+'</div></div>'+
      
      '<div id="decisionLeagueSwipe" class="decision-table-wrap" role="region" tabindex="0" aria-label="Ten-team standings; swipe horizontally to navigate rank ranges"><table><thead><tr><th>Rank</th><th>Team</th><th title="GW: gross points before transfer hits">GW</th><th>Total</th><th>Trend</th></tr></thead><tbody>'+(lines||'<tr><td colspan="5" class="decision-empty">'+(active?.loading?'Loading ten teams…':active?.error?'Could not load standings. Use the arrows to retry.':'Select a league to load teams')+'</td></tr>')+'</tbody></table></div>'+
      '<footer class="decision-foot decision-league-foot"><span class="decision-league-name" title="'+safeName(member?.name||'Classic League')+'">'+safeName(member?.name||'Classic League')+'</span><span class="decision-league-status" aria-live="polite" title="'+safeName(active?.error||'')+'">'+status+'</span><div class="decision-league-arrows" aria-label="Rank range navigation"><button type="button" data-league-block="-1" aria-label="Previous ten teams"'+(block===1||active?.loading?' disabled':'')+'>←</button><button type="button" data-league-block="1" aria-label="Next ten teams"'+(atEnd||active?.loading?' disabled':'')+'>→</button></div></footer></article>';
  }
  const publicPlan={entryId:null,gw:null,horizon:1,loading:false,report:null,error:null,request:0};
  function sameSquad(a,b){
    const left=(a||[]).map(p=>Number(p.element??p)).filter(Number.isInteger).sort((x,y)=>x-y);
    const right=(b||[]).map(p=>Number(p.element??p)).filter(Number.isInteger).sort((x,y)=>x-y);
    return left.length===15&&right.length===15&&left.every((id,i)=>id===right[i]);
  }
  function decisionMatchesActiveTeam(report,id,gw){
    const team=report?.team_state;
    if(!team)return true;
    return Number(team.requested_entry_id)===id&&Number(team.entry_id)===id&&
      Number(team.planning_gameweek)===gw&&sameSquad(team.squad,state.picks?.picks);
  }
  async function refreshPublicPlan(){
    const id=Number(state.entry?.id),gw=Number(state.next?.id);
    if(!id||!gw)return;
    const token=++publicPlan.request,selectedHorizon=publicPlan.horizon;
    Object.assign(publicPlan,{entryId:id,gw,loading:true,report:null,error:null});
    renderDecision();
    try{
      const report=await api('decision?entry_id='+id+'&horizon='+publicPlan.horizon);
      if(token!==publicPlan.request||Number(state.entry?.id)!==id||Number(state.next?.id)!==gw||selectedHorizon!==publicPlan.horizon)return;
      if(report?.status==='unavailable'){publicPlan.report=report;publicPlan.loading=false;renderDecision();return;}
      if(Number(report?.entry_id)!==id||Number(report?.planning_gw)!==gw||!decisionMatchesActiveTeam(report,id,gw)||
        !['PUBLIC_FPL_DETERMINISTIC_ADVISORY_V1','PUBLIC_FPL_MULTIGW_ADVISORY_V2'].includes(report?.contract)||report?.canonical_v12!==false||report?.monte_carlo!==false||
        (report.contract==='PUBLIC_FPL_MULTIGW_ADVISORY_V2'&&report.horizon!==selectedHorizon))throw Error('Invalid public decision context');
      publicPlan.report=report;
    }catch(error){if(token===publicPlan.request){publicPlan.report=null;publicPlan.error=error?.message||'Source not accessible';}}
    if(token===publicPlan.request){
      publicPlan.loading=false;renderDecision();
      // Single source of truth for transfer recommendations across the app:
      // any other card/page that claims a "best transfer" must read this,
      // not recompute its own ranking from a different model/snapshot.
      ext.publicDecision={entryId:publicPlan.entryId,gw:publicPlan.gw,report:publicPlan.report,error:publicPlan.error};
      document.dispatchEvent(new CustomEvent('fpl:decision-updated'));
      if(typeof renderDashboardBrief==='function')renderDashboardBrief();
    }
  }
  // V6 provenance chip. Source: backend source.v6.status only. V6 attests the Official FPL data feed
  // (identity consistency + freshness); it is NOT Canonical V12 readiness and does not validate projections.
  // Each status has its own glyph and border style so it is distinguishable without relying on colour.
  const V6_STATES={
    VERIFIED:{label:'Verified',glyph:'\u2713'},
    STALE:{label:'Stale',glyph:'\u25B2'},
    UNVERIFIED:{label:'Unverified',glyph:'?'},
    UNAVAILABLE:{label:'Unavailable',glyph:'\u2715'},
    NOT_REPORTED:{label:'Not reported',glyph:'\u2013'}
  };
  function v6Chip(report){
    const source=report?.source;
    if(!source||typeof source!=='object')return '';
    const raw=source.v6?.status,known=Object.prototype.hasOwnProperty.call(V6_STATES,raw)&&raw!=='NOT_REPORTED';
    const status=known?raw:'NOT_REPORTED',info=V6_STATES[status];
    const observed=known&&source.v6.observed_at?deviceDateTime(source.v6.observed_at):null;
    const when=observed&&observed!=='Tanggal belum tersedia'?' \u00b7 '+safeName(observed):'';
    const detail='V6 checks the integrity and freshness of the Official FPL data feed. It is not Canonical V12 readiness (independent of V12 readiness) and does not validate the projections.';
    return '<span class="decision-v6" data-v6-status="'+status+'" title="'+detail+'"><i aria-hidden="true">'+info.glyph+'</i> V6 data feed: <b>'+info.label+'</b>'+when+'</span>';
  }
  function planCard(){
    const gw=Number(state.next?.id),report=publicPlan.entryId===Number(state.entry?.id)&&publicPlan.gw===gw?publicPlan.report:null;
    const modelReady=report?.contract==='PUBLIC_FPL_MULTIGW_ADVISORY_V2';
    const actualHorizon=modelReady?Number(report.horizon):1;
    const weekLabel='GW '+gw+(actualHorizon>1?'–'+Math.min(38,gw+actualHorizon-1):'');
    const modelStamp=report?.evidence?.model_built_at?deviceDateTime(report.evidence.model_built_at):null;
    const generated=report?.generated_at?deviceDateTime(report.generated_at):null;
    const account=report?.team_state;
    const accountLine=account?'<small class="decision-plan-account">Free transfers: <strong>'+number(account.free_transfers)+'</strong> · Bank: <strong>'+money(account.bank)+'</strong> · Hit cost: '+(account.hit_cost==null?'not verified':number(account.hit_cost))+'</small>':'';
    const scope=publicPlan.loading?'Fetching Official FPL data…':modelReady?
      'Public model projection '+actualHorizon+' GW · not canonical V12':report?.status==='unavailable'?
      'Validated prediction not yet available':'Official FPL fallback, 1 GW coverage';
    const name=id=>safeName(state.players[id]?.web_name||'—');
    const missingReason=key=>{
      if(publicPlan.loading)return 'Loading official sources and validating scenarios…';
      if(publicPlan.error)return 'Failed to fetch data: '+safeName(publicPlan.error);
      if(report?.status==='unavailable')return 'Not available: '+safeName(report.reason||report.error||'Official FPL prediction incomplete');
      if(!report)return 'No validated data yet for this gameweek';
      if(report?.economics_status==='UNAVAILABLE'&&key!=='A')return 'Historical balance or public price not available; affordability cannot yet be assessed';
      return key==='A'?'Hold calculation not yet available':'No legal transfer package with a positive xP gain found yet';
    };
    const scenario=(key,label)=>{
      const s=report?.scenarios?.[key];
      if(!s)return '<div class="decision-scenario"><div class="decision-scenario-title"><strong>'+label+'</strong><span>—</span></div><p class="decision-scenario-move">'+missingReason(key)+'</p><small class="decision-scenario-note">No fabricated projection values</small></div>';
      const changes=s.changes?.length?s.changes.map(c=>safeName(c.out.web_name)+' → '+safeName(c.in.web_name)).join(' · '):'Keep all 15 players · optimize XI';
      const delta=s.transfers?' · Gross difference vs Hold '+(s.gross_gain_vs_hold>0?'+':'')+fmt(s.gross_gain_vs_hold,1)+' xP':'';
      return '<div class="decision-scenario"><div class="decision-scenario-title"><strong>'+label+'</strong><span>'+fmt(s.expected_points,1)+' xP</span></div>'+
        '<p class="decision-scenario-move">'+changes+'</p><div class="decision-scenario-bottom">'+
        '<div class="decision-captains"><span><b>C</b> '+name(s.captain)+'</span><span><b>VC</b> '+name(s.vice_captain)+'</span></div>'+
        '<button class="decision-action" data-goto="'+(s.transfers?'transfers':'planning')+'">Analysis ↗</button></div>'+
        '<small class="decision-scenario-note">'+weekLabel+' · Formation '+safeName(s.formation)+delta+' · '+(report?.team_state?.free_transfers!==null&&report?.team_state?.free_transfers!==undefined?'FT '+number(report.team_state.free_transfers)+' · hit cost remains unverified':'FT not verified')+'</small>'+publicFormationEvidence(s,gw,name)+'</div>';
    };
    const economicsLabel={PUBLIC_CURRENT_PRICE_PROXY_INDICATIVE:'Sale price proxy · verify before transfer',PUBLIC_HISTORICAL_INDICATIVE:'Historical price/bank · indicative',UNAVAILABLE:'Affordability not verified'}[report?.economics_status]|| (report?.economics_status?'Economics status · verify before transfer':report?.status==='unavailable'?'Projection unavailable':publicPlan.error?'Official data unavailable':'Awaiting official data');
    return '<article class="decision-panel decision-plan"><header class="decision-panel-head"><div><h2>Next GW Plan'+(gw?' · GW '+gw:'')+'</h2><p>'+safeName(scope)+' · no Monte Carlo</p>'+accountLine+'</div><button class="decision-link" data-goto="planning">Planner ↗</button></header>'+
      '<div class="decision-horizon"><label for="decisionHorizonSelect">Horizon</label><select id="decisionHorizonSelect" aria-label="Optimization horizon">'+[1,3,5].map(h=>'<option value="'+h+'"'+(publicPlan.horizon===h?' selected':'')+'>'+h+' GW</option>').join('')+'</select><span>'+(modelStamp?'Model '+safeName(modelStamp):generated?'Official '+safeName(generated):'Source being verified')+'</span></div>'+
      (report&&!modelReady&&publicPlan.horizon>1?'<p class="decision-fallback-notice">The '+publicPlan.horizon+' GW projection is not yet validated. The available result only uses 1 GW of Official FPL.</p>':'')+
      (report?.economics_status==='PUBLIC_CURRENT_PRICE_PROXY_INDICATIVE'?'<p class="decision-fallback-notice">B/C use the Official FPL market price as a proxy for the sale price, and the bank from the last published GW. <strong>This may not be affordable in your account.</strong> Verify the sale price and hit before transferring.</p>':'')+
      '<div class="decision-scenarios">'+scenario('A','A · Hold')+scenario('B','B · 1 Transfer')+scenario('C','C · 2 Transfers')+'</div>'+
      '<footer class="decision-foot"><span>'+safeName(economicsLabel)+'</span><span>Public data · Non-canonical · Gross gain, not net after hit</span>'+v6Chip(report)+'</footer></article>';
  }
  let fixturePageGw=null,fixtureTeamGw=null;
  function activeFixtureGw(){
    const selected=Number(state.gw);
    if(fixtureTeamGw!==selected){fixtureTeamGw=selected;fixturePageGw=selected;}
    return fixturePageGw||selected;
  }
  function fixtureWeekChoices(){
    const official=(state.bootstrap?.events||[]).map(e=>Number(e.id)).filter(n=>Number.isInteger(n)&&n>=1&&n<=38);
    return [...new Set(official.length?official:(state.fixtures||[]).map(f=>Number(f.event)).filter(n=>n>=1&&n<=38))].sort((a,b)=>a-b);
  }
  function decisionFixtureTicker(){
    const gw=activeFixtureGw(),fixtures=selectedGwFixtures(gw),choices=fixtureWeekChoices(),index=choices.indexOf(gw);
    const prev=index>0?choices[index-1]:null,after=index>=0&&index<choices.length-1?choices[index+1]:null;
    const navigation='<nav class="decision-fixture-nav" aria-label="Browse fixture gameweeks"><button type="button" data-fixture-step="-1" aria-label="Previous gameweek"'+(prev===null?' disabled':'')+'>‹</button><span>GW '+safeName(gw||'—')+'</span><button type="button" data-fixture-step="1" aria-label="Next gameweek"'+(after===null?' disabled':'')+'>›</button></nav>';
    const header='<header class="decision-panel-head decision-fixture-head"><div><h2>Fixtures & results</h2><p>Official FPL · local time (24h)</p></div><div class="decision-fixture-actions">'+navigation+'</div></header>';
    if(!fixtures.length)return '<article class="decision-panel decision-fixtures">'+header+'<div class="decision-empty">No Official FPL fixtures published for GW '+safeName(gw||'—')+'.</div></article>';
    const groups=[];
    for(const fixture of fixtures){
      const kickoff=fixture.kickoff_time?new Date(fixture.kickoff_time):null;
      const date=kickoff&&Number.isFinite(kickoff.getTime())?kickoff.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}):'Kickoff TBC';
      let group=groups.find(x=>x.date===date);
      if(!group){group={date,items:[]};groups.push(group);}
      group.items.push(fixture);
    }
    let projectedCount=0;
    const rows=groups.map(group=>'<div class="decision-fixture-date">'+safeName(group.date)+'</div>'+group.items.map(f=>{
      const home=state.teams[f.team_h],away=state.teams[f.team_a],phase=fixturePhase(f);
      const hasScore=f.team_h_score!=null&&f.team_a_score!=null,score=hasScore?f.team_h_score+' – '+f.team_a_score:null;
      const kickoff=f.kickoff_time?new Date(f.kickoff_time):null;
      const time=kickoff&&Number.isFinite(kickoff.getTime())?kickoff.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}):'TBC';
      const prediction=projectedFixtureXg(f);
      if(prediction)projectedCount++;
      const status=fixtureMatchStatus(f)||'';
      const primary=score||time;
      // A colored, accessible score conveys a confirmed FT or LIVE without a redundant line.
      // Pending states still display an explicit qualifier (not silently treated as final).
      const visibleStatus=status==='LIVE'||(status==='FT'&&hasScore)?'':status;
      const scoreClass=status==='FT'&&hasScore?'finished':status==='LIVE'?'live':visibleStatus?'pending':'';
      const scoreA11y=status==='FT'?'Full time score '+primary:status==='LIVE'?'Live match score '+primary:primary;
      const fixtureTeam=(team,side,estimate)=>{
        const full=safeName(team?.name||side),short=safeName(team?.short_name||team?.name||side);
        const badge=estimate==null?'':'<span class="decision-fixture-xg" title="Experimental pre-match xG estimate, derived from Official FPL season player xG and goalkeeper xGC. Not actual match xG.">Est. xG <b>'+fmt(estimate,2)+'</b></span>';
        const label='<strong class="decision-fixture-team-name" title="'+full+'"><span class="decision-fixture-team-full">'+full+'</span><span class="decision-fixture-team-short">'+short+'</span></strong>';
        return '<div class="decision-fixture-team '+side+'">'+(side==='away'?badge+label:label+badge)+'</div>';
      };
      return '<div class="decision-fixture-row">'+fixtureTeam(home,'home',prediction?.home)+
        '<div class="decision-fixture-center"><b class="decision-fixture-status '+scoreClass+'" title="'+safeName(status==='FT'?'Full time · Official FPL':status==='LIVE'?'Live match · Official FPL':status||'Scheduled kickoff')+'" aria-label="'+safeName(scoreA11y)+'">'+safeName(primary)+'</b>'+
        (visibleStatus?'<small title="Official FPL result not yet confirmed">'+safeName(visibleStatus)+'</small>':'')+
        '</div>'+fixtureTeam(away,'away',prediction?.away)+'</div>';
    }).join('')).join('');
    const footer='<footer class="decision-foot decision-fixture-foot"><span>'+fixtures.length+' matches · GW '+safeName(gw)+'</span>'+(projectedCount?'<span>xG: experimental pre-match estimate, not actual match xG</span>':'')+'</footer>';
    return '<article class="decision-panel decision-fixtures">'+header+'<div class="decision-fixture-list">'+rows+'</div>'+footer+'</article>';
  }
  function renderDecision(){
    if(!stage.isConnected)return;
    const ready=!!(state.entry&&state.picks);
    stage.hidden=false;
    stage.innerHTML=commandCenterCard()+(ready?'<div class="decision-primary">'+pitchCard()+leagueCard()+'</div>'+intelligenceSection()+decisionFixtureTicker()+planCard()+learningSection():intelligenceSection()+decisionFixtureTicker()+learningSection());
    tickCommandCountdown();
  }
  document.addEventListener('fpl-fixtures-updated',()=>{const current=stage.querySelector('.decision-fixtures');if(current)current.outerHTML=decisionFixtureTicker();});
  const initialHero=updateDashboardHero;
  updateDashboardHero=function(){initialHero();renderDecision();};
  const initialPitch=renderPitch;
  renderPitch=function(){initialPitch();renderDecision();};
  const initialLoadLeague=loadLeague;
  loadLeague=async function(id,page=1){
    const response=await initialLoadLeague(id,page);
    if(leagueMember(id)&&state.entry&&!state.visitingTeam){
      safeWrite('fpl-iphoenk-league-'+state.entry.id,Number(id));
      refreshLeagueSnapshot(Number(id));
    }
    renderDecision();return response;
  };
  const initialLoadTeam=loadTeam;
  loadTeam=async function(raw,gw=state.gw,options={}){
    const response=await initialLoadTeam(raw,gw,options);
    renderDecision();
    const id=currentLeagueId();
    if(state.entry&&id)refreshLeagueSnapshot(id);
    if(state.entry&&!state.visitingTeam)refreshPublicPlan();
    return response;
  };
  document.addEventListener('change',e=>{
    if(e.target?.id==='decisionHorizonSelect'){
      const h=Number(e.target.value);if([1,3,5].includes(h)){publicPlan.horizon=h;refreshPublicPlan();}return;
    }
    if(e.target?.id!=='decisionLeagueSelect')return;
    const id=Number(e.target.value);
    if(!leagueList().some(l=>Number(l.id)===id))return;
    if(!state.visitingTeam)safeWrite('fpl-iphoenk-league-'+state.entry.id,id);
    if(document.getElementById('leagueSelect'))document.getElementById('leagueSelect').value=id;
    refreshLeagueSnapshot(id);
  });
  document.addEventListener('click',e=>{
    if(e.target.closest?.('[data-open-ai]')){
      document.dispatchEvent(new CustomEvent('open-ai-analyst',{detail:{source:'decision-workspace'}}));
      return;
    }
    const stepButton=e.target.closest?.('.decision-fixtures [data-fixture-step]');
    if(stepButton){
      if(stepButton.disabled)return;
      const choices=fixtureWeekChoices(),current=activeFixtureGw(),index=choices.indexOf(current);
      const target=choices[index+Number(stepButton.dataset.fixtureStep)];
      if(Number.isInteger(target)){fixturePageGw=target;renderDecision();}
      return;
    }
    const b=e.target.closest?.('[data-league-block]');
    if(b){changeLeagueBlock(Number(b.dataset.leagueBlock));return;}
    if(e.target.closest?.('.decision-league [data-goto="liga"]')&&currentLeagueId())
      loadLeague(currentLeagueId(),leagueStandingsPage(snapshot.blockStart));
  });
  let touch=null;
  document.addEventListener('touchstart',e=>{
    if(e.touches.length===1&&e.target.closest?.('#decisionLeagueSwipe'))touch={x:e.touches[0].clientX,y:e.touches[0].clientY};
  },{passive:true});
  document.addEventListener('touchend',e=>{
    if(!touch||!e.target.closest?.('#decisionLeagueSwipe')){touch=null;return;}
    const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;
    touch=null;
    if(Math.abs(dx)>=55&&Math.abs(dx)>Math.abs(dy)*1.4)changeLeagueBlock(dx<0?1:-1);
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(!e.target.closest?.('#decisionLeagueSwipe')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();changeLeagueBlock(e.key==='ArrowRight'?1:-1);
  });
  setInterval(tickCommandCountdown,1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderDecision();tickCommandCountdown();}});
  renderDecision();
})();
