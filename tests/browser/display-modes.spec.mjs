import {test,expect} from '@playwright/test';
import {openOverview} from './harness.mjs';
import {planResponse} from './gameweek-plan-response.mjs';
import {DISPLAY_MODES,auditLayout} from './layout-audit.mjs';
const VIEWS=['dashboard','tim','gwplan','optimal','watchlist','planning','transfers','chips','labs','playercompare','fixtures','market','news','liga','rivals','universe','banding','accuracy','modelinsights','about'];
test('the matrix covers 40 different display modes',()=>{
 expect(new Set(DISPLAY_MODES.map(m=>m.width+'x'+m.height)).size).toBe(40);
});
for(const view of VIEWS)test(view+' has no overlap, tiny text, double navigation or overflow in 40 display modes',async({page})=>{
 test.setTimeout(90000);
 const plan=view==='gwplan'?await planResponse():null;
 await openOverview(page,{width:393,height:852,mock:plan?{decisionPatch:()=>plan}:{}});
 await page.evaluate(v=>{location.hash='#'+v;},view);
 await expect(page.locator('#view-'+view)).toBeVisible();
 await page.waitForTimeout(600);
 const found=[];
 for(const m of DISPLAY_MODES){
  await page.setViewportSize({width:m.width,height:m.height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,60))));
  for(const x of await page.evaluate(auditLayout))found.push(m.name+' '+m.width+'x'+m.height+': '+x);
 }
 expect(found).toEqual([]);
});
test('a long league rank never touches the team name',async({page})=>{
 await openOverview(page,{width:320,height:568});
 const gap=await page.evaluate(()=>{const row=document.querySelector('.decision-league tbody tr'),cells=row.cells;cells[0].textContent='1,214,789';const r=document.createRange();r.selectNodeContents(cells[0]);return cells[1].querySelector('button').getBoundingClientRect().left-r.getBoundingClientRect().right;});
 expect(gap).toBeGreaterThanOrEqual(4);
});
