// ScoutMesh Core engine: pure, deterministic, no LLM key required.
// Every conclusion carries evidence rows {source, formula, inputs} so a
// reviewer can recompute it. Data is synthetic-demo (see data.js).
import { HEROES, heroById, opponentById, counterScore, synergyScore, DATA_LABEL } from "./data.js";

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const round3 = (x) => Math.round(x * 1000) / 1000;

export function profileOpponent(opponentId) {
  const opp = opponentById(opponentId);
  if (!opp) throw new Error(`unknown opponent: ${opponentId}`);
  const pool = Object.entries(opp.pool)
    .map(([id, comfort]) => ({ hero: heroById(id)?.name ?? id, heroId: id, comfort }))
    .sort((a, b) => b.comfort - a.comfort);
  const t = opp.tendencies;
  const style = t.earlyAggression >= 0.6 ? "early-aggression"
    : t.teamfight >= 0.7 ? "late-teamfight" : "balanced";
  const weakestPhase = opp.tempo.indexOf(Math.min(...opp.tempo));
  return {
    agent: "opponent_profiler", dataLabel: DATA_LABEL, opponent: opp.name, style,
    pool, tendencies: t, tempo: opp.tempo, weakestPhase,
    evidence: [
      { source: `opponents.${opp.id}.tendencies`, formula: "style = earlyAggression>=0.6 ? early : teamfight>=0.7 ? late : balanced", inputs: t },
      { source: `opponents.${opp.id}.tempo`, formula: "weakestPhase = argmin(tempo)", inputs: { tempo: opp.tempo, weakestPhase } },
    ],
  };
}

export const DEFAULT_WEIGHTS = { power: 0.35, comfort: 0.25, counter: 0.20, synergy: 0.10, tempoFit: 0.10 };

export function recommendPicks({ opponentId, role = null, allyIds = [], enemyIds = [], bannedIds = [], unavailableIds = [], weights = DEFAULT_WEIGHTS, topN = 5 }) {
  const opp = opponentById(opponentId);
  if (!opp) throw new Error(`unknown opponent: ${opponentId}`);
  const wSum = Object.values(weights).reduce((a, b) => a + b, 0);
  if (wSum <= 0) throw new Error("weights must sum to > 0");
  const blocked = new Set([...bannedIds, ...unavailableIds, ...allyIds, ...enemyIds]);
  const allies = allyIds.map(heroById).filter(Boolean);
  const enemies = enemyIds.map(heroById).filter(Boolean);
  const lateBias = opp.tempo[3] - opp.tempo[0]; // >0: opponent scales, answer early (and vice versa)
  const scored = HEROES
    .filter((h) => !blocked.has(h.id) && (!role || h.roles.includes(role)))
    .map((h) => {
      const comfort = 1 - (opp.pool[h.id] ?? 0) * 0.5; // deny opponent comfort picks value
      const counter = enemies.length ? enemies.reduce((a, e) => a + counterScore(h, e), 0) / enemies.length : 0.04;
      const synergy = allies.length ? allies.reduce((a, e) => a + synergyScore(h, e), 0) / allies.length : 0.03;
      const tempoFit = clamp01(0.5 - lateBias * (h.late - h.early));
      const parts = { power: h.power, comfort, counter: counter / 0.12, synergy: synergy / 0.09, tempoFit };
      const score = Object.entries(weights).reduce((a, [k, w]) => a + (w / wSum) * clamp01(parts[k]), 0);
      return {
        heroId: h.id, hero: h.name, roles: h.roles, score: round3(score),
        breakdown: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, round3(clamp01(v))])),
        risk: h.early < 0.45 && opp.tendencies.earlyAggression > 0.6 ? "weak early vs aggressive opponent" : "none flagged",
        evidence: [{ source: `heroes.${h.id}`, formula: "score = Σ w_i/wSum * part_i (power,comfort,counter,synergy,tempoFit)", inputs: { weights, parts } }],
      };
    })
    .sort((a, b) => b.score - a.score || a.heroId.localeCompare(b.heroId));
  return { agent: "draft_advisor", dataLabel: DATA_LABEL, opponent: opp.name, role, recommendations: scored.slice(0, topN) };
}

export function macroPlan(opponentId) {
  const p = profileOpponent(opponentId);
  const phaseNames = ["0-14min", "14-25min", "25-35min", "35min+"];
  const steps = p.tempo.map((v, i) => ({
    phase: phaseNames[i], opponentStrength: v,
    directive: i === p.weakestPhase ? "press advantage: force objectives in their weakest phase"
      : v >= 0.7 ? "avoid even fights; trade cross-map" : "play standard lanes, track jungle",
  }));
  if (p.tendencies.dragonPriority >= 0.6) steps[1].directive += "; contest first two dragons (their priority)";
  if (p.tendencies.splitPush >= 0.4) steps[2].directive += "; keep a wave-clear answer for split push";
  return { agent: "macro_planner", dataLabel: DATA_LABEL, opponent: p.opponent, style: p.style, steps,
    evidence: [{ source: "profileOpponent", formula: "directive from tempo argmin / >=0.7 and tendency thresholds", inputs: { tempo: p.tempo } }] };
}

// Evidence checker: rejects conclusions with no evidence or unlabelled data.
export function checkEvidence(report) {
  const problems = [];
  const walk = (node, path) => {
    if (!node || typeof node !== "object") return;
    if (node.agent && !node.evidence && !node.recommendations) problems.push(`${path}: agent output without evidence`);
    if (node.dataLabel && node.dataLabel !== DATA_LABEL) problems.push(`${path}: unexpected dataLabel ${node.dataLabel}`);
    for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
  };
  walk(report, "$");
  if (report.dataLabel !== DATA_LABEL) problems.push("$: missing synthetic data label");
  return { agent: "evidence_checker", ok: problems.length === 0, problems };
}

// Full scout chain used by both shells (A runtime + B report).
export function scoutReport({ opponentId, role = null, allyIds = [], enemyIds = [], bannedIds = [], unavailableIds = [], weights } = {}) {
  const profile = profileOpponent(opponentId);
  const draft = recommendPicks({ opponentId, role, allyIds, enemyIds, bannedIds, unavailableIds, weights });
  const macro = macroPlan(opponentId);
  const report = { dataLabel: DATA_LABEL, opponent: profile.opponent, profile, draft, macro };
  report.evidenceCheck = checkEvidence(report);
  return report;
}
