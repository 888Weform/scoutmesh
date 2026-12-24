# ScoutMesh Core (skeleton, 2026-12-24)

Deterministic LoL scouting/draft engine + agentic-web runtime. No LLM key
required; BYOK is a planned optional enhancer. **All data is synthetic demo
data** (`synthetic-demo` label enforced in code/tests), not GRID/professional
data. Hero names are text labels only; no Riot/Cloud9 assets.

## Run
```sh
npm test          # node --test, 17 tests
npm run serve     # http://127.0.0.1:8765  (ES modules need HTTP, not file://)
```

## Layout
- Shared core: `src/data.js` (synthetic dataset), `src/engine.js`
  (opponent_profiler / draft_advisor / macro_planner / evidence_checker /
  scout_report; every conclusion carries evidence rows + formula).
- A shell (Open Agentic Web): `agent-manifest.json`, `networks/scoutmesh.json`,
  `peer/` (independent peer site), `src/runtime.js` (manifest/network
  validation, bounded execution, consent-gated peer loading, sly_data
  default-deny), `src/conformance.js` (public self-check; CORS item is
  manual until deployed).
- B shell (Sky's The Limit Cat2): `src/draftroom.js` (Bo5 Fearless series
  state machine, pick/ban guards, transparent weights, Markdown report).
- `index.html` is a developer harness exercising both shells; final A/B
  submission UIs, copy and videos are separate (see docs/DIFFERENTIATION.md).

## Not yet done (honest gaps)
Public hosting + CORS verification; final A/B UIs; JetBrains/Junie workflow
evidence for B (`.idea/.junie`, AI_SHOWCASE.md — must come from real use,
not fabricated); GRID adapter (optional, default off); demo videos
(A: user real voice, <2min); Devpost copy/screenshots. Nothing submitted.
