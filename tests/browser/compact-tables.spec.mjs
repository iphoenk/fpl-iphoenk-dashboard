import {test,expect} from '@playwright/test';
import {openOverview} from './harness.mjs';
const MAX=52;
test('player and club tables use slim rows with a 44px tap target on a phone',async({page})=>{
 await openOverview(page,{width:393,height:852});
 for(const view of ['market','tim','fixtures','liga','watchlist']){
  await page.goto('/#'+view);
  const rows=page.locator('#view-'+view+' .table-wrap tbody tr:visible');
  await expect(rows.first()).toBeVisible();
  const got=await rows.evaluateAll(list=>list.map(r=>r.getBoundingClientRect().height));
  expect(Math.max(...got),view+' row height').toBeLessThanOrEqual(MAX);
  const names=page.locator('#view-'+view+' .table-wrap td button[data-player]:visible');
  if(await names.count()){
   const b=await names.first().evaluate(e=>({h:e.getBoundingClientRect().height,w:e.getBoundingClientRect().width,border:getComputedStyle(e).borderTopWidth}));
   expect(Math.round(b.h)).toBeGreaterThanOrEqual(44);expect(Math.round(b.w)).toBeGreaterThanOrEqual(44);expect(b.border).toBe('0px');
  }
 }
});
test('the player column stays in view while a wide table scrolls',async({page})=>{
 await openOverview(page,{width:393,height:852});
 await page.goto('/#market');
 await page.locator('#view-market [data-market-tab]').nth(1).click();
 const wrap=page.locator('#view-market .table-wrap:visible').first(),cell=wrap.locator('tbody td').first();
 const before=(await cell.boundingBox()).x;
 const moved=await wrap.evaluate(e=>{const s=[e,...e.querySelectorAll('*')].find(n=>n.scrollWidth>n.clientWidth+5&&/auto|scroll/.test(getComputedStyle(n).overflowX));if(s)s.scrollLeft=60;return s?.scrollLeft||0;});
 expect(moved).toBeGreaterThan(0);
 expect(Math.abs((await cell.boundingBox()).x-before)).toBeLessThanOrEqual(1);
});
