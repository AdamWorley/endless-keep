// Part of the game script in endless-keep.html. The build puts it back at its //#include line, inside the game's closure.
/* ---------- cheats and challenges: switches that bend the rules of one game ----------
   Challenges make a game harder, cheats make it silly. All of them start off in every new game and are flipped on the
   start screen or between levels. They have to be unlocked: playing unlocks the challenges, and holding out to a
   challenge's level with it on from level 1 wins its achievement, its badge and one cheat.
   Any of them (except looks) takes that game off the Hall of Heroes for good, even if it's switched off again (S.off).
   A cheat also means no heirlooms, achievements or unlocks from that game (S.cheated). */
const TW_DEAL = .8, TW_OFFER = .5, CARD_FEE = 5, CARD_LEVELS = 100, GLASS = 5;   // 100 levels: twice round the seasons, so two years
const TWISTS = {
  lean:    { kind: "challenge", name: "Lean times",    desc: "Monsters drop 25% less gold.",                                    goal: 25, badge: "ch-lean",  wins: "fortune", how: "Clear level 10.", open: b => b.has("lv10") },
  thick:   { kind: "challenge", name: "Thick skulls",  desc: "Monsters have double health.",                                    goal: 25, badge: "ch-thick", wins: "hand",    how: "Defeat the Troll King.", open: b => b.has("trollking") },
  quick:   { kind: "challenge", name: "Quickstep",     desc: "Monsters move 50% faster.",                                       goal: 25, badge: "ch-quick", wins: "frenzy",  how: "Clear a Tailwind or Stampede level.", open: () => !!meta.deeds.swift },
  rise:    { kind: "challenge", name: "Not dead yet",  desc: "Half the monsters you defeat get back up once, at half health. They pay nothing the second time.", goal: 40, badge: "ch-rise", wins: "boom", how: "Defeat the Bone Wyrm.", open: b => b.has("wyrm") },
  glass:   { kind: "challenge", name: "Glass castle",  desc: `The castle has ${GLASS} hearts, and nothing can mend it or raise its walls.`, goal: 15, badge: "ch-glass", wins: "solid", how: "Clear a level with only 1 heart left.", open: b => b.has("laststand") },
  fortune: { kind: "cheat", name: "Royal fortune",      desc: "Monsters, firewood, level bonuses and the treasury all pay five times the gold." },
  hand:    { kind: "cheat", name: "Hand of the Keeper", desc: "During a level, tap a monster to strike it down with lightning. Bosses take a few more taps." },
  frenzy:  { kind: "cheat", name: "Frenzy",             desc: "Every tower fires three times as fast." },
  boom:    { kind: "cheat", name: "Chain reaction",     desc: "Fallen monsters go off like fireworks and hurt the ones beside them." },
  solid:   { kind: "cheat", name: "Unbreakable",        desc: "Nothing can hurt the castle." },
  ally:    { kind: "cheat", name: "Dragon ally",        desc: "The Elder Dragon is on your side. Every 15 seconds she flies the length of the road, breathing fire on everything below." },
  card:    { kind: "cheat", name: "Blue Lantern Card",  desc: `20% off towers, upgrades, repairs, saplings and castle works, and a half-price member offer each season. Costs ${CARD_FEE} gold and lasts two years (${CARD_LEVELS} levels).` },
  party:   { kind: "look",  name: "Goblin birthday party", desc: "Confetti and a cheer whenever a goblin falls. Only for looks.", how: "Defeat 500 goblins.", open: () => (meta.slain.goblin || 0) >= 500 },
};
const CHALLENGES = Object.keys(TWISTS).filter(id => TWISTS[id].kind === "challenge");
const ALL_FIVE = { name: "The full gauntlet", goal: 10, badge: "ch-all", wins: "ally" };   // every challenge at once
// each cheat won by a challenge says which one
for (const id of CHALLENGES) { const c = TWISTS[id], w = TWISTS[c.wins]; w.how = `Reach level ${c.goal} with ${c.name} on from level 1.`; w.open = b => b.has(c.badge); }
TWISTS.ally.how = `Reach level ${ALL_FIVE.goal} with all five challenges on from level 1.`; TWISTS.ally.open = b => b.has(ALL_FIVE.badge);
// the Blue Lantern Card is for people who look after others: earn a stamp for each kind of service, or, if that's your
// job in real life, just say so. Nobody checks, and it's only remembered on this device (never sent or exported)
const STAMPS = [
  { name: "Healer",      desc: "Mend 100 castle hearts across all your games.", got: () => (meta.deeds.mended || 0) >= 100, sofar: () => `${Math.min(100, meta.deeds.mended || 0)} of 100` },
  { name: "Firefighter", desc: "Defeat the Elder Dragon.", got: b => b.has("bigdragon") },
  { name: "Constable",   desc: "Refuse the goblin toll, then clear that level without losing a heart.", got: () => !!meta.deeds.constable },
  { name: "Night shift", desc: "Hold the keep through a whole night, to the end of level 50.", got: b => b.has("lv50") },
];
const cardPass = () => ls.get("ek_bluelight") === true;
TWISTS.card.how = "Earn all four service stamps."; TWISTS.card.open = b => cardPass() || STAMPS.every(s => s.got(b));

