import {test,expect} from '@playwright/test';
import {mockApi,ENTRY_ID} from './harness.mjs';

// Same 15 element ids as tests/browser/fixtures/picks.json. One (572) gets a
// single-haul last-three-GW history; another (115) gets an evenly spread one;
// the rest get a short, generic history so the panel has real per-player rows
// to render without every row needing a bespoke case.
function elementSummaryHistory(id){
  const flat=[{round:11,total_points:6,minutes:90},{round:12,total_points:5,minutes:90},{round:13,total_points:7,minutes:90}];
  const haul=[{round:11,total_points:2,minutes:90},{round:12,total_points:1,minutes:90},{round:13,total_points:15,minutes:90}];
  if(id===572)return haul;
  if(id===115)return flat;
  return [{round:13,total_points:3,minutes:90}];
}

async function openUniverse(page,{width=1100,height=1024}={}){
  await page.setViewportSize({width,height});
  await mockApi(page,{});
  await page.route('**/api/element-summary/**',route=>{
    const m=route.request().url().match(/element-summary\/(\d+)/);
    const id=m?Number(m[1]):null;
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({history:elementSummaryHistory(id),history_past:[],fixtures:[]})});
  });
  await page.addInitScript(id=>{try{localStorage.setItem('dugout-entry',JSON.stringify(id));}catch{}},ENTRY_ID);
  await page.goto('/#universe');
  await page.waitForSelector('#view-universe table',{timeout:30000});
}

test('Universe Scanner shows real OUR15/Starting XI overlay counts, not placeholders',async({page})=>{
  await openUniverse(page);
  const root=page.locator('#view-universe');
  await expect(root.getByText('Owned, starting XI')).toBeVisible();
  await expect(root.getByText('Owned, on the bench')).toBeVisible();
  await expect(root.getByText('Eligible, not owned')).toBeVisible();
  // picks.json has exactly 11 starters (position<=11) and 4 bench.
  const stats=root.locator('.stat .stat-num');
  await expect(stats.nth(0)).toHaveText('11');
  await expect(stats.nth(1)).toHaveText('4');
});

test('Universe Scanner flags a one-haul-driven player distinctly from an evenly spread one',async({page})=>{
  await openUniverse(page);
  // Only one real table is rendered today (OUR15 last-three-GW). A universe-wide
  // candidate shortlist table is a separate, not-yet-wired function
  // (candidateShortlist in universe-scanner.mjs) pending a real V12 evidence
  // score input — it is intentionally not fabricated here.
  const rows=page.locator('#view-universe table').nth(0).locator('tbody tr');
  await expect(rows.filter({hasText:'One-haul driven'})).toHaveCount(1);
  await expect(rows.filter({hasText:'Evenly spread'}).first()).toBeVisible();
});

test('Universe Scanner never claims a group count without a classification result (no hard-coded placeholder table)',async({page})=>{
  await openUniverse(page);
  const bodyText=await page.locator('#view-universe').innerText();
  expect(bodyText).not.toMatch(/Lorem ipsum|placeholder|TODO/i);
  expect(bodyText).toContain('V12 remains the sole decision authority');
});

test('without a connected team, Universe Scanner asks to connect rather than showing fabricated squad data',async({page})=>{
  await page.setViewportSize({width:1100,height:1024});
  await mockApi(page,{});
  await page.goto('/#universe');
  // With no saved Entry ID, the app's existing global connection gate takes
  // over (the rest of the shell, Universe Scanner included, is made inert) —
  // this is the real, pre-existing anti-fabrication mechanism, not a
  // per-view empty state. Assert that real behaviour rather than a
  // Universe-Scanner-specific placeholder.
  await expect(page.locator('#connectionGate')).toBeVisible({timeout:30000});
  await expect(page.locator('#connectionGate')).toContainText('Connect your FPL team');
  await expect(page.locator('#view-universe')).not.toBeVisible();
});
