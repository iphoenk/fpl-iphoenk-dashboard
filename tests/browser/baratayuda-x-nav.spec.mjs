import {test,expect} from '@playwright/test';
import {openOverview,ENTRY_ID} from './harness.mjs';

// Regression for the defect fixed by baratayuda-x-nav.js: Universe Scanner and
// Rival Radar were already live in production but reachable only via a direct
// URL hash (`/#universe`, `/#rivals`) — no real button anywhere led to them,
// because every earlier nav generation took a one-time snapshot before these
// views registered themselves. These tests click the actual nav UI (never
// page.goto('/#view')) so they fail the same way the old specs failed to.

// 'scout' and 'planner' are pre-existing static page-view divs from the
// original ui.html sidebar that advanced.js's showView() already redirects
// to 'labs' and 'transfers' respectively (predates this fix) — they are
// dead markup, never actually reachable as distinct views under any nav
// generation (old or new), so they're excluded here rather than given a
// nav control that would never be used.
const BX_LEGACY_ALIASED_VIEWS=new Set(['scout','planner']);

test('every registered view has a real, clickable nav control — not just a reachable hash',async({page})=>{
  await openOverview(page,{width:1200});
  const ids=(await page.evaluate(()=>[...document.querySelectorAll('.page-view')].map(el=>el.id.replace(/^view-/,''))))
    .filter(id=>!BX_LEGACY_ALIASED_VIEWS.has(id));
  expect(ids).toEqual(expect.arrayContaining(['universe','rivals']));
  for(const id of new Set(ids)){
    const direct=page.locator('.bx-tabs > button[data-view="'+id+'"]');
    const inMore=page.locator('.bx-more-grid button[data-view="'+id+'"]');
    await expect(direct.or(inMore)).toHaveCount(1);
  }
});

test('clicking the nav (through the More overflow) reaches Universe Scanner with real data',async({page})=>{
  await openOverview(page,{width:1200});
  await page.click('.bx-more summary');
  await page.click('.bx-more-grid button[data-view="universe"]');
  await page.waitForSelector('#view-universe table',{timeout:15000});
  await expect(page.locator('#view-universe')).toBeVisible();
  await expect(page.locator('#view-universe .stat .stat-num').first()).not.toHaveText('');
});

test('clicking the nav (through the More overflow) reaches Rival Radar',async({page})=>{
  await openOverview(page,{width:1200});
  await page.click('.bx-more summary');
  await page.click('.bx-more-grid button[data-view="rivals"]');
  await expect(page.locator('#view-rivals')).toBeVisible();
});

test('the nav survives on a small mobile viewport with safe-area padding and no leftover bottom-fixed bar',async({page})=>{
  await openOverview(page,{width:390,height:844});
  await expect(page.locator('.bx-mobile-taskbar')).toBeVisible();
  await expect(page.locator('.mobile-bottom-nav')).toBeHidden();
  const bottomPad=await page.evaluate(()=>getComputedStyle(document.querySelector('.main')).paddingBottom);
  expect(parseFloat(bottomPad)).toBeGreaterThan(0);
});

test('theme toggle still switches and persists after moving into the new header',async({page})=>{
  await openOverview(page,{width:1200,theme:'dark'});
  const before=await page.evaluate(()=>document.documentElement.dataset.theme);
  await page.click('.bx-header .theme-toggle');
  const after=await page.evaluate(()=>document.documentElement.dataset.theme);
  expect(after).not.toBe(before);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fpl-iphoenk-theme')));
  expect(saved).toBe(after);
});

test('mobile quick tools replace content below and provide an in-app back path',async({page})=>{
  await openOverview(page,{width:390,height:844});
  await page.click('.bx-mobile-taskbar button[data-task-view="market"]');
  await expect(page.locator('#view-market')).toBeVisible();
  await expect(page.locator('.bx-mobile-taskbar')).toBeVisible();
  await expect(page.locator('.bx-mobile-taskbar button[data-task-view="market"]')).toHaveClass(/active/);
  await expect(page.locator('.bx-more')).toHaveClass(/active/);
  await expect(page.locator('.bx-view-back')).toBeVisible();
  await page.click('.bx-view-back');
  await expect(page.locator('#view-dashboard')).toBeVisible();
  await expect(page.locator('.bx-view-back')).toBeHidden();
});