const twOn = id => !!(S && S.tw && S.tw.includes(id));
const twOpen = (id, b = myBadges()) => TWISTS[id].open(b);
const twReal = id => TWISTS[id].kind !== "look";
let twNext = [];   // switched on from the start screen, for the next new game

// the member offers: half price on one thing each season, 20% off everything else
const OFFERS = [["archer", "Archer Towers"], ["catapult", "Catapults"], ["econ", "the treasury and scavengers"], ["frost", "Frost Spires"], ["dragon", "Dragon Roosts"]];
const deal = kind => !twOn("card") ? 1 : OFFERS[seasonIdx(S.level)][0] === kind ? TW_OFFER : TW_DEAL;
const fortune = () => twOn("fortune") ? 5 : 1;

// flip one switch in the game being played (only ever between levels)
function setTwist(id, on) {
  if (twOn(id) === on) return;
  if (on) {
    S.tw = [...S.tw, id];
    if (twReal(id)) S.off = true;
    if (TWISTS[id].kind === "cheat") S.cheated = true;
    if (id === "glass") { S.glass = S.maxHp; S.maxHp = GLASS; S.hp = Math.min(S.hp, GLASS); }
    if (id === "card" && S.level > (S.card || 0)) payCard();
  } else {
    S.tw = S.tw.filter(x => x !== id);
    if (id === "glass") { S.maxHp = Math.max(S.glass || GLASS, S.hp); S.glass = 0; }
  }
}
function payCard() { S.gold = Math.max(0, S.gold - CARD_FEE); S.card = S.level + CARD_LEVELS - 1; }
// what a save holds, read back carefully
function restoreTwists(sv) {
  S.tw = Array.isArray(sv.tw) ? [...new Set(sv.tw)].filter(id => typeof id === "string" && Object.hasOwn(TWISTS, id)) : [];
  S.trial = Array.isArray(sv.trial) ? sv.trial.filter(id => CHALLENGES.includes(id)) : [];
  S.cheated = !!sv.cheated || S.tw.some(id => TWISTS[id].kind === "cheat");
  S.off = !!sv.off || S.cheated || S.tw.some(twReal);
  S.glass = Math.max(0, Math.floor(+sv.glass || 0)); S.card = Math.max(0, Math.floor(+sv.card || 0));
}
// as a level starts: a challenge only counts towards its badge while it has been on for every level so far
function twistsStart() {
  S.trial = (S.level === 1 ? CHALLENGES : S.trial || []).filter(twOn);
  if (S.cheated) S.trial = [];
  S.allyT = 6; S.sweep = null; S.booms = [];
}
// as a level is cleared (before S.level moves on): deeds that unlock things, and the challenges' achievements
function twistsClear(L, unhurt) {
  S.sweep = null;
  if (S.cheated) return;
  const ev = curEv();
  if (ev && (ev.id === "swift" || ev.id === "stampede")) meta.deeds.swift = 1;
  if (ev && ev.id === "toll" && ev.choice !== "pay" && unhurt) meta.deeds.constable = 1;
  for (const id of S.trial || []) if (L >= TWISTS[id].goal) unlock(TWISTS[id].badge);
  if (L >= ALL_FIVE.goal && CHALLENGES.every(id => (S.trial || []).includes(id))) unlock(ALL_FIVE.badge);
}
function countMended(n) { if (n > 0 && !S.vs && !S.cheated) { meta.deeds.mended = Math.min(1e6, (meta.deeds.mended || 0) + n); beastDirty = true; } }
// say what has just been unlocked, once each
function twistNews() {
  const b = myBadges(), told = new Set(meta.deeds.told || []), fresh = [], add = (key, text) => { if (!told.has(key)) { told.add(key); fresh.push(text); } };
  STAMPS.forEach((s, i) => { if (s.got(b)) add("stamp" + i, `the ${s.name} stamp`); });
  for (const id in TWISTS) if (twOpen(id, b)) add(id, TWISTS[id].name);
  if (!fresh.length) return;
  meta.deeds.told = [...told]; beastDirty = true;
  toast(`Unlocked in Cheats and challenges: ${fresh.join(", ")}.`);
}

