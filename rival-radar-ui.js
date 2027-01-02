/* BARATAYUDA X — Rival Radar / Mini-League War Room.
   Reuses the existing, already-audited Mini League data pipeline
   (collectCompleteLeagueStandings / renderLeagueExtras in
   advanced-league.js) rather than re-fetching the same 20+ participants'
   picks and history a second time. No mock data: if the league has not
   been analyzed yet this session, this view says so and points at the
   Mini League page instead of fabricating a board. */
(function(){
 const miniLeagueGroup=menuGroups.find(([group])=>group==='MINI LEAGUE');
 if(miniLeagueGroup&&!miniLeagueGroup[1].some(([id])=>id==='rivals'))
  miniLeagueGroup[1].push(['rivals','Rival Radar']);
 advancedViews.add('rivals');
 if(!$('view-rivals')){const view=document.createElement('div');view.id='view-rivals';view.className='page-view hidden';$('view-planner').after(view);}

 function statusBadge(status){
  const cls=status==='AHEAD'?'warn':status==='BEHIND'?'ok':'';
  return '<span class="badge '+cls+'">'+status+'</span>';
 }

 function rivalGapTable(board){
  return '<div class="table-wrap"><table><thead><tr><th>Manager / team</th><th>Total</th><th>Gap</th><th>Status</th></tr></thead><tbody>'
   +board.rivals.map(r=>'<tr><td class="team-name">'+esc(r.name)+'</td><td>'+fmt(r.total)+'</td><td>'
    +(r.gap>0?'+':'')+fmt(r.gap)+'</td><td>'+statusBadge(r.status)+'</td></tr>').join('')
   +'</tbody></table></div>';
 }

 async function renderRivalRadar(target){
  if(!state.bootstrap){target.innerHTML=panel('Rival Radar',loading());return;}
  const leagueId=state.league?.league?.id;
  const sameLeague=leagueId!=null&&String(ext.leagueAnalyzedId)===String(leagueId)
   &&String(ext.leagueAnalyzedGw)===String(state.gw)&&Array.isArray(ext.leagueRecords);
  if(!sameLeague){
   target.innerHTML=panel('Rival Radar',emptyState('Open Mini League first to load this league’s standings and picks. Rival Radar reuses that real, verified data — it does not fetch its own separate copy.')
    +'<p class="muted" style="margin-top:10px"><a href="#liga">Go to Mini League &rarr;</a></p>');
   return;
  }
  if(!state.entry?.id){
   target.innerHTML=panel('Rival Radar',emptyState('Connect your Entry ID to see your position relative to the rest of the league.'));
   return;
  }
  // Count the whole league when every member loaded; otherwise say that this is only part of it.
  const whole=!!ext.leagueCoverage?.complete&&ext.leagueOwnRecords?.length>0;
  const board=rivalGapBoard(whole?ext.leagueOwnRecords:ext.leagueRecords,Number(state.entry.id));
  if(!board.ok){
   target.innerHTML=panel('Rival Radar',emptyState('Rival Radar is unavailable for this league right now ('+board.reason+').'));
   return;
  }
  target.innerHTML=panel('Mini-League War Room','<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">'
    +'<div class="stat"><div class="eyebrow">Ahead of you</div><div class="stat-num">'+board.summary.ahead+'</div></div>'
    +'<div class="stat"><div class="eyebrow">Behind you</div><div class="stat-num">'+board.summary.behind+'</div></div>'
    +'<div class="stat"><div class="eyebrow">Tied with you</div><div class="stat-num">'+board.summary.tied+'</div></div></div>',
    'Official total points, '+(whole?'all '+board.summary.sampleSize+' teams in the league.':'only the '+board.summary.sampleSize+' teams loaded on this league page. Counts are not the whole league.')+' No projection.')
   +panel('Rivals, ranked',rivalGapTable(board))
   +'<div class="adv-note">Classification of already-published league totals only — no independent score is computed here; V12 remains the sole decision authority.</div>';
 }

 const rivalRadarRenderBefore=renderAdvanced;
 renderAdvanced=async function(view=state.view){
  if(view==='rivals'){await renderRivalRadar($('view-rivals'));return;}
  return rivalRadarRenderBefore(view);
 };
})();
