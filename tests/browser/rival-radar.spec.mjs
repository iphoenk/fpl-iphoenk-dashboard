import {test,expect} from '@playwright/test';
import {openOverview,ENTRY_ID} from './harness.mjs';

async function openLeague(page,opts){
  await openOverview(page,{width:1200,...opts});
  await page.goto('/#liga');
  await page.waitForSelector('#leagueSelect');
  await page.selectOption('#leagueSelect','9477');
  // Wait for the real league analysis (picks/history for all 58 members) to finish,
  // the same data Rival Radar reuses rather than re-fetching.
  await page.waitForSelector('#leagueExtras .adv-section h2:text("Scoring against you")',{timeout:45000});
}

test('Rival Radar reuses the real Mini League analysis and ranks rivals by actual total points',async({page})=>{
  await openLeague(page);
  await page.goto('/#rivals');
  await page.waitForSelector('#view-rivals table',{timeout:15000});
  await expect(page.locator('#view-rivals')).not.toContainText('Open Mini League first');
  const rows=page.locator('#view-rivals table tbody tr');
  await expect(rows.first()).toBeVisible();
  // Every row must show a real status, never a placeholder.
  const statuses=await rows.locator('.badge').allTextContents();
  expect(statuses.length).toBeGreaterThan(0);
  for(const s of statuses)expect(['AHEAD','BEHIND','TIED']).toContain(s);
  // Rows are ranked by total points, highest first (real data, not insertion order).
  const totals=await rows.locator('td:nth-child(2)').allTextContents();
  const numeric=totals.map(t=>Number(t.replace(/[^0-9.-]/g,'')));
  for(let i=1;i<numeric.length;i++)expect(numeric[i]).toBeLessThanOrEqual(numeric[i-1]);
});

test('Rival Radar asks to open Mini League first rather than fetching its own copy of the data',async({page})=>{
  await openOverview(page,{width:1200});
  await page.goto('/#rivals');
  await page.waitForSelector('#view-rivals .empty',{timeout:15000});
  await expect(page.locator('#view-rivals')).toContainText('Open Mini League first');
});

test('Rival Radar counts all 58 teams, and says so when only part of the league loaded',async({page})=>{
  await openLeague(page);
  await page.goto('/#rivals');
  const counts=()=>page.locator('#view-rivals .stat-num').allTextContents().then(x=>x.map(Number).reduce((a,b)=>a+b,0));
  await expect(page.locator('#view-rivals')).toContainText('all 58 teams in the league');
  expect(await counts()).toBe(57);
});
test('Rival Radar labels a partial league as partial',async({page})=>{
  await openLeague(page,{mock:{failLeaguePage2:true}});
  await page.goto('/#rivals');
  await expect(page.locator('#view-rivals')).toContainText('Counts are not the whole league');
});
test('opening a league by ID also selects it in the league list',async({page})=>{
  await openOverview(page,{width:393,height:852});
  await page.goto('/#liga');
  await page.fill('#leagueInput','9477');
  await page.getByRole('button',{name:'Open league'}).click();
  await expect(page.locator('#leagueSelect')).toHaveValue('9477');
});
test('every tied award winner is visible',async({page})=>{
  await openLeague(page);
  const hidden=await page.evaluate(()=>{const c=document.querySelector('#phaseThreeAwards .league-award:has(button)'),row=c.querySelector('div');row.after(row.cloneNode(true));return [...c.querySelectorAll(':scope>div')].filter(d=>!d.checkVisibility()).length;});
  expect(hidden).toBe(0);
});