/* ----- what they do during a level ----- */
function twistFoe(e) {
  if (twOn("thick")) e.hp = e.max = e.max * 2;
  if (twOn("quick")) e.spd *= 1.5;
}
function twistKill(e) {
  if (twOn("boom")) {
    const R = e.boss ? 120 : 65, y = e.fly ? e.y - 22 : e.y;
    S.fx.push({ ring: true, x: e.x, y, r: R, life: .3, max: .3, col: "rgba(255,170,70," });
    for (const o of S.enemies) if (o !== e && !o.dead && o.d > 0 && Math.hypot(o.x - e.x, (o.fly ? o.y - 22 : o.y) - y) < R + o.r) S.booms.push([o, e.max * .5]);
    sfx("boom");
  }
  // slimes already burst into slimelets, and the slimelets are the ones that get back up
  if (twOn("rise") && !e.boss && !e.risen && !e.split && Math.random() < .5) {
    const c = makeFoe({ ...foeDef(e.k), k: e.k }, e.path, S.level);
    Object.assign(c, { risen: true, gold: 0, d: e.d, max: e.max, hp: e.max / 2, spd: e.spd, sz: e.sz, col: e.col, face: e.face, kin: e.kin });
    [c.x, c.y] = posAt(c.path, c.d);
    (S.born = S.born || []).push(c);
    S.texts.push({ x: e.x, y: e.y - 26, txt: "Not dead yet!", life: 1, col: "#d9e6ea" });
  }
  if (twOn("party") && (e.k === "goblin" || e.k === "wolfrider")) {
    const cols = ["#ff5f7a", "#ffd25e", "#62c7ff", "#8be06a", "#c58bff"];
    for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, sp = 40 + Math.random() * 90; S.fx.push({ x: e.x, y: e.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1, max: 1, col: cols[i % 5], r: 2.6, g: 150 }); }
    S.texts.push({ x: e.x, y: e.y - 28, txt: "Hooray!", life: .9, col: "#ffd25e" });
    sfx("party");
  }
}
// Hand of the Keeper: true if the tap was meant for a monster
function strike(x, y, pad) {
  if (!twOn("hand") || S.phase !== "wave" || paused) return false;
  let best = null, bd = 1e9;
  for (const e of S.enemies) {
    if (e.dead || e.d <= 0) continue;
    const d = Math.hypot(e.x - x, (e.fly ? e.y - 22 : e.y) - 6 - y) - e.r;
    if (d < 14 + pad && d < bd) { bd = d; best = e; }
  }
  if (!best) return false;
  const ey = best.fly ? best.y - 22 : best.y;
  S.fx.push({ bolt: true, x: best.x, y: ey, vx: 0, vy: 0, life: .3, max: .3, seed: Math.random() * 99 });
  sfx("boom"); hurt(best, best.max * (best.boss ? .06 : 1), true, null);
  return true;
}
const SWEEP = { every: 15, speed: 420, reach: 95, dmg: .6, boss: .15 };
function twistTick(dt) {
  if (S.booms && S.booms.length) { const b = S.booms; S.booms = []; for (const [o, d] of b) hurt(o, d, true, null); }   // each ring of fireworks sets off the next a tick later
  if (!twOn("ally") || S.phase !== "wave") return;
  if (!S.sweep) {
    S.allyT -= dt;
    if (S.allyT <= 0 && S.enemies.some(e => !e.dead && e.d > 0)) { S.sweepN = (S.sweepN || 0) + 1; const p = ROADS[S.sweepN % ROADS.length]; S.sweep = { p, d: p.len, face: -1, hit: new Set() }; sfx("fire"); }
    return;
  }
  const w = S.sweep; w.d -= SWEEP.speed * dt;
  const px = w.x; [w.x, w.y] = posAt(w.p, Math.max(0, w.d));
  if (px != null && Math.abs(w.x - px) > .01) w.face = w.x > px ? 1 : -1;
  for (let i = 0; i < 2; i++) S.fx.push({ x: w.x + (Math.random() - .5) * 70, y: w.y + (Math.random() - .5) * 40, vx: (Math.random() - .5) * 40, vy: 20 + Math.random() * 30, life: .5, max: .5, col: Math.random() < .5 ? "#ff9d3a" : "#ffe27a", r: 3.5 });
  for (const e of S.enemies) if (!e.dead && e.d > 0 && !w.hit.has(e) && Math.hypot(e.x - w.x, e.y - w.y) < SWEEP.reach) { w.hit.add(e); hurt(e, e.max * (e.boss ? SWEEP.boss : SWEEP.dmg), true, null); }
  if (w.d <= 0) { S.sweep = null; S.allyT = SWEEP.every; }
}
function drawSweep() {
  const w = S.sweep; if (!w || w.x == null) return;
  ctx.save(); ctx.translate(w.x, w.y - 45); ctx.scale(w.face * 1.5, 1.5);
  enemyBody(ctx, { k: "bigdragon", r: 26, col: "#d4a017", t: time * 1.5, e: 1 }); ctx.restore();
}

