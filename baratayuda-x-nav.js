// BARATAYUDA X — unified navigation (visual transformation, milestone 1).
//
// Root cause this replaces: five earlier nav generations (the hand-authored
// sidebar .nav in ui.html, refined-layout.js's advanced-menu/mobile-bottom-nav/
// mobile-more, approved-layout.js's top .approved-navigation, and
// desktop-shell.js's hardcoded .app-side rail) each took a one-time DOM/array
// snapshot before later files (universe-scanner-ui.js, rival-radar-ui.js, and
// any future addition) finished calling menuGroups.push(...). Universe Scanner
// and Rival Radar were consequently invisible in every real nav surface in
// production (confirmed: zero `data-view="rivals"`/`data-view="universe"` in
// the live HTML), reachable only via a direct URL hash.
//
// This file runs LAST in the build (after every file that registers a view),
// so menuGroups is guaranteed complete. It builds ONE registry-driven nav from
// the live array instead of a hardcoded or snapshotted list, so any future
// menuGroups.push(...) call is automatically reachable with no further wiring.
// It does not touch showView(), state, or any data-rendering logic — only
// presentation — so every view keeps its existing real data bindings.
(function(){
 if(document.querySelector('.bx-tabs'))return;

 // Primary tabs shown directly; everything else (including views registered
 // by later files) goes in the "More" overflow. Defensive: filtered to ids
 // that actually exist, so a renamed/removed view can't produce a dead button.
 const bxPrimaryOrder=['dashboard','tim','transfers','liga'];
 const bxPrimaryLabels={dashboard:'Home',tim:'My Team',transfers:'Transfers',liga:'League'};
 const bxIconPaths={
  dashboard:'<path d="M3.5 10.5 12 3l8.5 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9 21v-6h6v6"/>',
  tim:'<path d="m8 4 2-1.5h4L16 4l4 2.5-2.4 4-2.1-1V21h-7V9.5l-2.1 1L4 6.5 8 4Z"/><path d="M10 2.5c.4 1.7 3.6 1.7 4 0"/>',
  transfers:'<path d="M4 7h13"/><path d="m14 4 3 3-3 3"/><path d="M20 17H7"/><path d="m10 14-3 3 3 3"/>',
  liga:'<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4v1a4 4 0 0 0 4 4"/><path d="M16 6h4v1a4 4 0 0 1-4 4"/><path d="M12 12v5"/><path d="M8 21h8M9 17h6"/>',
  optimal:'<path d="M4 19V9M10 19V5M16 19v-7M22 19V3"/><path d="M2 19h22"/>',
  accuracy:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="m15 9 5-5"/>',
  planning:'<path d="M6 3v3M18 3v3M4 8h16M5 5h14v16H5z"/><path d="m9 14 2 2 4-5"/>',
  fixtures:'<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',
  chips:'<path d="M8 3h8v4h4v10h-4v4H8v-4H4V7h4z"/><path d="M9 12h6"/>',
  playercompare:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M3 20c0-4 2-6 5-6s5 2 5 6M13 20c.2-3.7 1.7-5.7 4-6 2.5.3 4 2.3 4 6"/>',
  news:'<path d="M4 5h16v14H4z"/><path d="M7 9h5M7 13h10M7 16h7"/>',
  watchlist:'<path d="M12 4a8 8 0 1 0 8 8"/><path d="M12 8v4l3 2M16 5h5M18.5 2.5v5"/>',
  labs:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/>',
  market:'<path d="m3 17 5-5 4 3 7-8"/><path d="M15 7h4v4"/><path d="M3 21h18"/>',
  banding:'<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M2 20c0-4 2-6 5-6 2 0 3.5.9 4.3 2.5M22 20c0-4-2-6-5-6-2 0-3.5.9-4.3 2.5"/>',
  universe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  rivals:'<path d="M7 20v-4a5 5 0 0 1 10 0v4"/><circle cx="12" cy="7" r="4"/><path d="m18 4 1 2 2 .5-1.5 1.5.5 2-2-1-2 1 .5-2L15 6.5l2-.5z"/>',
  modelinsights:'<path d="M4 19V9M10 19V5M16 19v-8M22 19V3"/><path d="m3 8 6-4 7 5 6-7"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  more:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'
 };
 const bxIcon=id=>'<svg class="bx-nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(bxIconPaths[id]||bxIconPaths.more)+'</svg>';

 function bxAllEntries(){
  const seen=new Set(),out=[];
  for(const [,items] of menuGroups){
   for(const [id,label] of items){
    if(seen.has(id))continue;
    seen.add(id);out.push([id,label]);
   }
  }
  return out;
 }

 // Wrap header+tabs in one sticky container instead of giving each its own
 // independent `position:sticky` with a hardcoded pixel offset between them
 // (the old baratayuda-x-theme.css used `top:calc(60px + env(safe-area-inset-top))`
 // on .bx-tabs, assuming .bx-header is always exactly 60px tall). That assumption
 // held in every Playwright run — headless Chromium reports
 // env(safe-area-inset-top) as 0 unless a device is explicitly emulated with a
 // notch — but broke on a real notched iPhone, where the header grows taller
 // than 60px and the tabs bar then overlapped it. Reported live on-device by
 // the user as "tumpang tindih" (overlapping) on mobile. A single sticky
 // wrapper stacks them in normal flow, so there is no height to guess.
 const bxNavWrap=document.createElement('div');bxNavWrap.className='bx-nav-wrap';
 const bxHeader=document.createElement('div');bxHeader.className='bx-header';
 const bxLogoSrc=document.querySelector('.approved-brand img')?.getAttribute('src')||'';
 // The real FPL iphoenk logo (reused from .approved-brand) is the brand mark
 // and the only visible header branding. Keeping the header to one mark gives
 // the account controls enough room on narrow iPhones without truncation.
 bxHeader.innerHTML='<div class="bx-brand"></div><div class="bx-theme-host"></div>';
 if(bxLogoSrc){
  const img=document.createElement('img');img.src=bxLogoSrc;img.alt='FPL iphoenk';img.className='bx-logo';
  bxHeader.querySelector('.bx-brand').prepend(img);
 }

 const bxTabs=document.createElement('nav');bxTabs.className='bx-tabs';bxTabs.setAttribute('aria-label','Primary navigation');
 const bxTaskbar=document.createElement('nav');bxTaskbar.className='bx-mobile-taskbar';bxTaskbar.setAttribute('aria-label','Quick dashboard tools');
 bxTaskbar.innerHTML='<button type="button" data-task-view="dashboard">'+bxIcon('dashboard')+'<span>Home</span></button><button type="button" data-task-view="labs">'+bxIcon('modelinsights')+'<span>Projections</span></button><button type="button" data-task-view="market">'+bxIcon('market')+'<span>Price Watch</span></button><button type="button" data-task-view="liga">'+bxIcon('liga')+'<span>Standings</span></button><button type="button" data-open-tools="true">'+bxIcon('more')+'<span>Tools</span></button>';

 // Build the button markup exactly once. menuGroups is already complete by
 // the time this file runs (see header comment), so there is nothing to
 // react to later — and rebuilding on every body[data-view] mutation (which
 // fires even when the app re-sets the same value, e.g. from a periodic
 // refresh) would blow away an open <details class="bx-more"> the instant a
 // user opened "More", since a fresh element always starts closed.
 function bxBuild(){
  const entries=bxAllEntries();
  const byId=Object.fromEntries(entries);
  const primary=bxPrimaryOrder.filter(id=>byId[id]!==undefined);
  const rest=entries.filter(([id])=>!primary.includes(id));
  const mobilePrimary=entries.filter(([id])=>['tim','transfers'].includes(id));
  bxTabs.innerHTML=primary.map(id=>'<button type="button" data-view="'+id+'" aria-label="'+esc(bxPrimaryLabels[id]||byId[id])+'"><span class="bx-nav-icon">'+bxIcon(id)+'</span><span>'+esc(bxPrimaryLabels[id]||byId[id])+'</span></button>').join('')
   +(rest.length?'<details class="bx-more"><summary aria-label="More features"><span class="bx-nav-icon">'+bxIcon('more')+'</span><span>More</span><span class="bx-more-count">'+rest.length+'</span></summary><div class="bx-more-backdrop" aria-hidden="true"></div><div class="bx-more-sheet" role="dialog" aria-label="All dashboard features"><div class="bx-more-head"><div><small>TOOLS</small><strong>More features</strong></div><button type="button" class="bx-more-close" aria-label="Close feature menu">×</button></div><div class="bx-more-grid">'+mobilePrimary.map(([id,label])=>'<button class="bx-mobile-only" type="button" data-view="'+id+'" aria-label="'+esc(label)+'"><span class="bx-feature-icon" aria-hidden="true">'+bxIcon(id)+'</span><span>'+esc(label)+'</span><i aria-hidden="true">›</i></button>').join('')+rest.map(([id,label])=>'<button type="button" data-view="'+id+'" aria-label="'+esc(label)+'"><span class="bx-feature-icon" aria-hidden="true">'+bxIcon(id)+'</span><span>'+esc(label)+'</span><i aria-hidden="true">›</i></button>').join('')+'</div></div></details>':'');
 }

 // Cheap, idempotent: only toggles .active — never touches the DOM structure,
 // so an open "More" panel survives any number of these calls.
 function bxSyncActive(){
  const activeView=document.body.dataset.view||'dashboard';
  bxTabs.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===activeView));
  const more=bxTabs.querySelector('.bx-more');
  const overflowActive=!bxPrimaryOrder.includes(activeView);
  more?.classList.toggle('active',overflowActive);
  const summary=more?.querySelector('summary');
  if(summary)summary.setAttribute('aria-current',overflowActive?'page':'false');
  bxTaskbar.querySelectorAll('[data-task-view]').forEach(b=>b.classList.toggle('active',b.dataset.taskView===activeView));
  bxUpdateBack();
 }

 // Mobile views behave as panels inside one app shell. Keep a small in-app
 // history so users never have to hunt for the browser back button after
 // opening Price Watch, Transfers or a feature from More.
 const bxViewStack=[];
 const bxScrollByView=new Map();
 let bxObservedView=document.body.dataset.view||'dashboard';
 let bxBackNavigation=false;
 const bxBack=document.createElement('button');
 bxBack.type='button';bxBack.className='bx-view-back';bxBack.hidden=true;
 bxBack.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Back</span><strong></strong>';
 function bxViewLabel(view){return bxPrimaryLabels[view]||Object.fromEntries(bxAllEntries())[view]||'Home';}
 function bxUpdateBack(){
  const view=document.body.dataset.view||'dashboard';
  bxBack.hidden=view==='dashboard';
  bxBack.querySelector('strong').textContent=bxViewLabel(view);
  bxBack.setAttribute('aria-label','Back from '+bxViewLabel(view));
 }
 bxBack.addEventListener('click',()=>{
  const current=document.body.dataset.view||'dashboard';
  bxScrollByView.set(current,window.scrollY);
  const target=bxViewStack.pop()||'dashboard';
  bxBackNavigation=true;
  showView(target);
  requestAnimationFrame(()=>window.scrollTo({top:bxScrollByView.get(target)||0,left:0,behavior:'instant'}));
 });

 bxTabs.addEventListener('click',e=>{
  if(e.target.closest('.bx-more-close')){bxTabs.querySelector('.bx-more[open]')?.removeAttribute('open');return;}
  const b=e.target.closest('[data-view]');if(!b)return;
  showView(b.dataset.view);
  bxTabs.querySelector('.bx-more[open]')?.removeAttribute('open');
 });
 bxTaskbar.addEventListener('click',e=>{
  const tools=e.target.closest('[data-open-tools]');
  if(tools){bxTabs.querySelector('.bx-more')?.setAttribute('open','');return;}
  const button=e.target.closest('[data-task-view]');if(!button)return;
  showView(button.dataset.taskView);
 });
 bxTabs.addEventListener('toggle',e=>{
  if(!e.target.matches?.('.bx-more'))return;
  document.body.classList.toggle('bx-sheet-open',e.target.open);
 },true);
 document.addEventListener('click',e=>{
  if(e.target.closest('.bx-more-backdrop'))bxTabs.querySelector('.bx-more[open]')?.removeAttribute('open');
 });

 bxNavWrap.append(bxHeader,bxTabs);
 document.body.prepend(bxNavWrap);
 document.querySelector('.main')?.prepend(bxBack);
 document.querySelector('.main')?.prepend(bxTaskbar);

 // Reuse the existing account/reload/theme controls (theme.js, desktop-shell.js,
 // dashboard-focus.js) rather than duplicating their logic; move the whole
 // .header-account-actions group — which already holds the team context
 // button, #refreshButton, and the theme toggle — into the new header. It
 // previously lived inside .approved-header, which is now hidden; without
 // this move #refreshButton and the team-context control would be hidden
 // along with it (caught by tests/browser/refresh-icon.spec.mjs).
 const existingActions=document.querySelector('.header-account-actions');
 const themeHost=bxHeader.querySelector('.bx-theme-host');
 if(existingActions)themeHost.replaceWith(existingActions);
 else{
  const existingToggle=document.getElementById('themeToggle');
  if(existingToggle)themeHost.appendChild(existingToggle);
 }

 document.body.classList.add('bx-nav-active');
 // The dashboard is public-first. The legacy connection gate used to make the
 // entire shell inert until an Entry ID was supplied, which also hid public
 // fixtures, scouting and the Command Center. Dismiss it on first public load;
 // the existing header team control can still reopen it at any time.
 function bxClosePublicGate(){
  if(state.entry)return;
  const gate=document.getElementById('connectionGate'),shell=document.querySelector('.shell');
  gate?.classList.add('hidden');document.body.classList.remove('connecting-team');document.body.classList.add('bx-public-mode');
  if(shell)shell.inert=false;
 }
 bxClosePublicGate();
 const bxPublicShowView=showView;
 showView=function(view){bxPublicShowView(view);if(!state.entry)bxClosePublicGate();};
 document.addEventListener('click',e=>{
  if(!e.target.closest?.('#closeConnection')||state.entry)return;
  e.preventDefault();e.stopImmediatePropagation();bxClosePublicGate();
 },true);
 document.addEventListener('click',e=>{
  if(state.entry||!e.target.closest?.('#activeTeamContext,#focusEntry'))return;
  setTimeout(()=>openConnection(),0);
 });
 const gate=document.getElementById('connectionGate');
 if(gate)new MutationObserver(()=>{
  const close=document.getElementById('closeConnection');
  if(!state.entry&&!gate.classList.contains('hidden')&&close)close.classList.remove('hidden');
 }).observe(gate,{attributes:true,attributeFilter:['class']});
 bxBuild();
 bxSyncActive();
 new MutationObserver(()=>{
  const next=document.body.dataset.view||'dashboard';
  if(next!==bxObservedView){
   bxScrollByView.set(bxObservedView,window.scrollY);
   if(!bxBackNavigation&&bxViewStack.at(-1)!==bxObservedView)bxViewStack.push(bxObservedView);
   bxBackNavigation=false;bxObservedView=next;
  }
  bxSyncActive();
 }).observe(document.body,{attributes:true,attributeFilter:['data-view']});
})();
