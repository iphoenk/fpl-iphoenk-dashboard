# BARATAYUDA X — owner-approved foundation

Owner direction 2026-12-10: use the approved standalone BARATAYUDA Command Center prototype as visual baseline; retain Light/Dark switch and existing preference key. Adopt capabilities from six references below, not six competing engines. This is a staging foundation, not deployed or fully integrated.

## Status (2026-12-10, this branch)
- Step 1 (reconcile #239/#242/#243): DONE on this integration branch — all three applied cleanly via `git am`/cherry-pick onto main, zero manual conflict resolution, 397/397 unit tests green afterward. Still separate open PRs upstream; this branch is where they're combined for preview.
- Step 2 (approved visual layout): partially pre-existing — `approved-layout.css/js` (header, nav, gameweek-summary panel) were already wired into both build scripts from an earlier session. The five Command-Center tabs (Command/Rival Radar/Universe/Transfer Lab/Learning) from the static prototype are NOT yet built as a themed tab group; only Universe Scanner exists so far, as a standard dashboard view (see below), not in the prototype's dedicated tab chrome.
- Universe Scanner: WIRED to real data this branch. `baratayuda-x-foundation.mjs` and `universe-scanner.mjs` are now part of the browser bundle (`/*__DOMAIN__*/` concatenation in both `scripts/build.mjs` and `scripts/build-vercel.mjs`). `universe-scanner-ui.js` adds a real "Universe Scanner" tab under Scouting, using the connected team's actual `state.picks`/`state.players` for OUR15/Starting XI, live bootstrap `status==='a'` for the eligible universe, and the real official `element-summary/{id}/` history endpoint (last 3 entries) for the one-haul-concentration flag. No mock data path exists for this view; with no connected team it shows an explicit connect-prompt empty state, never fabricated squad data.
- Not yet wired: `rivalRelativeGain`, `reconcileTransferNumbers`, `presentationState` (Rival Radar, Transfer Lab, decision-snapshot gating) have no UI consumer yet — they exist as tested, isolated functions only.
- AI Analyst (item 7 below): first functional increment landed on `feature/ai-analyst-public-dashboard` — see `docs/BARATAYUDA_X_ACCEPTANCE_MATRIX.md` row 1 for the full honest status (what's wired, what's explicitly out of scope). Summary: real streaming LLM via Vercel AI SDK + AI Gateway, 12 read-only tools reusing existing public services (no competing V12), fails closed with no credential, per-IP rate limiting, floating UI on every page/theme. Decision-snapshot persistence and the Worker-build code path remain unbuilt.
- Steps 3 (V6/V12 ownership split) is enforced by construction: nothing added here computes a score or decision; see each function's own "audit, don't recommend" comment.
- Six-source adoption: unchanged from the registry below — 3 of 6 sources remain license-unverified and untouched; the 2 MIT/Apache-2.0 candidates (OpenFPL, open-fpl-solver) are not yet integrated as offline challengers.

## Design contract
Keep the prototype's dark (#0b1518, #122327, #92e4b4) and light (#f0f3ee, #ffffff, #176b45) palette, responsive metric strip, Command, Rival Radar, Universe, Transfer Lab, Learning and floating decision discussion. Preserve existing dashboard functionality, keyboard navigation, focus, and both themes. Use theme.js and fpl-iphoenk-theme; no second theme toggle. Validate 393/768/1440px and iPhone Safari. No historical screenshot data in live UI. Approved prototype HTML is an offline design artifact, not a data provider.

## Source adoption registry
- https://github.com/JonnoMillar/fpl-insights — all rights reserved, LICENSE checked; independently build pitch, per-match evidence, ticker, rival analysis. No source/assets reuse absent permission.
- https://github.com/nathannq/fpl-optimizer — no license metadata found; independently implement last-three consistency, differential evidence, temporal holdout and explainability; LightGBM/SHAP only from separately verified packages, no code transplant.
- https://github.com/bitniktech/fpl-armband — public indexed docs available, connector returned 404; license unverified. Independently build read-only analyst tool interface, evidence overrides with provenance, no source reuse.
- https://github.com/daniegr/OpenFPL — MIT LICENSE checked; candidate offline challenger. Pin commit, audit dependencies/data/model rights and retain notices before reuse. Evaluate on forward snapshots.
- https://github.com/solioanalytics/open-fpl-solver — Apache-2.0 LICENSE checked; canonical successor to sertalpbilal/FPL-Optimization-Tools. Candidate offline optimization challenger; audit NOTICE, dependencies, pin commit and document modifications before reuse.
- https://github.com/QuisTech/fpl-optimizer — proprietary LICENSE expressly forbids use, copying and competitive use. Evaluation only; do not use its software, assets, or implementation. Independently specify generic risk/ownership optimization from BARATAYUDA requirements and standard mathematics.

No third-party code, assets, model weights or datasets imported in this foundation.

## Delivery sequence
1. Reconcile existing PRs (#239, #242, #243 and other open work) with owner-approved baseline, no overlapping writes. Resolve canonical contract frontend incompatibility before enabling canonical URL.
2. Integrate approved layout with existing CSS/theme.js; retain public multi-user flows. Only validated decision snapshot drives headline actions; public fallback visibly non-canonical, never an executable ACT. No new scheduler.
3. V6 supplies factual records, timestamps, sources, player/fixture IDs and finalized historical matches. V12 owns scores, predictions, tactical assessment, strategy, scenario optimization. Never commit private engine data into public repo.
4. Add V12 screening: three finalized GW values, actual minutes, repeatability and one-haul concentration; separate last-three all-competition evidence from FPL points. Next match is primary, 3/5 GW secondary. Penalty/corner/free-kick role, rotation, coach and opponent tactics; missing evidence unavailable.
5. Rival Radar: compare published picks for same GW, top ten ICON+ (owner-only league context stays private), effective ownership including captain multipliers, gap and relative gain; never infer unpublished rival picks.
6. Transfer Lab: HOLD/one/two/more moves within legal constraints, verified selling prices/bank/FT, hit and option value separate, XI+C comparison same snapshot/horizon; unknown economics block execution. Chip strategy follows verified season rules. OpenFPL and open-fpl-solver run offline as challengers; V12 retains authority.
7. AI analyst read-only tools: read snapshot, compare players, request V12 simulation, cite facts; no made-up numbers or arbitrary account mutations. Historical/active/sandbox state distinct.
8. Learning: freeze pre-deadline predictions, evaluate finalized GW, MAE/bias/calibration, decision regret, baseline vs challengers, rolling temporal split/no look-ahead. No automatic model promotion without evidence.

## Release gates
- Same season, target GW, entry, horizon, source-squad GW, input fingerprint and revision across surfaces; fail closed on missing or mismatched evidence.
- Do not set canonical production endpoint until redacted real contract and UI acceptance pass. No exposed secrets or private data.
- npm ci, npm test, npm run build:vercel, npm run check:browser, npm run build, browser checks, reviewed PR and preview acceptance. Production requires separate authorization.
- This branch contains only an isolated original foundation helper and its tests plus this plan. Not a live integration or claim of six imported dependencies.
