// SYNTHETIC DEMO DATA ONLY. Not GRID / professional / Riot data.
// Hero names are text labels; all stats below are invented for demonstration
// and must stay labelled "synthetic" in every UI/report surface.
export const DATA_LABEL = "synthetic-demo";

export const HEROES = [
  { id: "ahri", name: "Ahri", roles: ["mid"], tags: ["pick", "mobility"], power: 0.62, early: 0.55, late: 0.60 },
  { id: "azir", name: "Azir", roles: ["mid"], tags: ["scaling", "zone"], power: 0.58, early: 0.42, late: 0.82 },
  { id: "orianna", name: "Orianna", roles: ["mid"], tags: ["teamfight", "zone"], power: 0.60, early: 0.50, late: 0.78 },
  { id: "sylas", name: "Sylas", roles: ["mid", "jungle"], tags: ["skirmish", "mobility"], power: 0.61, early: 0.63, late: 0.58 },
  { id: "leesin", name: "Lee Sin", roles: ["jungle"], tags: ["early", "pick"], power: 0.59, early: 0.80, late: 0.40 },
  { id: "sejuani", name: "Sejuani", roles: ["jungle"], tags: ["engage", "frontline"], power: 0.57, early: 0.52, late: 0.66 },
  { id: "viego", name: "Viego", roles: ["jungle"], tags: ["reset", "skirmish"], power: 0.60, early: 0.55, late: 0.70 },
  { id: "aatrox", name: "Aatrox", roles: ["top"], tags: ["skirmish", "sustain"], power: 0.63, early: 0.60, late: 0.65 },
  { id: "ksante", name: "K'Sante", roles: ["top"], tags: ["frontline", "peel"], power: 0.56, early: 0.50, late: 0.68 },
  { id: "renekton", name: "Renekton", roles: ["top"], tags: ["early", "lane"], power: 0.58, early: 0.82, late: 0.38 },
  { id: "jax", name: "Jax", roles: ["top", "jungle"], tags: ["split", "scaling"], power: 0.61, early: 0.48, late: 0.85 },
  { id: "kaisa", name: "Kai'Sa", roles: ["adc"], tags: ["scaling", "mobility"], power: 0.62, early: 0.50, late: 0.80 },
  { id: "ashe", name: "Ashe", roles: ["adc", "support"], tags: ["pick", "utility"], power: 0.57, early: 0.62, late: 0.64 },
  { id: "varus", name: "Varus", roles: ["adc"], tags: ["poke", "pick"], power: 0.58, early: 0.66, late: 0.60 },
  { id: "zeri", name: "Zeri", roles: ["adc"], tags: ["scaling", "mobility"], power: 0.59, early: 0.44, late: 0.84 },
  { id: "caitlyn", name: "Caitlyn", roles: ["adc"], tags: ["lane", "siege"], power: 0.60, early: 0.74, late: 0.66 },
  { id: "rakan", name: "Rakan", roles: ["support"], tags: ["engage", "mobility"], power: 0.58, early: 0.54, late: 0.62 },
  { id: "lulu", name: "Lulu", roles: ["support"], tags: ["peel", "enchant"], power: 0.56, early: 0.58, late: 0.66 },
  { id: "nautilus", name: "Nautilus", roles: ["support"], tags: ["engage", "pick"], power: 0.57, early: 0.70, late: 0.48 },
  { id: "renata", name: "Renata Glasc", roles: ["support"], tags: ["peel", "teamfight"], power: 0.55, early: 0.52, late: 0.70 },
  { id: "taliyah", name: "Taliyah", roles: ["mid", "jungle"], tags: ["roam", "zone"], power: 0.59, early: 0.64, late: 0.58 },
  { id: "poppy", name: "Poppy", roles: ["top", "jungle", "support"], tags: ["peel", "frontline"], power: 0.55, early: 0.60, late: 0.56 },
  { id: "sion", name: "Sion", roles: ["top"], tags: ["frontline", "engage"], power: 0.54, early: 0.52, late: 0.72 },
  { id: "ezreal", name: "Ezreal", roles: ["adc"], tags: ["poke", "mobility"], power: 0.57, early: 0.52, late: 0.68 },
];

export const heroById = (id) => HEROES.find((h) => h.id === id) || null;

// Synthetic opponent profiles: tendency weights in [0,1], invented.
export const OPPONENTS = [
  {
    id: "demo-falcons", name: "Demo Falcons (synthetic)",
    pool: { ahri: 0.8, leesin: 0.75, kaisa: 0.7, rakan: 0.65, aatrox: 0.6 },
    tendencies: { earlyAggression: 0.78, dragonPriority: 0.66, splitPush: 0.30, teamfight: 0.55, poke: 0.35 },
    tempo: [0.72, 0.64, 0.52, 0.45], // synthetic strength by game phase quarters
  },
  {
    id: "demo-turtles", name: "Demo Turtles (synthetic)",
    pool: { azir: 0.85, sejuani: 0.8, zeri: 0.78, lulu: 0.7, ksante: 0.66 },
    tendencies: { earlyAggression: 0.28, dragonPriority: 0.58, splitPush: 0.42, teamfight: 0.80, poke: 0.48 },
    tempo: [0.40, 0.52, 0.68, 0.80],
  },
];

export const opponentById = (id) => OPPONENTS.find((o) => o.id === id) || null;

// Deterministic pair relations derived from tags (no invented match history).
const COUNTER_TAGS = { peel: ["engage", "mobility"], zone: ["mobility"], pick: ["scaling"], lane: ["scaling"], early: ["scaling"] };
const SYNERGY_TAGS = { engage: ["teamfight", "pick"], enchant: ["scaling"], peel: ["scaling"], zone: ["teamfight"] };

export function counterScore(hero, enemy) {
  let s = 0;
  for (const t of hero.tags) for (const u of enemy.tags) if ((COUNTER_TAGS[t] || []).includes(u)) s += 0.04;
  return Math.min(s, 0.12);
}
export function synergyScore(hero, ally) {
  let s = 0;
  for (const t of hero.tags) for (const u of ally.tags) if ((SYNERGY_TAGS[t] || []).includes(u)) s += 0.03;
  return Math.min(s, 0.09);
}
