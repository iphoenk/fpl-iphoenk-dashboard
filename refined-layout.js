// Shared connection gate; the original form keeps its validation and fetch handler.
document.querySelector('.brand strong').textContent='FPL iphoenk';
document.querySelector('.brand small').textContent='Your team. Your edge.';
document.querySelector('.side-label')?.remove();
const primaryViews=[['dashboard','Overview'],['tim','My Team'],['transfers','Transfers'],['fixtures','Fixtures'],['liga','Mini League'],['labs','Scout'],['watchlist','Watchlist']];
const nav=document.querySelector('.nav'),navButtons=[...nav.querySelectorAll('[data-view]')];
nav.replaceChildren();
for(const [view,label] of primaryViews){const b=navButtons.find(b=>b.dataset.view===view);b.querySelector('.nav-label').textContent=label;b.setAttribute('aria-label',label);nav.append(b);}
const advancedMenu=document.createElement('details');advancedMenu.className='advanced-menu';advancedMenu.innerHTML='<summary>More tools</summary>';
navButtons.filter(b=>!primaryViews.some(([v])=>v===b.dataset.view)).forEach(b=>advancedMenu.append(b));nav.append(advancedMenu);
const bottomNav=document.createElement('nav');bottomNav.className='mobile-bottom-nav';bottomNav.setAttribute('aria-label','Mobile navigation');
const dockIcons={
 dashboard:'<path d="M3.8 10.8 12 4l8.2 6.8"/><path d="M5.5 9.8v9.7h13V9.8"/><path d="M9.5 19.5v-5.7h5v5.7"/>',
 tim:'<circle cx="8" cy="9" r="2.3"/><circle cx="16" cy="9" r="2.3"/><circle cx="12" cy="6" r="2.5"/><path d="M3.8 18.7c.4-3 2-4.7 4.2-4.7 1 0 1.8.3 2.5.9"/><path d="M20.2 18.7c-.4-3-2-4.7-4.2-4.7-1 0-1.8.3-2.5.9"/><path d="M7.4 20c.3-4.4 2-6.5 4.6-6.5s4.3 2.1 4.6 6.5"/>',
 transfers:'<path d="M4 7.5h13.5"/><path d="m14.5 4.5 3 3-3 3"/><path d="M20 16.5H6.5"/><path d="m9.5 13.5-3 3 3 3"/>',
 liga:'<path d="M8 4h8v4.2a4 4 0 0 1-8 0z"/><path d="M8 6H5v1.2a4 4 0 0 0 3.7 4M16 6h3v1.2a4 4 0 0 1-3.7 4"/><path d="M12 12.2V17M8.5 20h7M9.5 17h5"/>',
 more:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'
};
bottomNav.innerHTML=[['dashboard','Home'],['tim','My Team'],['transfers','Transfers'],['liga','League'],['more','More']].map(([view,label])=>'<button type="button" data-mobile-view="'+view+'" aria-label="'+label+'"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+dockIcons[view]+'</svg><span>'+label+'</span></button>').join('');document.body.append(bottomNav);
const moreBackdrop=document.createElement('div');moreBackdrop.className='mobile-more-backdrop hidden';moreBackdrop.setAttribute('aria-hidden','true');document.body.append(moreBackdrop);
const moreSheet=document.createElement('section');moreSheet.className='mobile-more hidden';moreSheet.setAttribute('role','dialog');moreSheet.setAttribute('aria-modal','true');moreSheet.setAttribute('aria-labelledby','moreToolsTitle');moreSheet.setAttribute('aria-hidden','true');
const moreIcons={fixtures:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/>',labs:'<circle cx="10.5" cy="10.5" r="5.8"/><path d="m15 15 5 5"/>',watchlist:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',about:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',default:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'};
const moreButton=(view,label)=>'<button type="button" class="btn more-tool" data-goto="'+view+'"><svg class="more-tool-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(moreIcons[view]||moreIcons.default)+'</svg><span>'+esc(label)+'</span></button>';
moreSheet.innerHTML='<div class="more-head"><div><h2 id="moreToolsTitle">More</h2><p>All football intelligence tools</p></div><button type="button" class="btn more-close" id="closeMore" aria-label="Close tools">Close ✕</button></div>'+primaryViews.filter(([v])=>['fixtures','labs','watchlist'].includes(v)).map(([v,l])=>moreButton(v,l)).join('')+navButtons.filter(b=>!primaryViews.some(([v])=>v===b.dataset.view)).map(b=>moreButton(b.dataset.view,b.textContent.trim())).join('');document.body.append(moreSheet);
function setMoreOpen(open){
 const active=Boolean(open&&state.entry),trigger=bottomNav.querySelector('[data-mobile-view="more"]');
 moreSheet.classList.toggle('hidden',!active);moreBackdrop.classList.toggle('hidden',!active);
 moreSheet.setAttribute('aria-hidden',String(!active));trigger?.setAttribute('aria-expanded',String(active));
 document.body.classList.toggle('more-sheet-open',active);
 if(active)$('closeMore').focus({preventScroll:true});else if(moreSheet.contains(document.activeElement))trigger?.focus({preventScroll:true});
}
$('closeMore').onclick=()=>setMoreOpen(false);moreBackdrop.onclick=()=>setMoreOpen(false);
document.addEventListener('keydown',e=>{
 if(moreSheet.classList.contains('hidden'))return;
 if(e.key==='Escape'){e.preventDefault();setMoreOpen(false);return;}
 if(e.key!=='Tab')return;
 const buttons=[...moreSheet.querySelectorAll('button:not([disabled])')],first=buttons[0],last=buttons.at(-1);
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});
const connection=document.createElement('section');connection.id='connectionGate';connection.className='connection-gate';connection.setAttribute('role','dialog');connection.setAttribute('aria-modal','true');connection.setAttribute('aria-label','Connect FPL team');
connection.innerHTML='<div class="connection-brand">FPL <b>iphoenk</b><small>Your team. Your edge.</small></div><div class="connection-card"><button class="connection-close hidden" id="closeConnection" aria-label="Close">×</button><div class="connection-shirt"><svg class="icon"><use href="#i-shirt"/></svg></div><h1>Your team.<br>Sharper insight.</h1><p>Connect your FPL team to see your squad, mini league, and news for your chosen players.</p><div id="connectionFormHost"></div><div id="connectionFeedback" role="status" aria-live="polite"></div><small class="connection-privacy">No FPL password needed · Team saved in this browser</small></div>';
document.body.append(connection);$('connectionFormHost').append(entryFormNode,helpBoxNode);entryFormNode.querySelector('.entry-copy')?.remove();$('entrySubmit').textContent='Show my team →';$('helpButton').textContent='How to find your Entry ID';helpBoxNode.innerHTML='<strong>How to find your Entry ID</strong><ol><li>Open the Fantasy Premier League site and select <b>Points</b>.</li><li>Copy the team URL from the address bar.</li><li>Paste the URL or the number after <b>/entry/</b> into the field above.</li></ol><p>Example: …/entry/<b>1234567</b>/event/8 → ID <b>1234567</b></p>';
function openConnection(){connection.classList.remove('hidden');document.body.classList.add('connecting-team');$('closeConnection').classList.toggle('hidden',!state.entry);document.querySelector('.shell').inert=true;bottomNav.inert=true;if(state.entry)setTimeout(()=>$('entryInput').focus(),0);}
function closeConnection(){if(!state.entry)return;connection.classList.add('hidden');document.body.classList.remove('connecting-team');document.querySelector('.shell').inert=false;bottomNav.inert=false;}
$('closeConnection').onclick=closeConnection;
connection.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.entry)closeConnection();if(e.key==='Tab'){const nodes=[...connection.querySelectorAll('button,input,a')].filter(n=>!n.disabled&&n.getClientRects().length);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}});
entryFormNode.onsubmit=async function(e){e.preventDefault();state.manualEntryAttempt=true;const id=entryId($('entryInput').value);if(!id){$('connectionFeedback').textContent='Enter a valid Entry ID or FPL team URL.';return;}$('connectionFeedback').textContent='Connecting team…';$('entrySubmit').disabled=true;try{if(!state.bootstrap)await loadBase();await loadTeam(id,state.gw,{visit:false});if(String(state.entry?.id)===String(id))closeConnection();}catch(error){$('connectionFeedback').textContent=error.message+' Press Show my team to try again.';}finally{$('entrySubmit').disabled=false;$('entrySubmit').textContent='Show my team →';}};
const originalAlertForConnection=alertMessage;alertMessage=function(message){originalAlertForConnection(message);if(!connection.classList.contains('hidden'))$('connectionFeedback').textContent=message;};
const oldTeamContext=updateTeamContext;updateTeamContext=function(){oldTeamContext();if(state.entry){document.body.classList.add('has-team');$('closeConnection').classList.remove('hidden');}document.querySelectorAll('[data-mobile-view]').forEach(b=>b.classList.toggle('active',b.dataset.mobileView===state.view));};
const heroBeforeRefinement=updateDashboardHero;updateDashboardHero=function(){heroBeforeRefinement();document.querySelector('.hero-kicker').innerHTML='YOUR TEAM · GAMEWEEK '+(state.gw||'—');$('dashboardConnect').classList.add('hidden');$('editDashboardTeam').onclick=openConnection;const metrics=$('dashboardHeroStats').children;[4,5].forEach(i=>metrics[i]?.classList.add('secondary-metric'));if(state.picks)$('dashboardPlaying').innerHTML='<span>Bank '+money(state.picks.entry_history.bank)+' · '+currentSquad().filter(p=>p.status!=='a').length+' players flagged</span>';};
renderDashboardOverview=function(){
 if(!$('dashboardOverview'))return;
 // The decision-first card above owns the ONLY current XI + four-player bench.
 // This secondary Overview area adds distinct scouting and fixture analytics.
 const scouting=typeof dashboardPositionCards==='function'?dashboardPositionCards():'';
 const fixtures=typeof dashboardFixtureRuns==='function'?dashboardFixtureRuns():'';
 $('dashboardOverview').innerHTML=scouting+fixtures;

};
function personalizedNews(){const own=ownIds(),watch=new Set(ext.watch),trending=new Set([...allPlayers()].sort((a,b)=>(Number(b.transfers_in_event)||0)-(Number(a.transfers_in_event)||0)).slice(0,20).map(p=>p.id));const filter=ext.playerNewsFilter||'For You';const matches=id=>filter==='Squad'?own.has(id):filter==='Watchlist'?watch.has(id):filter==='Trending'?trending.has(id):own.has(id)||watch.has(id)||trending.has(id);const category=id=>own.has(id)?'MY SQUAD':watch.has(id)?'WATCHLIST':'TRENDING';const priority=id=>own.has(id)?0:watch.has(id)?1:2;
 const articleItems=(ext.news?.articles||[]).map(a=>{const players=(a.players||[]).filter(p=>state.players[p.element]?.web_name===p.web_name&&matches(p.element)).sort((a,b)=>priority(a.element)-priority(b.element));if(!players.length)return null;const ids=players.map(p=>p.element),id=ids.sort((a,b)=>priority(a)-priority(b))[0];return {key:a.url||a.headline,priority:priority(id),date:a.date||'',html:'<article class="news-rail-item"><span class="news-owned">'+category(id)+'</span><div class="news-player-top">'+players.slice(0,3).map(p=>'<button data-player="'+p.element+'">'+esc(p.web_name)+'</button>').join(' · ')+'</div><h3>'+(/^https:\/\//.test(a.url||'')?'<a target="_blank" rel="noopener" href="'+esc(a.url)+'">'+esc(a.headline)+' ↗</a>':esc(a.headline))+'</h3><small>Guardian · '+esc(a.date||'')+'</small></article>'};}).filter(Boolean);
 const updates=allPlayers().filter(p=>matches(p.id)&&p.news).map(p=>({key:'fpl-'+p.id,priority:priority(p.id),date:p.news_added||'',html:'<article class="news-rail-item"><span class="news-owned">'+category(p.id)+' · FITNESS</span><div class="news-player-top"><button data-player="'+p.id+'">'+esc(p.web_name)+'</button><span class="badge">'+(p.chance_of_playing_next_round==null?'Update':p.chance_of_playing_next_round+'%')+'</span></div><p>'+esc(p.news)+'</p><small>FPL · '+esc(state.teams[p.team]?.short_name)+(p.news_added?' · '+new Date(p.news_added).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'')+'</small></article>'}));
 const seen=new Set();return [...updates,...articleItems].sort((a,b)=>a.priority-b.priority||b.date.localeCompare(a.date)).filter(a=>{if(seen.has(a.key))return false;seen.add(a.key);return true;}).slice(0,8);
}
renderDashboardNews=function(){if(!$('dashboardNewsContent'))return;document.querySelector('.news-rail-heading').innerHTML='<div><h2>Player News</h2><p>Your players. Your priorities.</p></div>';const filter=ext.playerNewsFilter||'For You',items=personalizedNews();$('dashboardNewsContent').innerHTML='<div class="player-news-filters">'+['For You','Squad','Watchlist','Trending'].map(f=>'<button type="button" data-player-news-filter="'+f+'" class="'+(f===filter?'active':'')+'">'+f+'</button>').join('')+'</div>'+items.map(a=>a.html).join('')+(items.length?'':'<p class="news-rail-status">'+(filter==='Watchlist'&&!ext.watch.length?'Add players to your Watchlist to follow their news.':'No relevant news yet'+(ext.newsLoading?' · Headlines are loading.':'.'))+'</p>');document.querySelector('.news-rail-foot').textContent='Squad · Watchlist · Trending based on transfers in this GW';};
// The classic league selector previously populated on team connect without loading
// its standings. Open League using the team-scoped saved league or first membership.
let leagueFirstOpenPending=null;
function preferredTeamLeague(){
 const leagues=state.entry?.leagues?.classic||[];
 if(!leagues.length)return null;
 const saved=!state.visitingTeam?safeRead('fpl-iphoenk-league-'+state.entry.id,null):null;
 const candidates=[saved,$('leagueSelect')?.value,state.league?.league?.id,leagues[0]?.id];
 return candidates.map(Number).find(id=>Number.isInteger(id)&&id>0&&leagues.some(l=>Number(l.id)===id))||null;
}
function ensureLeagueOnEntry(){
 if(state.view!=='liga'||!state.entry)return;
 const id=preferredTeamLeague(),selector=$('leagueSelect');
 if(!id||!selector)return;
 selector.value=String(id);
 if(Number(state.league?.league?.id)===id)return;
 const key=state.entry.id+':'+id;
 if(leagueFirstOpenPending===key)return;
 leagueFirstOpenPending=key;
 Promise.resolve().then(()=>loadLeague(id,1)).catch(error=>alertMessage(error?.message||'Standings could not be loaded yet.'))
   .finally(()=>{if(leagueFirstOpenPending===key)leagueFirstOpenPending=null;});
}
const connectedLeagueOptions=renderLeagueOptions;renderLeagueOptions=function(){
 connectedLeagueOptions();
 if(state.entry){
  const id=preferredTeamLeague();if(id)$('leagueSelect').value=String(id);
  closeConnection();renderDashboardOverview();ensureLeagueOnEntry();
 }
};
const connectedShowView=showView;showView=function(view,options){
 connectedShowView(view,options);setMoreOpen(false);if(!state.entry)openConnection();else ensureLeagueOnEntry();
};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.mobileView){if(b.dataset.mobileView==='more')setMoreOpen(moreSheet.classList.contains('hidden'));else showView(b.dataset.mobileView);}
 if(b.dataset.playerNewsFilter){ext.playerNewsFilter=b.dataset.playerNewsFilter;renderDashboardNews();}
});
teamContext.onclick=()=>{showView('dashboard');openConnection();};$('focusEntry').onclick=openConnection;
document.querySelector('.dashboard-tabs').remove();document.querySelector('.dashboard-section-nav').remove();
openConnection();


const mobileBrand=document.createElement('div');mobileBrand.className='mobile-brand';mobileBrand.innerHTML='<strong>FPL iphoenk</strong><small>Your team. Your edge.</small>';document.querySelector('.topbar').prepend(mobileBrand);

