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
 const bxPrimaryOrder=['dashboard','tim','transfers','fixtures','liga','labs'];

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

 const bxHeader=document.createElement('div');bxHeader.className='bx-header';
 const bxLogoSrc=document.querySelector('.approved-brand img')?.getAttribute('src')||'';
 bxHeader.innerHTML='<div class="bx-brand"><span class="bx-eyebrow">FPL INTELLIGENCE</span><strong>BARATAYUDA<em>.</em></strong></div><div class="bx-theme-host"></div>';
 if(bxLogoSrc){
  const img=document.createElement('img');img.src=bxLogoSrc;img.alt='FPL iphoenk';img.width=28;img.height=28;img.className='bx-logo';
  bxHeader.querySelector('.bx-brand').prepend(img);
 }

 const bxTabs=document.createElement('nav');bxTabs.className='bx-tabs';bxTabs.setAttribute('aria-label','Primary navigation');

 function bxRender(){
  const entries=bxAllEntries();
  const byId=Object.fromEntries(entries);
  const primary=bxPrimaryOrder.filter(id=>byId[id]!==undefined);
  const rest=entries.filter(([id])=>!primary.includes(id));
  const activeView=document.body.dataset.view||'dashboard';
  bxTabs.innerHTML=primary.map(id=>'<button type="button" data-view="'+id+'"'+(id===activeView?' class="active"':'')+'>'+esc(byId[id])+'</button>').join('')
   +(rest.length?'<details class="bx-more"><summary>More<span class="bx-more-count">'+rest.length+'</span></summary><div class="bx-more-grid">'+rest.map(([id,label])=>'<button type="button" data-view="'+id+'"'+(id===activeView?' class="active"':'')+'>'+esc(label)+'</button>').join('')+'</div></details>':'');
 }

 bxTabs.addEventListener('click',e=>{
  const b=e.target.closest('[data-view]');if(!b)return;
  showView(b.dataset.view);
  bxTabs.querySelector('.bx-more[open]')?.removeAttribute('open');
 });

 document.body.prepend(bxTabs,bxHeader);

 // Reuse the existing theme toggle and its persistence logic (theme.js) rather
 // than duplicating it; just move the element into the new header.
 const existingToggle=document.getElementById('themeToggle');
 if(existingToggle)bxHeader.querySelector('.bx-theme-host').appendChild(existingToggle);

 document.body.classList.add('bx-nav-active');
 bxRender();
 new MutationObserver(bxRender).observe(document.body,{attributes:true,attributeFilter:['data-view']});
})();
