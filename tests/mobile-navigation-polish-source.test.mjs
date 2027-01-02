import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const ui=readFileSync(new URL('../ui.js',import.meta.url),'utf8');
const layout=readFileSync(new URL('../refined-layout.js',import.meta.url),'utf8');
const dock=readFileSync(new URL('../floating-dock.css',import.meta.url),'utf8');
const command=readFileSync(new URL('../baratayuda-x-command-center.css',import.meta.url),'utf8');
const html=readFileSync(new URL('../ui.html',import.meta.url),'utf8');
const decision=readFileSync(new URL('../decision-first.js',import.meta.url),'utf8');

test('page navigation starts at top and browser Back restores the previous scroll position',()=>{
 assert.match(ui,/pushState/);
 assert.match(ui,/popstate/);
 assert.match(ui,/scrollY/);
 assert.match(ui,/restoreScroll/);
 assert.doesNotMatch(ui,/addEventListener\('hashchange'/);
});

test('mobile dock uses one outline icon family instead of legacy sprite logos',()=>{
 assert.match(layout,/const dockIcons=/);
 assert.match(layout,/viewBox="0 0 24 24"/);
 assert.doesNotMatch(layout,/\['dashboard','Overview','i-grid'\]/);
 assert.match(dock,/min-height:58px/);
 assert.match(layout,/more:'<rect x="4" y="4"/);
 assert.match(layout,/class="more-tool-icon"/);
 assert.match(dock,/\.mobile-more \.more-tool-icon/);
 assert.doesNotMatch(layout,/data-mobile-view="more"[^\n]+<circle/);
});

test('About remains discoverable in More without a duplicate footer button',()=>{
 assert.match(layout,/about:'<circle cx="12" cy="12"/);
 assert.doesNotMatch(html,/<footer class="footer"><button[^>]+data-goto="about"/);
});

test('Squad Portrait does not repeat Command Center financial and rank metrics',()=>{
 const start=decision.indexOf('function pitchCard()');
 const end=decision.indexOf('function leagueCard()',start);
 const pitchCard=decision.slice(start,end);
 assert.match(pitchCard,/Entry ID:/);
 assert.doesNotMatch(pitchCard,/Squad market value|Public bank|GW points|Total points|Overall rank|GW rank|OR change/);
});

test('Command Center prioritizes four key metrics and progressively discloses secondary account facts',()=>{
 const start=decision.indexOf('function commandCenterCard()');
 const end=decision.indexOf('function intelligenceSection()',start);
 const commandCard=decision.slice(start,end);
 assert.match(commandCard,/bx-command-metrics-primary/);
 assert.match(commandCard,/bx-command-details/);
 assert.match(commandCard,/Team value, bank, chips &amp; data source/);
 assert.match(commandCard,/bx-command-metrics-secondary/);
});

test('mobile deadline is a compact information strip',()=>{
 assert.match(command,/grid-template-columns:auto 1fr/);
 assert.match(command,/\.bx-countdown-top\{grid-column:1/);
 assert.match(command,/\.bx-countdown-units\{grid-column:2/);
});
