# Gameweek Plan and squad strength

`gameweek-plan.mjs` adds an additive `gameweek_plan` object to the existing `GET /api/decision` response. The `#gwplan` page renders it.

## Boundaries
- It evaluates scenarios A, B and C that `/api/decision` already selected. It does not search for transfers, so there is still one public transfer authority.
- Non-canonical and deterministic. No Monte Carlo, no FPL login, nothing is written to FPL.
- The advisory fields `hit_points` and `net_gain` stay `null`. The plan's `estimated_hit` and `estimated_net_gain` are labelled estimates based on published history, or on one free transfer when the balance is unknown.

## Score (0-100)
| Part | Weight | Measure |
|---|---|---|
| Starting XI | 60 | Best-XI projected points, without the captain bonus |
| Captain | 15 | Projection of the best captain |
| Likely to start | 15 | Mean start probability of the next XI (public model only) |
| Bench | 10 | Projected points of the four reserves |

The three projection parts share one scale: 0 is half of the most-owned legal squad, 70 is level with it, 100 is a greedy legal squad with no budget limit. When start probabilities are missing, that part is left out and the other weights are rescaled. Bands: 85 Elite, 72 Strong, 58 Solid, 42 Fair, below that Needs work.

The weights, the 70 anchor and the bands are design choices. They have not been validated against actual points.

## Suggestions
- Transfers: the route with the highest estimated net gain, if it is at least +1 xP over the horizon. Otherwise hold.
- Chips: Bench Boost from 12 xP and Triple Captain from 8 xP, only when this is the best gameweek in the horizon, or when the chip expires after this gameweek. Wildcard and Free Hit are not scored.

## Horizon
The page asks for three gameweeks. If the shared model is older than six hours, the API falls back to one gameweek of official `ep_next` and the page says so.

## Provenance
Independent implementation. Public product pages were read for feature ideas only. No third-party code, assets, formula or text was used.
