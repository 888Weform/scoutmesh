// A-shell only (Open Agentic Web): lightweight browser runtime.
// Implements the plan's MVP profile points: manifest index, data-defined
// network (tools[]/instructions/tool refs), consent-gated peer loading,
// sly_data (private context) denied across sites by default, bounded
// execution (depth / call count / wall time). No key required; BYOK is an
// optional enhancer handled by the UI layer, never by this runtime.
import { profileOpponent, recommendPicks, macroPlan, checkEvidence, scoutReport } from "./engine.js";

export const TOOL_REGISTRY = {
  opponent_profiler: (args) => profileOpponent(args.opponentId),
  draft_advisor: (args) => recommendPicks(args),
  macro_planner: (args) => macroPlan(args.opponentId),
  evidence_checker: (args) => checkEvidence(args.report),
  scout_report: (args) => scoutReport(args),
};

export function validateManifest(m) {
  const errors = [];
  if (!m || typeof m !== "object") return { ok: false, errors: ["manifest is not an object"] };
  if (!m.name) errors.push("missing name");
  if (!m.version) errors.push("missing version");
  if (!Array.isArray(m.networks) || m.networks.length === 0) errors.push("networks must be a non-empty array");
  for (const n of m.networks || []) {
    if (!n.id) errors.push("network entry missing id");
    if (!n.url) errors.push(`network ${n.id || "?"} missing url`);
    if (!n.frontAgent) errors.push(`network ${n.id || "?"} missing frontAgent`);
  }
  if (m.capabilities && !Array.isArray(m.capabilities)) errors.push("capabilities must be an array");
  return { ok: errors.length === 0, errors };
}

export function validateNetwork(net) {
  const errors = [];
  if (!net || typeof net !== "object") return { ok: false, errors: ["network is not an object"] };
  if (!Array.isArray(net.tools) || net.tools.length === 0) errors.push("tools must be a non-empty array");
  const names = new Set();
  for (const t of net.tools || []) {
    if (!t.name) { errors.push("tool missing name"); continue; }
    if (names.has(t.name)) errors.push(`duplicate tool ${t.name}`);
    names.add(t.name);
    if (!t.instructions) errors.push(`tool ${t.name} missing instructions`);
    for (const ref of t.tools || []) if (!names.has(ref) && !(net.tools || []).some((x) => x.name === ref))
      errors.push(`tool ${t.name} references unknown tool ${ref}`);
  }
  if (!net.frontAgent || !names.has(net.frontAgent)) errors.push("frontAgent must name a tool in the network");
  return { ok: errors.length === 0, errors };
}

export class BoundedExecutor {
  constructor({ maxDepth = 3, maxCalls = 12, maxMs = 5000, now = () => Date.now() } = {}) {
    this.maxDepth = maxDepth; this.maxCalls = maxCalls; this.maxMs = maxMs; this.now = now;
    this.calls = 0; this.startedAt = null; this.trace = [];
  }
  run(toolName, args = {}, depth = 0) {
    if (this.startedAt === null) this.startedAt = this.now();
    if (depth > this.maxDepth) throw new Error(`bound exceeded: depth ${depth} > ${this.maxDepth}`);
    if (++this.calls > this.maxCalls) throw new Error(`bound exceeded: calls > ${this.maxCalls}`);
    if (this.now() - this.startedAt > this.maxMs) throw new Error(`bound exceeded: time > ${this.maxMs}ms`);
    const fn = TOOL_REGISTRY[toolName];
    if (!fn) throw new Error(`unknown tool: ${toolName}`);
    const t0 = this.now();
    const result = fn(args);
    this.trace.push({ tool: toolName, depth, ms: this.now() - t0 });
    return result;
  }
}

// Front-agent routing: one entry point, delegates to specialist tools.
export function runFrontAgent(network, request, executor = new BoundedExecutor()) {
  const v = validateNetwork(network);
  if (!v.ok) throw new Error(`invalid network: ${v.errors.join("; ")}`);
  const intent = request.intent || "scout_report";
  const tool = network.tools.find((t) => t.name === intent);
  if (!tool) throw new Error(`intent ${intent} not offered by this network`);
  const result = executor.run(intent, request.args || {}, 1);
  return { frontAgent: network.frontAgent, intent, result, trace: executor.trace, bounds: { calls: executor.calls, maxCalls: executor.maxCalls } };
}

// Peer loading: requires explicit user consent; private context (sly_data)
// is stripped by default and only shared if the user opts in per-field.
export function loadPeer({ peerManifest, consent, slyData = {}, shareFields = [] }) {
  if (!consent) return { loaded: false, reason: "consent-required", sharedContext: {} };
  const v = validateManifest(peerManifest);
  if (!v.ok) return { loaded: false, reason: `invalid peer manifest: ${v.errors.join("; ")}`, sharedContext: {} };
  const sharedContext = {};
  for (const f of shareFields) if (f in slyData) sharedContext[f] = slyData[f];
  return {
    loaded: true, peer: peerManifest.name, networks: peerManifest.networks.map((n) => n.id),
    sharedContext, withheldFields: Object.keys(slyData).filter((f) => !(f in sharedContext)),
  };
}