/* ----- the painted emblems ----- */
const twCache = {};
function drawSkull(g, x, y, s, col = "#f4efe2") {   // a friendly skull: big eyes and a gappy grin
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#33261a"; ell(g, 0, -2, 15.5, 14); g.beginPath(); g.roundRect(-9.5, 6, 19, 11, 4); g.fill();
  g.fillStyle = col; ell(g, 0, -2, 14, 12.5); g.beginPath(); g.roundRect(-8, 6, 16, 9.5, 3); g.fill();
  g.fillStyle = "#33261a"; ell(g, -5.5, -1, 4, 4.6); ell(g, 5.5, -1, 4, 4.6); tri(g, 0, 3, -1.8, 6.5, 1.8, 6.5); g.fillRect(-3.4, 10, 1.6, 5.5); g.fillRect(1.8, 10, 1.6, 5.5);
  g.fillStyle = "#fff"; ell(g, -4.4, -2.6, 1.3, 1.3); ell(g, 6.6, -2.6, 1.3, 1.3); g.restore();
}
function twistIcon(id) {
  if (twCache[id]) return twCache[id];
  const c = document.createElement("canvas"); c.width = c.height = 104; const g = c.getContext("2d"); g.scale(2, 2); g.lineCap = g.lineJoin = "round";
  const back = { lean: "#8a6a3a", thick: "#5d6670", quick: "#2f7f9a", rise: "#4f7a4a", glass: "#7fb4c4", all: "#8e2a20", fortune: "#7a5a1a", hand: "#3a4670", frenzy: "#7a3a2a", boom: "#a8481f", solid: "#4a5a52", ally: "#7a2a1c", card: "#dfe8f6", party: "#c4527a" }[id];
  g.fillStyle = "#33261a"; ell(g, 26, 26, 25, 25); g.fillStyle = back; ell(g, 26, 26, 23.5, 23.5);
  const line = (w, col, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const zap = (x, y, s) => { g.fillStyle = "#ffe27a"; g.beginPath(); [[2, -14], [-7, 2], [-1, 2], [-4, 14], [7, -3], [1, -3]].forEach(([a, b], i) => i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)); g.closePath(); g.fill(); };
  if (CHALLENGES.includes(id) || id === "all") {
    if (id === "quick") for (const y of [18, 25, 32]) line(2.4, "#d8f2ff", 4, y, 13, y);
    drawSkull(g, id === "quick" ? 30 : 26, id === "thick" || id === "all" ? 28 : 26, .95, id === "glass" ? "#e4f7ff" : id === "rise" ? "#e2f0c8" : undefined);
    if (id === "lean") { coin(g, 39, 38, 6); line(2.4, "#b3261e", 33, 44, 45, 32); }
    if (id === "thick") { g.fillStyle = "#9aa5b0"; g.beginPath(); g.arc(26, 22, 15.5, Math.PI, 0); g.fill(); g.fillStyle = "#6d7884"; g.fillRect(9.5, 20, 33, 4); }
    if (id === "rise") { g.save(); g.translate(33, 14); g.rotate(.5); g.fillStyle = "#e8b98c"; g.beginPath(); g.roundRect(-8, -3, 16, 6, 3); g.fill(); g.fillStyle = "#c98f5f"; g.fillRect(-2.5, -3, 5, 6); g.restore(); }
    if (id === "glass") line(1.6, "#3d7f95", 22, 11, 26, 17, 22, 20, 29, 25);
    if (id === "all") { g.fillStyle = "#e9b949"; g.beginPath(); [[13, 18], [11, 6], [19, 11], [26, 3], [33, 11], [41, 6], [39, 18]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
  }
  else if (id === "fortune") for (const [x, y] of [[17, 37], [35, 37], [26, 31], [18, 25], [34, 25], [26, 17]]) coin(g, x, y, 8);
  else if (id === "hand") zap(26, 26, 1.3);
  else if (id === "frenzy") for (const y of [16, 26, 36]) arrow(g, 10, y + 3, 41, y - 3);
  else if (id === "boom") { g.fillStyle = "#ffd25e"; star(g, 26, 26, 21); g.save(); g.translate(26, 26); g.rotate(.8); g.fillStyle = "#ff8a3a"; star(g, 0, 0, 17); g.restore(); g.fillStyle = "#fff3c4"; ell(g, 26, 26, 5, 5); }
  else if (id === "solid") { g.fillStyle = "#c9ced4"; g.fillRect(13, 20, 26, 20); for (let i = 0; i < 4; i++) g.fillRect(13 + i * 7, 13, 5, 8); heart(g, 26, 30, 1, "#c0392b"); }
  else if (id === "ally") g.drawImage(enemyIcon("bigdragon", BOSSES.find(b => b.key === "bigdragon"), 104, false, true), 1, 1, 50, 50);
  else if (id === "card") { g.save(); g.translate(26, 26); g.rotate(-.12); g.fillStyle = "#16386e"; g.beginPath(); g.roundRect(-19, -12, 38, 25, 3.5); g.fill(); g.fillStyle = "#2f74c9"; g.beginPath(); g.roundRect(-18, -12, 36, 23, 3); g.fill();
    g.fillStyle = "#fff"; g.fillRect(-1, -5, 14, 2.4); g.fillRect(-1, 0, 11, 2.4); g.fillRect(-1, 5, 7, 2.4); g.fillStyle = "#16386e"; g.fillRect(-13, -7, 8, 2.4); g.fillRect(-13, 5, 8, 2.4); g.fillStyle = "#bfe6ff"; g.fillRect(-12, -4.6, 6, 9.6); g.fillStyle = "#fff"; ell(g, -9, .5, 1.8, 3); g.restore(); }
  else if (id === "party") { g.fillStyle = "#ffd25e"; tri(g, 26, 7, 14, 39, 38, 39); g.fillStyle = "#62c7ff"; for (const [x, y] of [[26, 20], [21, 31], [31, 32]]) ell(g, x, y, 2.6, 2.6); g.fillStyle = "#fff"; ell(g, 26, 8, 4, 4); ["#8be06a", "#62c7ff", "#fff3c4", "#8be06a"].forEach((k, i) => { g.fillStyle = k; ell(g, [9, 43, 8, 44][i], [20, 18, 32, 30][i], 2, 2); }); }
  return (twCache[id] = c.toDataURL());
}

/* ----- the screen ----- */
const twNames = ids => ids.map(id => TWISTS[id].name).join(", ");
// what having these on means for the game, in one or two plain sentences
const twCost = (off, cheated) => cheated ? "This game can't go on the Hall of Heroes, and it earns no heirlooms, achievements or unlocks." : off ? "This game can't go on the Hall of Heroes. It still earns heirlooms and achievements." : "";
function openTwists() {
  const run = inRunNow(); if (run && (S.vs || watchOnly())) return toast("Cheats and challenges stay out of two-player games.");
  const wasPaused = paused; if (run) paused = true;
  let asking = null, shownFocus = null;
  const mid = run && S.phase !== "build";
  const draw = card => {
    const b = myBadges(), on = id => run ? twOn(id) : twNext.includes(id);
    const act = run ? S.tw : twNext, off = run ? S.off : act.some(twReal), cheated = run ? S.cheated : act.some(id => TWISTS[id].kind === "cheat");
    card.append(el("h2", "", "Cheats and challenges"),
      el("p", "", run ? "Switch these on or off between levels." : "Pick what to switch on for your next new game. You can change your mind between levels."));
    const rule = el("div", "event " + (off ? "bad" : ""));
    rule.append(el("b", "", off ? "Off the leaderboard" : "They keep a game off the leaderboard"),
      el("span", "", off ? twCost(off, cheated) + (run ? " That stays true even if you switch everything off." : "") : "Any cheat or challenge takes that game off the Hall of Heroes for good. A cheat also means no heirlooms, achievements or unlocks. Goblin birthday party is only for looks, so it's always fine."));
    card.append(rule);
    if (mid) card.append(el("p", "fine", "A level is under way. You can change these once it's cleared."));
    const flip = (id, to) => { if (run) { setTwist(id, to); schedulePersist(); } else twNext = to ? [...twNext, id] : twNext.filter(x => x !== id); asking = null; shownFocus = id; sfx("up"); redraw(); };
    const row = id => {
      const T = TWISTS[id], open = twOpen(id, b), li = el("li", open ? "" : "locked"), im = new Image(), words = el("div", "mn");
      im.src = twistIcon(id); im.alt = "";
      words.append(el("b", "", T.name), el("small", "", T.desc));
      if (!open) words.append(el("small", "how", `To unlock: ${T.how}`));
      else if (T.goal) words.append(el("small", "how", b.has(T.badge) ? "Beaten. You have its badge." : `Reach level ${T.goal} with it on from level 1 to win a badge and ${TWISTS[T.wins].name}.`));
      if (id === "card" && open && on(id)) words.append(el("small", "how", run ? `This season's offer: half price on ${OFFERS[seasonIdx(S.level)][1]}. Runs out after level ${S.card}, then renews for ${CARD_FEE} gold.` : `First offer: half price on ${OFFERS[0][1]}.`));
      const btn = el("button", "tog", open ? on(id) ? "✓ On" : "Off" : "Locked");
      btn.dataset.tw = id; btn.disabled = !open || mid; if (open) btn.setAttribute("aria-pressed", on(id)); btn.setAttribute("aria-label", open ? T.name : `${T.name}, locked`);
      btn.addEventListener("click", () => {
        const to = !on(id);
        // the first one in a game that could still go on the board asks before it spoils that; so does the first cheat
        if (run && to && twReal(id) && (!S.off || (T.kind === "cheat" && !S.cheated))) { asking = id; redraw(); return; }
        flip(id, to);
      });
      li.append(im, words, btn);
      if (asking === id) {
        const q = el("div", "ask"), r = el("div", "row"), yes = el("button", "", "Turn it on"), no = el("button", "primary", "Leave it off");
        q.append(el("p", "", twCost(true, T.kind === "cheat" || S.cheated) + " You can't undo that by switching it off."));
        yes.addEventListener("click", () => flip(id, true)); no.addEventListener("click", () => { asking = null; shownFocus = id; redraw(); });
        r.append(no, yes); q.append(r); li.append(q);
      }
      return li;
    };
    const list = kind => { const ul = el("ul", "maplist twlist"); Object.keys(TWISTS).filter(id => TWISTS[id].kind === kind).forEach(id => ul.append(row(id))); return ul; };
    card.append(el("h3", "", "Challenges"), list("challenge"),
      el("p", "fine", b.has(ALL_FIVE.badge) ? "You beat all five at once. The Elder Dragon is impressed." : `${ALL_FIVE.name}: reach level ${ALL_FIVE.goal} with all five on from level 1 to win a badge and ${TWISTS[ALL_FIVE.wins].name}.`),
      el("h3", "", "Cheats"), list("cheat"));
    // the card's stamps, and the tick for people who do these jobs for real
    if (!twOpen("card", b) || cardPass()) {
      const box = el("div", "event"), ul = el("ul", "stamps"); box.append(el("b", "", "Blue Lantern Card stamps"), el("span", "", "For people who look after others. Earn all four:"));
      STAMPS.forEach(s => { const got = s.got(b), li = el("li", got ? "got" : ""); li.append(el("b", "", `${got ? "✓ " : ""}${s.name}`), el("span", "", s.desc + (!got && s.sofar ? ` (${s.sofar()})` : ""))); ul.append(li); });
      const lab = el("label", "pass"), tick = el("input"); tick.type = "checkbox"; tick.checked = cardPass();
      tick.addEventListener("change", () => { ls.set("ek_bluelight", tick.checked); if (!tick.checked) twNext = twNext.filter(x => x !== "card"); if (tick.checked) toast("Thank you for what you do. Your Blue Lantern Card is ready."); shownFocus = "pass"; redraw(); });
      lab.append(tick, el("span", "", "Or: I work or volunteer in health, care, teaching, the emergency services or the armed forces. We take your word for it, and it's only kept on this device."));
      box.append(ul, lab); card.append(box);
    }
    card.append(el("h3", "", "Just for looks"), list("look"));
    const r = el("div", "row"), x = el("button", "primary", run ? "Back to the keep" : "Done"); x.addEventListener("click", closeModal); r.append(x); card.append(r);
  };
  const redraw = () => {
    const card = $("modalCard"), y = card.scrollTop; card.textContent = ""; draw(card);
    const h = card.querySelector("h2"); h.id = "modalTitle"; card.scrollTop = y;
    const f = asking ? card.querySelector(".ask .primary") : shownFocus === "pass" ? card.querySelector(".pass input") : card.querySelector(`[data-tw="${shownFocus}"]`);
    if (f) f.focus({ preventScroll: true });
  };
  openModal(draw, () => { if (run) { paused = wasPaused; renderPanel(); renderUpNext(); updateHud(); updatePalette(); } });
}
// "Up next" says what's switched on for as long as this game is off the board
function twistBox() {
  if (!S || !S.off && !(S.tw || []).length) return null;
  const bx = el("div", "event " + (S.off ? "bad" : "good")), act = S.tw || [];
  bx.append(el("b", "", S.cheated ? "Cheat game" : S.off ? "Challenge game" : "Party time"), el("span", "", (act.length ? `On: ${twNames(act)}. ` : "Nothing is switched on now. ") + twCost(S.off, S.cheated)));
  const going = !S.cheated && (S.phase === "wave" || S.level > 1) ? (S.trial || []).filter(id => twOn(id) && !myBadges().has(TWISTS[id].badge)) : [];
  if (going.length) bx.append(el("span", "", going.map(id => `${TWISTS[id].name}: badge at level ${TWISTS[id].goal}`).join(" · ") + "."));
  return bx;
}
function renderTwistBtn() {
  const n = twNext.length, off = twNext.some(twReal), note = $("twistNote");
  $("btnTwists").textContent = `Cheats and challenges: ${n ? `${n} on` : "all off"}`;
  note.hidden = !n; note.textContent = n ? `Your next new game starts with ${twNames(twNext)} on. ${twCost(off, twNext.some(id => TWISTS[id].kind === "cheat"))}` : "";
}
