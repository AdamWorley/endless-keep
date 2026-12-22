// Part of the game script in endless-keep.html. The build puts it back at its //#include line, inside the game's closure.
const repairCost = () => twOn("glass") ? Infinity : Math.round((20 + 4 * S.level) * deal("fort"));   // (nothing mends a Glass castle)
const wallCost = () => twOn("glass") ? Infinity : Math.round(80 * Math.pow(1.6, S.walls) * deal("fort"));
// the treasury pays a lump sum each time you clear a level (it used to trickle gold per second during a level,
// which paid less as waves got shorter and more when frost dragged them out)
const treasCost = () => Math.round(100 * Math.pow(1.6, S.treasury) * deal("econ"));
const treasPay = (n = S.treasury, L = S.level) => Math.round(n * 18 * goldScale(L) * fortune());
// rules v5: the treasury stops at level 8. Beyond that a level cost more than it could ever pay back
// (level 9 is ~6900 gold for under 100 more a level), so it was only a trap
const TREAS_MAX = 8, treasMax = () => rules5() ? TREAS_MAX : Infinity;
// rules v5: scavengers pick over the fallen, +5% gold from every monster defeated per level, up to 5 levels
const SCAV = { max: 5, pct: .05, cost: n => Math.round(150 * Math.pow(1.75, n)) };
// fortifications bought at the castle
const FORT = {
  // castle archers level n shoot like a level n + 3 Archer Tower (same heirloom bonuses, and in rules v5 the same Longbow
  // and Ballista tiers) with a long 300 range from the battlements, but cost the same as a level n + 2 one: they only see
  // monsters that got past every tower (plus every flier, which heads straight for the castle), so they need the extra
  // punch. Jasmine can't hex them. In rules v5 more archers join the wall as it's upgraded (keepVolley), and each one
  // shoots a different monster: the castle can't be built in several places like a tower can, so it grows sideways instead
  archers: { name: "Castle archers", max: 99, cost: n => Math.round(n ? 37.5 * Math.pow(1.55, n + 1) : 145),
             desc: n => {
               if (!n) return `Archers on the battlements shoot anything near the castle, flying or not. They fire like a level 4 Archer Tower with long range, need no build spot, and can't be hexed.${rules5() ? " More archers join them as you upgrade, each shooting a different monster. Last stand: they hit bosses harder the nearer they get to the gate, up to 2.5x." : ""}`;
               const st = keepStats(n), nx = keepStats(n + 1), v = keepVolley(n), vn = keepVolley(n + 1), tier = archerTier({ type: "archer", lvl: n + 3 }), tn = archerTier({ type: "archer", lvl: n + 4 });
               const next = [vn > v ? `a ${["", "", "second", "third", "fourth"][vn]} archer` : "", tn !== tier ? (tn.shot === "bolt" ? "Dragon Ballista bolts" : "longbows") : "", `${Math.round(nx.dmg)} damage`].filter(Boolean).join(", ");
               const arms = tier ? (tier.shot === "bolt" ? "Dragon Ballista bolts" : v === 1 ? "a longbow" : "longbows") : v === 1 ? "a plain bow" : "plain bows";
               return `Level ${n}: ${v === 1 ? "one archer" : `${v} archers, each at a different monster,`} with ${arms}, like a level ${n + 3} Archer Tower with long range. ${Math.round(st.dmg)} damage, ${st.rate.toFixed(1)} shots/sec each. Next: ${next}.`;
             } },
  // castle mages (rules v5) are the same deal for Mage Towers: level n casts like a level n + 3 Mage Tower from the keep,
  // for the price of a level n + 2 one. Slow, heavy bolts that ignore armour, for the knights and bosses that get through.
  // From castle level 5 their bolts chain like a level 12 Mage Tower's (MAGE_CHAIN.keepFrom), for the packs that get through
  mages:   { name: "Castle mages",   max: 99, cost: n => Math.round(n ? 75 * Math.pow(1.55, n + 1) : 290),
             desc: n => {
               if (!n) return `A mage in the keep's tower casts at anything near the castle, flying or not. Bolts pierce armour. It casts like a level 4 Mage Tower with long range${rules5() ? ", twice as fast" : ""}. Needs no build spot and can't be hexed. From level ${MAGE_CHAIN.keepFrom} the bolts chain to two more monsters. Last stand: bolts hit bosses harder the nearer they get to the gate, up to 2.5x.`;
               const st = keepStats(n, "mage"), chain = n >= MAGE_CHAIN.keepFrom, soon = n + 1 === MAGE_CHAIN.keepFrom;
               return `Level ${n}: cast like a level ${n + 3} Mage Tower with long range${rules5() ? ", twice as fast" : ""}${chain ? ", and bolts chain on to two more monsters" : ""}. ${Math.round(st.dmg)} damage, ${st.rate.toFixed(2)} shots/sec. Next: ${Math.round(keepStats(n + 1, "mage").dmg)} damage${soon ? ", and chain lightning" : ""}.`;
             } },
  moat:    { name: "Moat",           max: 3,  cost: n => Math.round(150 * Math.pow(2, n)),
             desc: n => `Ground monsters wade through the water by the gate, slowed by ${n * 12}%${n < 3 ? ` (next: ${(n + 1) * 12}%)` : ""}.` },
  // rules v5: each mason patches 1 heart a level, not 2 (five could take the walls from half to full every level);
  // the castle starts with 30 hearts instead of 20 to make up for it
  masons:  { name: "Masons",         max: 5,  cost: n => Math.round(120 * Math.pow(1.8, n)),
             desc: n => `Patch up ${n * masonMend()} heart${n * masonMend() === 1 ? "" : "s"} for free after every level you clear${n < 5 ? ` (next: ${(n + 1) * masonMend()})` : ""}.` },
  // Harbour cliffs only: fliers come in off the sea there, so nets slow them as they near the castle, as the moat does
  // the ground monsters at the gate
  nets:    { name: "Sea nets",       max: 3,  cost: n => Math.round(150 * Math.pow(2, n)),
             desc: n => `Nets strung from the cliff tangle fliers coming in off the sea, slowed by ${n * 12}% near the castle${n < 3 ? ` (next: ${(n + 1) * 12}%)` : ""}.` },
};
const NETS_REACH = 220;   // how near the castle's gate fliers have to be to tangle in the sea nets
// rules v5: the castle mage casts twice as fast as a Mage Tower. There's only ever one, and it only sees what reaches the
// gate, so per gold it fell far behind the castle archers once they shoot in volleys
const KEEP_MAGE_RATE = 2;
const keepStats = (n, type = "archer") => {
  const st = tStats({ type, lvl: n + 3, keep: true });
  return { ...st, rate: st.rate * (type === "mage" && rules5() ? KEEP_MAGE_RATE : 1), range: 300 * (evOn("fog") || vsOn("fog") ? .8 : 1) * (sRule("sight") || 1) };  // the castle is lit at night
};
// how many castle archers stand on the wall, each shooting its own monster: 1, then another at castle levels 4, 7 and 10.
// Games started under older rules have one volley of one arrow whatever the level (the drawing still shows up to four)
const keepVolley = n => rules5() ? Math.min(4, 1 + Math.floor((n - 1) / 3)) : 1;
// the monsters the castle archers shoot: the ones furthest along the road, a different one for each archer
function keepTargets(k, st, count) {
  const first = target(k, st);   // the monster furthest along (or the Dark Gate the Keeper marked), as any tower picks
  if (!first || count <= 1) return first ? [first] : [];
  const p = e => e.d / e.path.len + (e.boss ? .0001 : 0), rest = [];
  for (const e of S.enemies) {
    if (e === first || e.dead || e.d <= 0) continue;
    if (Math.hypot(e.x - k.x, (e.fly ? e.y - 22 : e.y) - k.y) <= st.range) rest.push(e);
  }
  return [first, ...rest.sort((a, b) => p(b) - p(a)).slice(0, count - 1)];
}
// rules v5: the last stand. Castle archers and mages hit bosses (and a boss's own slimes and slimelets) harder the nearer
// they are to the gate: no extra 300 along the road from it, rising to 2.5x at the gate itself. Like the last bullets
// in a magazine, the walls fight hardest when the keep is about to fall, so a boss you've worn down dies at the door
const LAST_STAND = { reach: 300, max: 1.5 };
function lastStand(e) {
  if (!rules5() || !(e.boss || e.kin) || !e.path) return 1;
  const near = Math.min(1, Math.max(0, 1 - (e.path.len - e.d) / LAST_STAND.reach));
  if (near > 0 && e.boss && !e.stand) { e.stand = true; S.texts.push({ x: CASTLE.x + 40, y: CASTLE.y + 10, txt: "Last stand!", life: 1.6, col: "#ffd25e" }); }
  return 1 + LAST_STAND.max * near;
}
const KEEP = { type: "archer", x: CASTLE.x + 62, y: CASTLE.y + 50, cd: 0, ang: 0, flash: 0, keep: true };
const KEEP_MAGE = { type: "mage", x: CASTLE.x + 70, y: CASTLE.y + 96, cd: 0, ang: 0, flash: 0, keep: true };   // bolts leave the staff's orb, 66 above
const masonMend = () => rules5() ? 1 : 2;
const FORT_KEYS = () => (rules5() ? ["archers", "mages", "moat", "masons"] : ["archers", "moat", "masons"]).concat(rules5() && MAP.sea ? ["nets"] : []);
