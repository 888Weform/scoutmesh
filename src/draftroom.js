// B-shell only (Sky's The Limit Cat2): Fearless Draft room + report export.
// Fearless rule: a hero picked by either team in an earlier game of the
// series cannot be picked again by anyone in later games.
import { heroById, DATA_LABEL } from "./data.js";
import { scoutReport, DEFAULT_WEIGHTS } from "./engine.js";

export class FearlessSeries {
  constructor({ bestOf = 5 } = {}) {
    if (![1, 3, 5].includes(bestOf)) throw new Error("bestOf must be 1, 3 or 5");
    this.bestOf = bestOf;
    this.games = []; // [{blue:[ids], red:[ids], bans:[ids]}]
    this.current = { blue: [], red: [], bans: [] };
  }
  usedHeroIds() {
    const used = new Set();
    for (const g of this.games) for (const id of [...g.blue, ...g.red]) used.add(id);
    return used;
  }
  unavailableIds() {
    return [...this.usedHeroIds(), ...this.current.blue, ...this.current.red, ...this.current.bans];
  }
  isAvailable(heroId) { return !this.unavailableIds().includes(heroId); }
  pick(side, heroId) {
    if (!["blue", "red"].includes(side)) throw new Error(`unknown side ${side}`);
    if (!heroById(heroId)) throw new Error(`unknown hero ${heroId}`);
    if (this.usedHeroIds().has(heroId)) throw new Error(`fearless-locked: ${heroId} was picked in an earlier game`);
    if (this.current.blue.includes(heroId) || this.current.red.includes(heroId)) throw new Error(`already picked this game: ${heroId}`);
    if (this.current.bans.includes(heroId)) throw new Error(`banned this game: ${heroId}`);
    if (this.current[side].length >= 5) throw new Error(`${side} already has 5 picks`);
    this.current[side].push(heroId);
    return this.state();
  }
  ban(heroId) {
    if (!heroById(heroId)) throw new Error(`unknown hero ${heroId}`);
    if (!this.isAvailable(heroId)) throw new Error(`cannot ban unavailable hero ${heroId}`);
    this.current.bans.push(heroId);
    return this.state();
  }
  finishGame() {
    if (this.games.length >= this.bestOf) throw new Error("series already complete");
    if (this.current.blue.length !== 5 || this.current.red.length !== 5)
      throw new Error(`game incomplete: blue=${this.current.blue.length}/5 red=${this.current.red.length}/5`);
    this.games.push(this.current);
    this.current = { blue: [], red: [], bans: [] };
    return this.state();
  }
  state() {
    return {
      bestOf: this.bestOf, gameNumber: Math.min(this.games.length + 1, this.bestOf),
      gamesPlayed: this.games.length, seriesComplete: this.games.length >= this.bestOf,
      current: structuredClone(this.current),
      fearlessLocked: [...this.usedHeroIds()].sort(),
    };
  }
}

// Transparent, adjustable weights: normalised copy + validation for the UI.
export function normaliseWeights(weights = DEFAULT_WEIGHTS) {
  const entries = Object.entries(weights);
  if (entries.some(([, v]) => typeof v !== "number" || v < 0)) throw new Error("weights must be non-negative numbers");
  const sum = entries.reduce((a, [, v]) => a + v, 0);
  if (sum <= 0) throw new Error("weights must sum to > 0");
  return Object.fromEntries(entries.map(([k, v]) => [k, Math.round((v / sum) * 1000) / 1000]));
}

// One-click Markdown scouting report (print/export surface for coaches).
export function reportMarkdown({ opponentId, series = null, weights } = {}) {
  const unavailableIds = series ? series.unavailableIds() : [];
  const r = scoutReport({ opponentId, unavailableIds, weights });
  const lines = [
    `# Scouting report — ${r.opponent}`,
    ``,
    `> Data label: **${DATA_LABEL}** (invented demo data, not GRID/professional data).`,
    ``,
    `## Opponent profile`,
    `- Style: ${r.profile.style}`,
    `- Comfort pool: ${r.profile.pool.map((p) => `${p.hero} (${p.comfort})`).join(", ")}`,
    `- Tendencies: ${Object.entries(r.profile.tendencies).map(([k, v]) => `${k}=${v}`).join(", ")}`,
    ``,
    `## Recommended picks (Fearless-unavailable excluded: ${unavailableIds.length})`,
    ...r.draft.recommendations.map((x, i) => `${i + 1}. **${x.hero}** score=${x.score} risk=${x.risk} breakdown=${JSON.stringify(x.breakdown)}`),
    ``,
    `## Macro plan`,
    ...r.macro.steps.map((s) => `- ${s.phase} (opp strength ${s.opponentStrength}): ${s.directive}`),
    ``,
    `## Evidence check`,
    `- ok=${r.evidenceCheck.ok}${r.evidenceCheck.problems.length ? " problems=" + r.evidenceCheck.problems.join("; ") : ""}`,
  ];
  if (series) {
    const st = series.state();
    lines.push(``, `## Series state`, `- Game ${st.gameNumber}/${st.bestOf}, fearless-locked: ${st.fearlessLocked.join(", ") || "none"}`);
  }
  return lines.join("\n") + "\n";
}
