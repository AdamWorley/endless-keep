// CI sanity check of a build: the page's inline script must parse, and the build must carry every file the
// service worker caches. Usage: node pwa/check.mjs dist
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2] || "dist", html = readFileSync(join(dir, "index.html"), "utf8");
if (/^\/\/#include /m.test(html)) throw new Error("a game/ piece wasn't put back into the page");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length < 2) throw new Error(`expected the service-worker and game scripts, found ${scripts.length}`);
scripts.forEach((code, i) => { try { new Function(code); } catch (e) { throw new Error(`inline script ${i + 1} doesn't parse: ${e.message}`); } });
const sw = readFileSync(join(dir, "sw.js"), "utf8");
if (sw.includes("endless-keep-v1")) throw new Error("sw.js cache name wasn't bumped");
const shell = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\])/)[1]).filter(f => f !== "./");
for (const f of shell) if (!existsSync(join(dir, f))) throw new Error(`missing ${f}`);
const ver = html.match(/GAME_VERSION = "([^"]+)", RULES_VERSION = (\d+)/);
console.log(`OK: ${scripts.length} scripts parse, ${shell.length} cached files present, game ${ver?.[1]} rules ${ver?.[2]}`);

// A saved game must load back exactly: a bot plays 45 levels, saves, a fresh game restores it, and its save must match.
// (makeSave and restore are written field by field, so a field added to one and not the other would be lost quietly.)
const { loadGame } = await import("../bot/sim.mjs"), { decode, newMemory, buildPhase } = await import("../bot/policy.mjs");
const strat = JSON.parse(readFileSync(new URL("../bot/strategies/all-rounder.json", import.meta.url), "utf8"));
const G = loadGame({ seed: 3 }); G.begin(null);
const P = decode(strat.genome, { ban: strat.ban || [] }), M = newMemory(G, P);
while (G.S.level < 45 && G.S.phase !== "over") { buildPhase(G, P, M); G.startWave(); for (let n = 0; G.S.phase === "wave" && n < 12000; n++) G.update(1 / 30); }
const save = g => { const s = JSON.parse(JSON.stringify(g.makeSave())); delete s.savedAt; return s; };
const G2 = loadGame({ seed: 3 }); G2.begin(save(G));
if (JSON.stringify(save(G2)) !== JSON.stringify(save(G))) throw new Error("a saved game doesn't load back the same: compare makeSave() and restore() in endless-keep.html");
console.log(`OK: a game saved at level ${G.S.level} with ${G.S.towers.length} towers loads back the same`);

// Nothing may pile up in a long run: with the twists that breed the most monsters and effects on, a castle that can't
// fall holds deep levels. Every list must stay inside LIMITS, and be empty again once a level is over.
const T = loadGame({ seed: 5 }); T.begin(null); for (const id of ["rise", "boom", "party"]) T.setTwist(id, true);
const PT = decode(strat.genome, { ban: strat.ban || [] }), MT = newMemory(T, PT), peak = {};
const watch = () => { for (const [k, max] of Object.entries(T.LIMITS)) { peak[k] = Math.max(peak[k] || 0, T.S[k].length); if (T.S[k].length > max) throw new Error(`${k} went over its limit of ${max} at level ${T.S.level}`); } };
for (const level of [50, 100, 150, 300, 600]) {
  T.S.level = level; T.S.hp = T.S.maxHp = 1e9; T.S.gold = 1e6; buildPhase(T, PT, MT); T.startWave(); watch();
  for (let n = 0; T.S.phase === "wave" && n < 12000; n++) { T.update(1 / 30); watch(); }
  if (T.S.phase !== "build") throw new Error(`level ${level} never finished`);
  for (let n = 0; n < 90; n++) T.update(1 / 30);   // three seconds for shots to land and effects to fade
  for (const k of Object.keys(T.LIMITS)) if (T.S[k].length) throw new Error(`${T.S[k].length} ${k} left behind after level ${level}`);
}
console.log(`OK: levels 50 to 600 stay inside the limits (peaks: ${Object.entries(peak).map(([k, n]) => `${k} ${n}/${T.LIMITS[k]}`).join(", ")})`);
