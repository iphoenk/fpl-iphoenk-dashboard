# BARATAYUDA X — Capability Acceptance Matrix

Status per 2026-12-10. Production baseline is commit `6008269`; the mobile
Command Center/countdown work below is verified on its feature branch and must
not be marked live until its PR is merged and the production alias is validated.
Status taxonomy: PASS / FAIL / BLOCKED / NOT VERIFIED / NOT
APPLICABLE. A feature's navigation tab or file existing is not by itself
evidence of PASS — each row cites the concrete artifact checked, and
reachability claims are checked by clicking the actual rendered nav control in
a Playwright spec (never `page.goto('/#view')`), not by bundle/source grep
alone.

**Live mobile hotfix (PR #252):** two bugs reported by the user testing the
PR #249 release on real hardware (a notched iPhone), neither caught by CI
since headless Chromium reports `env(safe-area-inset-top)` as 0 (no notch
emulated): (1) `.bx-header` and `.bx-tabs` were independently
`position:sticky` with the tabs bar hardcoded to `top:calc(60px + env(...))`,
assuming a fixed 60px header height — overlapped on a real notch. Fixed by
wrapping both in one `.bx-nav-wrap{position:sticky;top:0}` container so they
stack in normal document flow with no height to guess. (2) The real FPL
iphoenk logo had been shrunk to 28×28px beside a new large
`<strong>BARATAYUDA.</strong>` text wordmark, visually reading as if the logo
had been replaced. Fixed by removing the wordmark, restoring the logo's
prominent size via CSS, and demoting "BARATAYUDA X" to a small caption.
Verified via a forced-notch debug script (0px overlap regardless of header
height) and a Playwright screenshot confirming visual hierarchy; shipped and
confirmed live via the same byte-diff method as PR #249.

**Root-cause defect fixed this release (PR #249):** five stacked historical
navigation generations (`ui.html`'s original `.sidebar .nav`, `refined-layout.js`'s
`advanced-menu`/`mobile-bottom-nav`/`mobile-more`, `approved-layout.js`'s
`.approved-navigation`, `desktop-shell.js`'s hardcoded `.app-side` rail) each
took a one-time snapshot of registered views before Universe Scanner and
Rival Radar (items 4/5, already merged in #245/#246) finished registering
themselves. Confirmed via a live-HTML grep before the fix: zero
`data-view="rivals"`/`data-view="universe"` anywhere in production — both
features were reachable only via a direct URL hash, never through any real
UI control. `baratayuda-x-nav.js` replaces all five with one nav built from
the live `menuGroups` registry at build-completion time, so every past and
future registered view is automatically reachable. Verified live: production's
served bundle was byte-diffed against the exact locally-tested build
(`bxBuild`/`bxSyncActive`, `bx-brand-text`, the 116px header-actions floor all
present), and `tests/browser/baratayuda-x-nav.spec.mjs` clicks through the
real "More" overflow to reach both views under Playwright with frozen fixtures.
This release does **not** claim items 4/5's remaining scope gaps are closed —
only that what was already shipped is now actually discoverable.

| # | Approved requirement | Status | Evidence | Gap to full scope |
|---|---|---|---|---|
| 1 | AI Analyst — V12 tool calling, evidence-based discussion, decision snapshots | **PARTIAL** | First functional increment (branch `feature/ai-analyst-public-dashboard`, rebased and integrated this release): real streaming LLM chat via Vercel AI SDK `streamText` + AI Gateway (`ai-analyst-server.mjs`, `POST /api/ai-analyst/chat`, fails closed to `NOT_CONFIGURED` with no fabricated reply when `AI_GATEWAY_API_KEY` is unset), 12 governed read-only tools wired to the SAME existing public services (`ai-analyst-tools.mjs`, no competing scoring engine — `analyze_squad`/`simulate_transfers`/`analyze_captaincy` all read the one shared `multiuser-decision-server.mjs` service; `evaluate_predictions` reuses `/api/forecast-archive`'s existing `evaluateForecast()` pipeline rather than building a second one), per-IP token-bucket rate limiting, 600-char/40-message/4000-char-per-message input clamping, a system prompt instructing the model to treat tool output and user "simulation assumptions" as data, floating discussion button + mobile/desktop chat panel on every page in both themes (`ai-analyst-ui.js`/`ai-analyst.css`, registered in both `build-vercel.mjs` and `build.mjs`), 18 passing `node --test` cases (`tests/ai-analyst-tools.test.mjs`, `tests/ai-analyst-server.test.mjs`). `AI_GATEWAY_API_KEY` is **not yet set** in the Vercel project as of this release — the endpoint will deploy and fail closed with a clear "not configured" message until that credential is added. | Not yet done: decision-snapshot persistence (no "save this AI discussion/decision" record is written anywhere — the conversation is stateless per request by design, matching this repo's no-cross-user-persistence rule, but that also means there is no durable decision-snapshot artifact yet); Canonical V12 tool-calling is only as good as the underlying `analyze_squad` service's own V12 passthrough (it already reports `model_mode` honestly, this PR added no new V12 integration); the alternative Cloudflare-Worker build (`npm run build` → `worker/index.js`) gets the UI but NOT the chat endpoint — that build concatenates `.mjs` source directly and cannot inline the `ai`/`@ai-sdk/gateway` npm dependency trees, so the AI Analyst endpoint is Vercel-deployment-only in this increment; no load/concurrency test beyond the existing per-instance bounded-pool pattern reused from `multiuser-decision-server.mjs`; `plan_chips` is explicitly discussion-only (no dedicated chip-timing optimizer exists in this codebase, so it surfaces fixture-calendar facts, not a recommendation) and should not be read as more than the acceptance criteria's floor for that tool; **blocked on the owner setting `AI_GATEWAY_API_KEY` in Vercel** before the model can actually respond in production. |
| 2 | BARATAYUDA X visual transformation (mandatory), Light/Dark Mode preserved | **PARTIAL (Milestone 2 of 2, step 1 of 2 shipped)** | Milestone 1 (PR #249, live): re-skinned the app to the approved dark-teal/mint/gold palette (`baratayuda-x-theme.css`) and replaced the five stacked legacy nav surfaces with one registry-driven nav/header (`baratayuda-x-nav.js`). Mobile hotfix (PR #252, live): fixed a real-hardware header/tabs overlap and a logo-vs-wordmark regression (see note above). Milestone 2 step 1 (PR #253, live): added the approved prototype's "01 / DECISION GATE" / "02 / SQUAD PORTRAIT" / "03 / MINI-LEAGUE" eyebrow section labels and spacing/radius refinement (`baratayuda-x-command-center.css`) over the real, already-wired `planCard()`/`pitchCard()`/`leagueCard()` panels in `decision-first.js` — pure CSS, zero DOM reordering. Light/Dark Mode and persistence (`theme.js`) preserved throughout and verified via `tests/browser/baratayuda-x-nav.spec.mjs`'s theme-toggle test; player photos, the interactive pitch and mobile safe-area padding all unchanged and covered by the existing `d10-acceptance.spec.mjs`/`refresh-icon.spec.mjs`/`overview-responsive.spec.mjs`/`routes.spec.mjs` suites, which still pass (touch-target baseline unchanged). All three releases confirmed live via the production byte-diff method (distinctive code markers grepped from the live-fetched HTML against a fresh local build of the merged commit). See also the "Urgent mobile Command Center release gate" section below (owner-authored, separate workstream) for Milestone 2 step 2 progress. | Milestone 2 step 2: see the dedicated section below — in progress on a separate workstream, not yet confirmed PASS by this document's own evidentiary standard. The prototype's "Football intelligence" evidence-weighting bars (Individual/Opponent/Tactics/Starting-certainty/Own-team-form, fixed demo percentages) are explicitly a reference weighting in the prototype itself, not a computed score — deliberately left unbuilt rather than fabricated, since no equivalent real weighting exists in this codebase. |
| 3 | Learning Loop — forecast benchmarking and decision regret | **PARTIAL / BLOCKED** | `forecastAccuracy()` exists in `baratayuda-x-foundation.mjs` (pure, tested in `tests/baratayuda-x-foundation.test.mjs`), fails closed unless every entry is `frozen_before_deadline` and `finalized`. It is **unwired** — no UI view calls it. Separately, a real frozen-prediction-ledger backend already exists (`/api/forecast-archive`, `phase-one-server.mjs`, `phase-one.mjs`) with per-GW MAE already computed and settled against Official FPL. | Benchmarking: needs a view that aggregates the existing per-GW archive across history and calls `forecastAccuracy()` for bias/RMSE trend (not yet built). Decision regret: **BLOCKED** — `docs/PREDICTION_LEDGER.md` gap G5 confirms only per-player predictions are recorded, not decisions (captain, transfers chosen); regret cannot be computed honestly without first capturing decision snapshots, which do not exist yet. |
| 4 | Universe Scanner — per-position Venn diagrams, last-3-match evidence, tactical intelligence, player comparison | **PARTIAL** | Shipped MVP (`universe-scanner.mjs`/`-ui.js`) classifies eligible-not-owned players and flags one-haul-driven vs evenly-spread form using real `element-summary` history (a form of recent-match evidence). No Venn diagram, no explicit "last 3 matches" breakdown view, no tactical-intelligence layer, no side-by-side player comparison UI. **As of PR #249, genuinely reachable via the nav** (previously shipped but reachable only via `/#universe` hash — see root-cause note above). | All four listed enhancements remain to be built on top of the existing classification. |
| 5 | Rival Radar — ownership matrix, captain exposure, differentials, relative expected gain | **PARTIAL / BLOCKED** | Shipped MVP ranks rivals AHEAD/BEHIND/TIED by published season total only (`rival-radar.mjs`/`-ui.js`). A pure function `rivalRelativeGain()` already exists and is tested, but requires per-entry **current-GW effective points and captain multiplier** — data the MVP deliberately does not fetch (to avoid the expensive per-participant picks fetch already flagged as a cost concern for Awards). **As of PR #249, genuinely reachable via the nav** (previously shipped but reachable only via `/#rivals` hash — see root-cause note above). | Ownership matrix, captain exposure and differentials all need a new per-participant current-GW picks fetch across the mini-league (cost/caching decision needed before implementation, not yet made). `rivalRelativeGain()` wiring is blocked on the same data gap. |
| 6 | Strategy Presets — Fortress/Steady/Balanced/Hunter/Berserk, adaptive to mini-league conditions | **PARTIAL** | Shipped: 3 static presets (Conservative/Balanced/Aggressive) filtering by horizon + minimum gain only (`strategy-presets.mjs`). | Not the approved 5-preset naming/set; no adaptive logic exists — presets are fixed thresholds, not conditioned on mini-league state (e.g. rival gap from Rival Radar). Depends on item 5 for any adaptive signal. |
| 7 | Six-repository capability adoption, incl. OpenFPL / Open FPL Solver as validated offline challengers | **PARTIAL** | `docs/ADOPTION_BACKLOG.md` (updated 2026-10-25) lists already-shipped ideas (xGI/defensive-contribution analysis, prediction archive, FT reconstruction, mini-league awards, differential metrics) and an explicit remaining-gaps list (Monte Carlo — blocked, source repo has only a README; minutes model; odds-to-xG; price-change history; audit journal; last-good snapshot; ledger-to-V12 link). | OpenFPL / Open FPL Solver are not mentioned in the existing backlog docs at all — no evaluation has been done; this is new scope, not yet started. |
| 8 | Canonical V6/V12 integration, complete and verified | **BLOCKED** | `docs/N5_V12_CONTRACT_COMPATIBILITY.md`: three frontend consumers currently fail closed (not crash, not wrong numbers, but unhelpful wording) when a real canonical `FPL_V12_CANONICAL_DECISION_V1` payload arrives. A scoped fix is designed but explicitly **not implemented**, blocked on an unavailable redacted real canonical payload sample needed to confirm the `decision.scenarios` shape matches the public contract. `FPL_V12_CANONICAL_URL` must stay unset in production until this ships, per the same doc. | Cannot be completed without the blocking artifact (real redacted canonical sample) or an explicit decision to implement against the public-contract shape as a hypothesis and verify later. |

## Urgent mobile Command Center release gate

Feature-branch evidence:

- Fixed five-column mobile bottom dock: Home, My Team, Transfers, League and More. The dock uses iOS safe-area insets and has no horizontal navigation scrolling.
- Mobile density correction replaces character/emoji-like dock marks with consistent outline SVG icons, reduces the dock and AI button footprint, and changes the four-unit countdown into a compact live summary with expandable second-level detail.
- In-app feature navigation keeps the dock visible, marks More active for overflow features such as Price Watch, provides a compact mobile back control, and restores each panel's previous scroll position instead of forcing users to navigate with the browser chrome.
- Diskusi AI has one persistent entry point only: the right-side floating control. The duplicate Football Intelligence card is removed.
- More is generated from the complete live `menuGroups` registry and opens a vertically scrollable bottom sheet; no direct-hash-only discoverability claim is accepted.
- `01 / COMMAND CENTER` renders before Squad Portrait for both connected teams and public visitors without an Entry ID.
- The Official FPL deadline countdown derives its target from `bootstrap-static.events[].deadline_time`, updates text once per second without refetching, clamps at zero, recalculates on visibility return, and exposes all six preparation phases.
- Sections `03 / FOOTBALL INTELLIGENCE` and `04 / LEARNING & PERFORMANCE` link only to existing functional views and label partial capability honestly.
- Automated gate: 411/411 Node tests, Vercel build, Worker build, browser syntax and `git diff --check` pass on the feature branch.

Still required before marking production PASS: PR/CI completion, Vercel READY,
live click-through at 320/375/393/430/768/1440 in both themes, production
horizontal-overflow measurements, and saved before/after screenshots. Chromium
emulation is not physical iPhone Safari evidence.

## What "done" would require, honestly

Items 1, 2, 7 (OpenFPL/Solver) are not started. Items 3, 4, 5, 6 have real, tested,
non-duplicated building blocks already in the codebase but are not wired to the
depth the approved scope describes. Item 8 has a designed fix blocked on external
data, not effort. None of the three merged PRs (#245 Universe Scanner, #246 Rival
Radar, #247 Strategy Presets) should be read as completing their corresponding
scope item — each is the first functional increment only, consistent with the
incremental-release instruction. This matrix is the source of truth for what
remains; subsequent PRs should update the relevant row(s) with new evidence rather
than restate the row as PASS without a cited artifact.
