import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const decision=readFileSync(new URL('../decision-first.js',import.meta.url),'utf8');
const ai=readFileSync(new URL('../ai-analyst-ui.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../ai-analyst.css',import.meta.url),'utf8');

test('decision workspace promotes four functional tasks and preserves advanced tools',()=>{
 for(const label of ['Diskusi AI','Player Explorer','Price Watch','Mini-League','Universe Scanner','Transfer Lab','Chip Planner'])assert.match(decision,new RegExp(label));
 assert.match(decision,/data-open-ai/);
 assert.match(decision,/open-ai-analyst/);
 assert.match(decision,/bx-intelligence-more/);
});

test('AI discussion exposes grounded prompt starters and active context',()=>{
 for(const label of ['Review my team','Compare players','Captaincy','Mini-league'])assert.match(ai,new RegExp(label));
 assert.match(ai,/public FPL Entry ID/);
 assert.match(ai,/visualViewport/);
 assert.match(ai,/open-ai-analyst/);
});

test('mobile AI control clears the navigation and respects dynamic viewport height',()=>{
 assert.match(css,/bottom:calc\(78px \+ env\(safe-area-inset-bottom/);
 assert.match(css,/height:var\(--ai-panel-height,100dvh\)/);
});
