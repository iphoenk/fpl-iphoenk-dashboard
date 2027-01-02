import {test,expect} from '@playwright/test';
import {openOverview} from './harness.mjs';
import {planResponse} from './gameweek-plan-response.mjs';
async function openPlan(page,response,opts={}){
 await openOverview(page,{width:1200,...opts,mock:{decisionPatch:()=>response}});
 await page.goto('/#gwplan');
 await page.waitForSelector('.gwp-step,#view-gwplan .empty',{timeout:15000});
}
test('shows the score, one recommended route and all four steps',async({page})=>{
 const response=await planResponse(),plan=response.gameweek_plan;
 await openPlan(page,response);
 await expect(page.locator('.gwp-ring strong')).toHaveText(String(plan.scenarios[plan.recommended].strength.score));
 await expect(page.locator('[data-gwp-step]')).toHaveCount(4);
 await expect(page.locator('[data-gwp-route][aria-pressed="true"]')).toHaveAttribute('data-gwp-route',plan.recommended);
 await expect(page.locator('.gwp-pitch .player')).toHaveCount(11);
 await expect(page.locator('.gwp-bench li')).toHaveCount(4);
});
test('switching route updates transfers and score; ticks persist and never carry to other advice',async({page})=>{
 const response=await planResponse(),plan=response.gameweek_plan;
 await openPlan(page,response);
 await page.click('[data-gwp-route="A"]');
 await expect(page.locator('[data-gwp-step="transfers"]')).toContainText('Keep all 15 players');
 await expect(page.locator('.gwp-ring strong')).toHaveText(String(plan.scenarios.A.strength.score));
 await page.check('[data-gwp-done="transfers"]');
 await expect(page.locator('#gwpProgress')).toHaveText('1 of 4 done');
 await page.click('[data-gwp-route="B"]');
 await expect(page.locator('[data-gwp-done="transfers"]')).not.toBeChecked();
 await page.reload();await page.waitForSelector('.gwp-step');
 await page.click('[data-gwp-route="A"]');
 await expect(page.locator('[data-gwp-done="transfers"]')).toBeChecked();
});
test('a stale model is announced and the plan covers one gameweek only',async({page})=>{
 const response=await planResponse({stale:true});
 expect(response.gameweek_plan.horizon).toBe(1);
 await openPlan(page,response);
 await expect(page.locator('#view-gwplan')).toContainText('out of date');
});
test('a chip on its last gameweek is never described as one to save',async({page})=>{
 const response=await planResponse(),plan=response.gameweek_plan;
 const used={status:'USED',used_gw:2,expires_after_gw:9,last_chance:false};
 plan.chips={wildcard:used,bboost:used,'3xc':used,freehit:{status:'AVAILABLE',used_gw:null,expires_after_gw:9,last_chance:true}};
 for(const s of Object.values(plan.scenarios))Object.assign(s.chips,{recommended:null,expiring:['freehit']});
 await openPlan(page,response);
 const chip=page.locator('[data-gwp-step="chip"]');
 await expect(chip).toContainText('Decide on Free Hit now');
 await expect(chip).not.toContainText('Save your chips');
});
test('an API without a plan shows an explanation, not an invented score',async({page})=>{
 const response=await planResponse();delete response.gameweek_plan;
 await openPlan(page,response);
 await expect(page.locator('#view-gwplan .empty')).toContainText('not available');
 await expect(page.locator('.gwp-ring')).toHaveCount(0);
});
for(const width of [393,768,1280])for(const theme of ['light','dark'])
 test('no sideways scrolling at '+width+'px, '+theme,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await openPlan(page,await planResponse(),{width,theme});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
  if(process.env.GWP_SHOTS){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:process.env.GWP_SHOTS+'/'+width+'-'+theme+'.png',fullPage:true});}
 });
