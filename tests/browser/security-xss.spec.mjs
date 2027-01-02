import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {openOverview,ENTRY_ID,LEAGUE_ID} from './harness.mjs';
// Team, league, manager and player text is written by strangers. Every string that is not a key the
// app computes with is replaced by markup; none of it may become an element or run.
const TEXT=/^(name|entry_name|player_name|player_first_name|player_last_name|web_name|first_name|second_name|news|team_name|manager_name|headline|source|summary|snippet|reason|error|publisher|last_deadline_bank_note)$/;
const evil='"\'><img src=x onerror="window.__xss=1"><b data-xss>x</b>';
const poison=v=>Array.isArray(v)?v.map(poison):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,typeof x==='string'&&TEXT.test(k)?evil+x:poison(x)])):v;
const file=n=>JSON.parse(readFileSync(new URL('./fixtures/'+n,import.meta.url),'utf8'));
const news={articles:[{headline:evil,url:'javascript:window.__xss=2',source:evil,summary:evil,date:'2026-10-24',sentiment:-1,injury_flag:true,players:[{element:1,web_name:evil+'Raya'}]}],sources:[{id:'x',name:evil,type:evil,status:evil}]};
const VIEWS=['dashboard','tim','optimal','watchlist','planning','transfers','gwplan','chips','labs','playercompare','fixtures','market','news','liga','banding','universe','rivals','accuracy','modelinsights','about'];
test('hostile FPL text never becomes markup or script on any page',async({page})=>{
 test.setTimeout(90000);
 const violations=[];let seen=0;
 page.on('dialog',d=>d.dismiss());
 await openOverview(page,{width:1280});
 const map={'bootstrap-static':'bootstrap-static.json',['entry/'+ENTRY_ID]:'entry.json',['leagues-classic/'+LEAGUE_ID+'/standings']:'league-p1.json',decision:'decision.json'};
 await page.route('**/api/**',route=>{
  const key=new URL(route.request().url()).pathname.replace(/^\/api\//,'').replace(/\/$/,'');
  const send=b=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
  if(map[key])return send(poison(file(map[key])));
  if(key==='model/news'||key==='news/headlines')return send(news);
  if(/^leagues-classic\/9477\/standings$/.test(key))return send(poison(file('league-9477.json').pages[0]));
  return route.fallback();
 });
 await page.goto('/?poison#dashboard');
 await expect(page.locator('.decision-pitch .player').first()).toBeVisible({timeout:30000});
 for(const view of VIEWS){
  await page.evaluate(v=>{location.hash='#'+v;},view);
  await page.waitForTimeout(450);
  const r=await page.evaluate(()=>({xss:window.__xss||0,tags:[...document.querySelectorAll('[data-xss]')].slice(0,2).map(e=>(e.closest('[id]')||{}).id+' < '+e.parentElement.outerHTML.slice(0,160)),js:[...document.querySelectorAll('a[href]')].filter(a=>/^\s*javascript:/i.test(a.getAttribute('href'))).length}));
  if(await page.evaluate(()=>document.body.innerText.includes('<b data-xss>')))seen++;
  if(r.xss||r.tags.length||r.js)violations.push({view,...r});
 }
 expect(violations).toEqual([]);
 // The hostile text must really have been on screen, otherwise this test proves nothing.
 expect(seen).toBeGreaterThan(3);
});

test('the page policy blocks an injected script, allows our own and reports nothing in normal use',async({page})=>{
 const blocked=[];page.on('console',m=>{if(/Content Security Policy/i.test(m.text()))blocked.push(m.text());});
 await openOverview(page,{width:1280});
 for(const view of VIEWS){await page.evaluate(v=>{location.hash='#'+v;},view);await page.waitForTimeout(250);}
 expect(blocked).toEqual([]);
 const ran=await page.evaluate(()=>new Promise(done=>{const s=document.createElement('script');s.textContent='window.__injected=1';document.body.append(s);const d=document.createElement('div');d.innerHTML='<img src="data:," onerror="window.__injected=2">';document.body.append(d);setTimeout(()=>done(window.__injected||0),300);}));
 expect(ran).toBe(0);
});
test('a loaded player photo replaces the shirt without an inline handler',async({page})=>{
 await page.route('https://resources.premierleague.com/**',r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')}));
 await openOverview(page,{width:1280});
 await expect(page.locator('.decision-pitch img.loaded').first()).toBeAttached();
});

test('Model Insights never prints "undefined" when a model has no published details',async({page})=>{
 await openOverview(page,{width:1280});
 await page.route('**/api/model/bundle*',async route=>{await route.fulfill({json:{manifest:{default_model:'x',models:[{id:'x',name:'Test model'}]},players:{}}});});
 await page.route('**/api/model/insights*',route=>route.fulfill({json:{ablation:{holdout_season:'2024-25',config_A:{name:'Baseline',n_features:116,mae:1,rmse:2,spearman_rho:0.6}},shap_features:[{feature:'minutes_lag1',importance_pct:'13.7'}]}}));
 await page.goto('/?bare#modelinsights');
 await expect(page.locator('#view-modelinsights')).toContainText('Test model',{timeout:20000});
 await expect(page.locator('#view-modelinsights')).not.toContainText('undefined');
});
