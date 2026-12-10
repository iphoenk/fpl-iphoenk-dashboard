import {test,expect} from '@playwright/test';
import {openOverview} from './harness.mjs';

test('Strategy preset filters the existing Transfer Lab shortlist without changing its own numbers',async({page})=>{
  await openOverview(page,{width:1200});
  await page.goto('/#transfers');
  await page.waitForSelector('#strategyPreset');
  await page.waitForSelector('#transferSuggestions');
  // Baseline with no preset.
  await expect(page.locator('#strategyPreset')).toHaveValue('');
  await expect(page.locator('#transferSuggestions')).not.toContainText('preset active');

  // Conservative preset narrows (or matches) the shortlist and says so honestly.
  await page.selectOption('#strategyPreset','conservative');
  await expect(page.locator('#transferSuggestions')).toContainText('Conservative');
  await expect(page.locator('#transferSuggestions')).toContainText('preset active');

  // Aggressive preset is at least as permissive as conservative (never fewer candidates admitted).
  const conservativeNote=await page.locator('#transferSuggestions .notice').first().textContent();
  await page.selectOption('#strategyPreset','aggressive');
  await expect(page.locator('#transferSuggestions')).toContainText('Aggressive');
  const aggressiveNote=await page.locator('#transferSuggestions .notice').first().textContent();
  const countOf=text=>Number((text.match(/(\d+) of (\d+) candidates/)||[])[1]??0);
  expect(countOf(aggressiveNote)).toBeGreaterThanOrEqual(countOf(conservativeNote));
});

test('switching back to "None" restores the unfiltered Transfer Lab shortlist',async({page})=>{
  await openOverview(page,{width:1200});
  await page.goto('/#transfers');
  await page.waitForSelector('#strategyPreset');
  await page.selectOption('#strategyPreset','conservative');
  await expect(page.locator('#transferSuggestions')).toContainText('preset active');
  await page.selectOption('#strategyPreset','');
  await expect(page.locator('#transferSuggestions')).not.toContainText('preset active');
});
