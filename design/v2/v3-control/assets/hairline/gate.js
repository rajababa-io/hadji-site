/**
 * Gate, ambient: a conveyor on legs carries job crates through a checker arch
 * to a lift gate. The belt steps one place at a time; while it rests, the arch
 * scans the crate under it and the front crate waits at the gate for an OK.
 * The bar lifts, the belt steps, the crate rides out and a new one comes on.
 * Derived from gate.js (@lucasmarkes/hairline, MIT). Motion lives only inside
 * register(stage, tick): it sleeps offscreen and holds still under reduced motion.
 * The stage gets a "hl-anchors" event with the four stations in viewBox units,
 * so the page can set its labels outside the figure.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, register, solid, reducedMotion, clamp,
} = HL;

const L = 222, BW = 30, BZ0 = 10, BZ1 = 16, XA = 88, XG = 176, BAR = 22;
const CH = [14, 18, 12, 16, 17, 13, 15, 16], CW = 22, N = CH.length;
const S0 = 14, STEP = 36, WAIT = 4, CHECK = 2;           // rest places 0..6 at 14, 50, 86, 122, 158, 194, 230
const T = 3.6, MOVE = 1.15;                               // seconds per cycle, of which the belt moves
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, -9, 0], [L, 39, 0], [L, -9, 0], [0, 39, 0], [XA, -8, 50], [XA, 38, 50], [20, 4, BZ1 + 18 + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const back = mk("g", {}, svg);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.1) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b);
    const el = solid(parent);
    put(el, prism(P, front, ring, inner, z0, z1));
    return el;
  };
  function put(el, s) { el.sil.setAttribute("d", s.sil); el.cr.setAttribute("d", s.crease); }

  for (const lx of [6, 108, 208]) box(back, lx, 3, lx + 6, 8, 0, BZ0, 1.5, 0.6);
  for (const lx of [6, 108, 208]) box(back, lx, 22, lx + 6, 27, 0, BZ0, 1.5, 0.6);
  box(back, XA - 3, -8, XA + 3, -3, 0, 50);
  box(back, XG - 3, -8, XG + 3, -3, 0, 38);
  box(back, 0, 0, L, BW, BZ0, BZ1, 5, 1.6);
  let ticks = "";
  for (let x = 12; x < L - 6; x += 12) ticks += seg(P(x, BW, BZ0 + 1.2), P(x, BW, BZ1 - 1.2));
  mk("path", { d: ticks, class: "nf lo" }, back);
  let curtainD = "";
  for (let y = 4; y <= BW - 4; y += 5.5) curtainD += seg(P(XA, y, 45), P(XA, y, BZ1));
  const curtain = mk("path", { d: curtainD, class: "nf dash" }, back);

  // the things above the belt, kept in paint order (ascending x) every frame
  const fixed = [
    { key: XA + 15, el: box(g, XA - 3, -8, XA + 3, 38, 45, 50) },
    { key: XA + 36, el: box(g, XA - 3, 33, XA + 3, 38, 0, 45) },
  ];
  const [br, bi] = rings(XG - 2, -6, XG + 2, 36, 2, 0.8);
  const bar = { key: XG + 15, el: solid(g), drawn: NaN };
  fixed.push(bar, { key: XG + 36, el: box(g, XG - 3, 33, XG + 3, 38, 0, 38) });

  const crates = CH.map((h, j) => {
    const node = mk("g", {}, g);
    const el = solid(node);
    const dots = [];
    for (let k = 0; k < 6; k++) dots.push(flatDot(node, C, 0.75, "dot off"));
    return { j, h, node, el, dots, drawn: "", lit: -1, op: -1, hi: null };
  });

  function drawCrate(c, cx) {
    const key = cx.toFixed(2);
    if (key === c.drawn) return;
    c.drawn = key;
    const [ring, inner] = rings(cx - CW / 2, 4, cx + CW / 2, 26, 3, 1.2);
    const top = BZ1 + c.h;
    put(c.el, prism(P, front, ring, inner, BZ1, top));
    c.dots.forEach((d, k) => place(d, P(cx + ((k % 3) - 1) * 4.2, 15 + (Math.floor(k / 3) - 0.5) * 5, top)));
  }
  function drawBar(lift) {
    const v = Math.round(lift * 100) / 100;
    if (v === bar.drawn) return;
    bar.drawn = v;
    put(bar.el, prism(P, front, br, bi, 18 + v, 25 + v));
  }

  let order = "", curtainOn = null, said = "";
  function pose(t) {
    const n = Math.floor(t / T), ph = t - n * T;
    const moving = ph < MOVE, e = moving ? ease(ph / MOVE) : 1;
    const dwell = moving ? 0 : (ph - MOVE) / (T - MOVE);
    // bar: lifts in the last third of the rest, stays up through the step, drops after
    const lift = moving ? (ph < MOVE * 0.75 ? 1 : 1 - (ph - MOVE * 0.75) / (MOVE * 0.25)) : clamp((dwell - 0.62) / 0.22, 0, 1);
    drawBar(BAR * ease(clamp(lift, 0, 1)));
    const list = [];
    for (const c of crates) {
      const slot = ((c.j + n) % N) - 1;                   // where it rests after this step: 0 enters, 6 leaves
      const cx = S0 + (slot - 1 + e) * STEP;
      drawCrate(c, cx);
      const op = Math.round(clamp((cx + 22) / 36, 0, 1) * clamp((230 - cx) / 36, 0, 1) * 100) / 100;
      if (op !== c.op) { c.op = op; c.node.setAttribute("opacity", op); }
      const at = moving ? -9 : slot;
      const hi = at === WAIT;
      if (hi !== c.hi) { c.hi = hi; c.el.sil.classList.toggle("hi", hi); }
      const lit = clamp(slot + (moving ? 0 : 1), 0, 6);
      if (lit !== c.lit) { c.lit = lit; c.dots.forEach((d, k) => d.setAttribute("class", k < lit ? (k >= 4 ? "dot" : "dot m") : "dot off")); }
      list.push({ key: cx + 15, node: c.node });
    }
    for (const f of fixed) list.push({ key: f.key, node: f.el.g });
    list.sort((a, b) => a.key - b.key);
    const sig = list.map((x) => x.key.toFixed(0)).join();
    if (sig !== order) { order = sig; list.forEach((x) => g.appendChild(x.node)); }
    const on = !moving && dwell < 0.5;
    if (on !== curtainOn) { curtainOn = on; curtain.setAttribute("class", on ? "nf dash hi" : "nf dash"); }
    const words = moving ? "the belt steps" : dwell < 0.5 ? "checking the next job" : dwell < 0.62 ? "waiting for your OK" : "OK given, shipping";
    if (words !== said) { said = words; read.textContent = words; }
  }

  const t0 = performance.now();
  const B = register(stage, (_dt, now) => {
    if (reducedMotion()) { pose(MOVE + (T - MOVE) * 0.55); return false; }
    pose((now - t0) / 1000);
    return true;
  });
  bag.add(B.unregister);

  const at = (x, y, z) => P(x, y, z);
  stage.dispatchEvent(new CustomEvent("hl-anchors", { detail: {
    in: at(0, BW, BZ0), check: at(XA, -8, 50), ok: at(XG, -8, 38 + BAR + 4), out: at(L, BW, BZ0),
  } }));
  bag.add(() => svg.replaceChildren());
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "gate",
  means: "Jobs ride a line through a check to a gate, where each one waits for an OK before it ships.",
  rules: [1, 2, 4, 5, 7],
  range: [0, 45, 90],
  mount,
});
