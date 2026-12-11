import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const nav=read('baratayuda-x-nav.js');
const theme=read('baratayuda-x-theme.css');
const decision=read('decision-first.js');
const command=read('baratayuda-x-command-center.css');

test('mobile navigation combines a signature compact dock with an in-flow tool switcher',()=>{
  assert.match(nav,/const bxPrimaryOrder=\['dashboard','tim','transfers','liga'\]/);
  assert.match(nav,/<span>More<\/span>/);
  assert.match(nav,/class="bx-nav-svg"/);
  assert.doesNotMatch(nav,/tim:'♟'/);
  assert.doesNotMatch(nav,/liga:'♛'/);
  assert.match(theme,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(nav,/className='bx-mobile-taskbar'/);
  assert.match(nav,/data-task-view="market"/);
  assert.match(nav,/data-open-tools="true"/);
  assert.match(theme,/\.bx-tabs\{position:fixed;left:max\(8px,env\(safe-area-inset-left\)\)/);
  assert.match(theme,/min-height:54px!important/);
  assert.match(theme,/\.bx-mobile-taskbar\{display:grid/);
  assert.match(theme,/html,body\{max-width:100%;overflow-x:hidden\}/);
  assert.match(theme,/fill:none!important;stroke:currentColor!important/);
  assert.doesNotMatch(theme,/\.bx-tabs\{[^}]*overflow-x:auto/s);
});

test('header keeps one transparent readable logo in dark mode without the BARATAYUDA caption',()=>{
  assert.match(nav,/bxHeader\.innerHTML='<div class="bx-brand"><\/div><div class="bx-theme-host"><\/div>'/);
  assert.doesNotMatch(nav,/class="bx-eyebrow">BARATAYUDA X/);
  assert.match(theme,/\[data-theme="dark"\] \.bx-logo\{[\s\S]*background:transparent/);
  assert.match(theme,/filter:brightness\(0\) invert\(1\)/);
});

test('More is a scrollable registry-driven bottom sheet',()=>{
  assert.match(nav,/for\(const \[,items\] of menuGroups\)/);
  assert.match(nav,/class="bx-more-sheet" role="dialog"/);
  assert.match(theme,/max-height:min\(64dvh,540px\)/);
  assert.match(theme,/\.bx-more-grid\{[^}]*overflow-y:auto/s);
  assert.match(theme,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(theme,/body\.bx-sheet-open \.ai-analyst-fab\{display:none!important\}/);
  assert.match(nav,/bxIcon\(id\)/);
  assert.match(nav,/market:'<path/);
  assert.match(nav,/universe:'<circle/);
});

test('mobile feature navigation stays in the app shell with a compact back control',()=>{
  assert.match(nav,/className='bx-view-back'/);
  assert.match(nav,/const bxViewStack=\[\]/);
  assert.match(nav,/more\?\.classList\.toggle\('active',overflowActive\)/);
  assert.match(theme,/\.bx-more\.active>summary/);
  assert.match(theme,/\.bx-view-back\{display:flex/);
  assert.doesNotMatch(decision,/\['ai','Diskusi AI'/);
});

test('Command Center is first and public-safe',()=>{
  assert.ok(decision.indexOf('commandCenterCard()')<decision.indexOf("pitchCard()+leagueCard()"));
  assert.match(decision,/01 \/ COMMAND CENTER/);
  assert.match(decision,/FPL Intelligence/);
  assert.match(decision,/Free transfers/);
  assert.match(decision,/Not fabricated/);
  assert.match(decision,/03 \/ FOOTBALL INTELLIGENCE/);
  assert.match(decision,/04 \/ LEARNING &amp; PERFORMANCE/);
  assert.match(nav,/function bxClosePublicGate\(\)/);
  assert.match(nav,/document\.body\.classList\.remove\('connecting-team'\)/);
  assert.match(nav,/if\(shell\)shell\.inert=false/);
  assert.match(nav,/showView=function\(view\)\{bxPublicShowView\(view\);if\(!state\.entry\)bxClosePublicGate\(\);\}/);
});

test('countdown is official, second-based, phase-aware and background-safe',()=>{
  assert.match(decision,/state\.bootstrap\?\.events/);
  assert.match(decision,/Date\.parse\(event\.deadline_time\)/);
  assert.match(decision,/setInterval\(tickCommandCountdown,1000\)/);
  assert.match(decision,/Math\.max\(0,Math\.ceil/);
  assert.match(decision,/EARLY PREPARATION/);
  assert.match(decision,/STRATEGIC PLANNING/);
  assert.match(decision,/FINAL ASSESSMENT/);
  assert.match(decision,/DECISION WINDOW/);
  assert.match(decision,/FINAL COUNTDOWN/);
  assert.match(decision,/GAMEWEEK LOCKED/);
  assert.match(decision,/document\.addEventListener\('visibilitychange'/);
  assert.match(decision,/class="bx-countdown"[\s\S]*<summary>/);
  assert.match(decision,/id="bxCountdownCompact"/);
  assert.match(command,/\.bx-countdown>summary/);
  assert.match(command,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(command,/body\[data-view=dashboard\] \.decision-first\{display:flex!important/);
  assert.match(command,/body\[data-view=dashboard\] \.decision-primary\{display:grid!important/);
});
