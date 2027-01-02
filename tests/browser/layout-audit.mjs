/* 40 display modes: iPhone, Android, iPad, split view, laptop and desktop. */
export const DISPLAY_MODES=[
 ['iPhone SE 1',320,568],['iPhone SE',375,667],['iPhone 13 mini',375,812],['iPhone 14',390,844],['iPhone 16',393,852],['iPhone 17 Pro',402,874],['iPhone 11',414,896],['iPhone Air',420,912],['iPhone 14 Plus',428,926],['iPhone 15 Pro Max',430,932],['iPhone 17 Pro Max',440,956],
 ['iPhone SE landscape',667,375],['iPhone 13 mini landscape',812,375],['iPhone 14 landscape',844,390],['iPhone 17 Pro landscape',874,402],['iPhone 15 Pro Max landscape',932,430],['iPhone 17 Pro Max landscape',956,440],
 ['Fold closed',344,882],['Android small',360,800],['Galaxy S',384,832],['Pixel',412,915],['Fold open',673,841],
 ['iPad split half',507,1024],['iPad split two thirds',639,1024],['iPad mini',744,1133],['iPad 9.7',768,1024],['iPad 10.2',810,1080],['iPad Air',820,1180],['iPad Pro 11',834,1194],['iPad Pro 13',1024,1366],
 ['iPad mini landscape',1133,744],['iPad 10.2 landscape',1080,810],['iPad Air landscape',1180,820],['iPad Pro 11 landscape',1210,834],['iPad Pro 13 landscape',1366,1024],
 ['Laptop 1280',1280,720],['Laptop 1366',1366,768],['MacBook',1440,900],['Full HD',1920,1080],['QHD',2560,1440]
].map(([name,width,height])=>({name,width,height}));

/* Runs in the page. Returns readable findings: sideways overflow, overlapping text, text under 10px, and a second navigation. */
export function auditLayout(){
 const out=[],vw=document.documentElement.clientWidth,extra=document.documentElement.scrollWidth-vw,items=[];
 if(extra>1)out.push('page is '+extra+'px wider than the screen');
 const shown=s=>[...document.querySelectorAll(s)].some(e=>e.checkVisibility());
 if(shown('.bx-tabs')&&shown('.app-side,.mobile-bottom-nav,.sidebar'))out.push('two navigations are visible');
 const label=e=>(e.parentElement?.className||e.parentElement?.tagName||'')+'>'+(e.className||e.tagName);
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n;n=walker.nextNode();){
  const text=n.textContent.trim(),e=n.parentElement;
  if(!text||!e||/SCRIPT|STYLE|OPTION|NOSCRIPT/.test(e.tagName)||e.closest('svg')||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
  const range=document.createRange();range.selectNodeContents(n);
  const clip={l:-1e6,r:1e6,t:-1e6,b:1e6};let floating=false;
  for(let x=e;x&&x!==document.documentElement;x=x.parentElement){
   const s=getComputedStyle(x);
   if(s.position==='fixed'||s.position==='sticky')floating=true;
   if(s.clip!=='auto'||s.clipPath.startsWith('inset(50'))clip.r=clip.l;
   if(x!==document.body&&(s.overflowX!=='visible'||s.overflowY!=='visible')){const q=x.getBoundingClientRect();clip.l=Math.max(clip.l,q.left);clip.r=Math.min(clip.r,q.right);clip.t=Math.max(clip.t,q.top);clip.b=Math.min(clip.b,q.bottom);}
  }
  const lines=[...range.getClientRects()].map(q=>({l:Math.max(q.left,clip.l),r:Math.min(q.right,clip.r),t:Math.max(q.top,clip.t),b:Math.min(q.bottom,clip.b)})).filter(q=>q.r-q.l>1&&q.b-q.t>1);
  if(!lines.length)continue;
  const size=parseFloat(getComputedStyle(e).fontSize);
  if(size<10)out.push(size+'px text: '+label(e)+' "'+text.slice(0,24)+'"');
  if(!floating)items.push({text:label(e)+' "'+text.slice(0,24)+'"',lines,t:Math.min(...lines.map(q=>q.t)),b:Math.max(...lines.map(q=>q.b))});
 }
 items.sort((a,b)=>a.t-b.t);
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length&&items[j].t<items[i].b;j++)
  if(items[i].lines.some(p=>items[j].lines.some(q=>Math.min(p.r,q.r)-Math.max(p.l,q.l)>2&&Math.min(p.b,q.b)-Math.max(p.t,q.t)>Math.min(p.b-p.t,q.b-q.t)*.3)))out.push('overlap: '+items[i].text+' x '+items[j].text);
 return [...new Set(out)];
}
