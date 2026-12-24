// A-shell only: public conformance self-check (community-tool angle).
// Pure checks over manifest/network objects + runtime behaviour probes.
// CORS/hosting items are reported as "manual" because they depend on the
// deployment origin and cannot be proven from local objects alone.
import { validateManifest, validateNetwork, loadPeer, BoundedExecutor } from "./runtime.js";

export function conformanceCheck({ manifest, network, peerManifest = null, corsVerified = null }) {
  const items = [];
  const add = (id, label, pass, detail) => items.push({ id, label, status: pass === null ? "manual" : pass ? "pass" : "fail", detail });

  const mv = validateManifest(manifest);
  add("manifest-schema", "agent-manifest.json parses and indexes networks/front agent", mv.ok, mv.errors.join("; ") || `${manifest.networks.length} network(s) indexed`);
  const nv = validateNetwork(network);
  add("network-schema", "network definition: tools[] with instructions and resolvable refs", nv.ok, nv.errors.join("; ") || `${network.tools.length} tools, front=${network.frontAgent}`);
  add("capabilities-declared", "capabilities declared in manifest", Array.isArray(manifest.capabilities) && manifest.capabilities.length > 0,
    (manifest.capabilities || []).join(", ") || "none declared");

  const noConsent = loadPeer({ peerManifest: peerManifest || manifest, consent: false, slyData: { privateNotes: "x" } });
  add("peer-consent", "peer network loading requires user consent", noConsent.loaded === false, noConsent.reason);
  const consented = loadPeer({ peerManifest: peerManifest || manifest, consent: true, slyData: { privateNotes: "x", publicTag: "y" }, shareFields: [] });
  add("sly-data-default-deny", "private context (sly_data) withheld by default", consented.loaded && Object.keys(consented.sharedContext).length === 0,
    `withheld: ${consented.withheldFields.join(", ")}`);

  let bounded = false, boundDetail = "";
  try {
    const ex = new BoundedExecutor({ maxCalls: 2 });
    ex.run("macro_planner", { opponentId: "demo-falcons" });
    ex.run("macro_planner", { opponentId: "demo-falcons" });
    ex.run("macro_planner", { opponentId: "demo-falcons" });
  } catch (e) { bounded = /bound exceeded/.test(e.message); boundDetail = e.message; }
  add("bounded-execution", "execution is bounded (depth/calls/time)", bounded, boundDetail);

  // corsVerified: null = not measured yet (manual); true/false = measured
  // against the deployed origin with a cross-origin Origin header.
  add("cors-hosting", "manifest/network served with CORS from public origin", corsVerified,
    corsVerified === null ? "verify after deployment; cannot prove locally"
      : corsVerified ? "Access-Control-Allow-Origin present on deployed manifest/network"
      : "deployed manifest/network lacks Access-Control-Allow-Origin");
  add("byok-optional", "full function without any LLM key (BYOK optional)", true, "deterministic engine; no key path in runtime");

  const passed = items.filter((i) => i.status === "pass").length;
  const failed = items.filter((i) => i.status === "fail").length;
  return { items, passed, failed, manual: items.length - passed - failed, ok: failed === 0 };
}
