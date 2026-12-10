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
const dockIcons={dashboard:'<path d="M4 10.5 12 4l8 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M9 20v-6h6v6"/>',tim:'<path d="m8 5 4-2 4 2 3 1.5-2 4V20H7v-9.5l-2-4z"/><path d="M9 4.5a3 3 0 0 0 6 0"/>',transfers:'<path d="M4 8h14"/><path d="m15 5 3 3-3 3"/><path d="M20 16H6"/><path d="m9 13-3 3 3 3"/>',liga:'<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 6H5v1a4 4 0 0 0 4 4M16 6h3v1a4 4 0 0 1-4 4M12 12v4M8 20h8M9 16h6"/>',more:'<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>'};
bottomNav.innerHTML=[['dashboard','Home'],['tim','My Team'],['transfers','Transfers'],['liga','League'],['more','More']].map(([view,label])=>'<button type="button" data-mobile-view="'+view+'" aria-label="'+label+'"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+dockIcons[view]+'</svg><span>'+label+'</span></button>').join('');document.body.append(bottomNav);
const moreBackdrop=document.createElement('div');moreBackdrop.className='mobile-more-backdrop hidden';moreBackdrop.setAttribute('aria-hidden','true');document.body.append(moreBackdrop);
const moreSheet=document.createElement('section');moreSheet.className='mobile-more hidden';moreSheet.setAttribute('role','dialog');moreSheet.setAttribute('aria-modal','true');moreSheet.setAttribute('aria-labelledby','moreToolsTitle');moreSheet.setAttribute('aria-hidden','true');
moreSheet.innerHTML='<div class="more-head"><div><h2 id="moreToolsTitle">More tools</h2><p>Explore your FPL insights</p></div><button type="button" class="btn more-close" id="closeMore" aria-label="Close tools">Close ✕</button></div>'+primaryViews.filter(([v])=>['fixtures','labs','watchlist'].includes(v)).map(([v,l])=>'<button type="button" class="btn" data-goto="'+v+'">'+l+'</button>').join('')+navButtons.filter(b=>!primaryViews.some(([v])=>v===b.dataset.view)).map(b=>'<button type="button" class="btn" data-goto="'+b.dataset.view+'">'+esc(b.textContent.trim())+'</button>').join('');document.body.append(moreSheet);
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

