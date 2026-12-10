import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const ui=readFileSync(new URL('../ui.js',import.meta.url),'utf8');
const layout=readFileSync(new URL('../refined-layout.js',import.meta.url),'utf8');
const dock=readFileSync(new URL('../floating-dock.css',import.meta.url),'utf8');
const command=readFileSync(new URL('../baratayuda-x-command-center.css',import.meta.url),'utf8');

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
});

test('mobile deadline is a compact information strip',()=>{
 assert.match(command,/grid-template-columns:auto 1fr/);
 assert.match(command,/\.bx-countdown-top\{grid-column:1/);
 assert.match(command,/\.bx-countdown-units\{grid-column:2/);
});
