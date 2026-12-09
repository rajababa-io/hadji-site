/**
 * Gate, flowing: extends gate.js. Job crates are loaded at the left end of the
 * belt, ride it through the checker arch (its dashed curtain flickers as one
 * passes under) and queue at the lift gate, where the front crate waits.
 * Point at the waiting crate and the bar lifts: it rides off and is unloaded at
 * the far end. Left alone, the gate lifts on a slow beat so the line keeps
 * moving. Other crates rise under the pointer, staggered outwards. Each crate's
 * number is punched on its lid in a 3 x 2 grid. The slider is the stagger, in ms.
 * Reduced motion: the line stands still in its rest pose.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid, reducedMotion,
} = HL;

const L = 222, BW = 30, BZ0 = 10, BZ1 = 16, XA = 88, XG = 176, LIFT = 10, BAR = 19, PH = 46;
const CH = [14, 18, 12, 16, 17, 13], CW = 22, PITCH = 26, XS = XG - 14, X0 = 14, END = L - 14;
const V = 12, SPAWN = 5.2, BEAT = 4.6;
const REST = [[1, 22], [2, 58], [3, 96], [4, 136], [5, 162], [6, 202]];
const near = (d) => (d === 0 ? LIFT : d === 1 ? 5 : d === 2 ? 2 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, -9, 0], [L, 39, 0], [L, -9, 0], [0, 39, 0], [XA, -8, 50], [XA, 38, 50], [20, 4, BZ1 + 18 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg), top = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.1, at = g) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b);
    const el = solid(at);
    put(el, prism(P, front, ring, inner, z0, z1));
    return el;
  };

  // legs, far posts, the belt and its rollers, the curtain: all behind the crates
  for (const lx of [6, 108, 208]) box(lx, 3, lx + 6, 8, 0, BZ0, 1.5, 0.6);
  for (const lx of [6, 108, 208]) box(lx, 22, lx + 6, 27, 0, BZ0, 1.5, 0.6);
  box(XA - 3, -8, XA + 3, -3, 0, 50);
  box(XG - 3, -8, XG + 3, -3, 0, PH);
  box(0, 0, L, BW, BZ0, BZ1, 5, 1.6);
  let ticks = "";
  for (let x = 12; x < L - 6; x += 12) ticks += seg(P(x, BW, BZ0 + 1.2), P(x, BW, BZ1 - 1.2));
  mk("path", { d: ticks, class: "nf lo" }, g);
  let cd = "";
  for (let y = 4; y <= BW - 4; y += 5.5) cd += seg(P(XA, y, 45), P(XA, y, BZ1));
  const curtain = mk("path", { d: cd, class: "nf dash" }, g);
  let lit = false;

  // the parts in front: painted with the crates by ascending x + y (rule 06)
  const fixed = [
    [XA + 15, box(XA - 3, -8, XA + 3, 38, 45, 50, 2.5, 1.1, top).g],
    [XA + 36, box(XA - 3, 33, XA + 3, 38, 0, 45, 2.5, 1.1, top).g],
    [XG + 36, box(XG - 3, 33, XG + 3, 38, 0, PH, 2.5, 1.1, top).g],
  ];
  const [br, bi] = rings(XG - 2, -6, XG + 2, 36, 2, 0.8);
  const bar = { el: solid(top), z: tween(0), drawn: NaN };
  fixed.push([XG + 15, bar.el.g]);
  const drawBar = (lift) => {
    if (lift === bar.drawn) return;
    bar.drawn = lift;
    put(bar.el, prism(P, front, br, bi, 18 + lift, 25 + lift));
  };

  // a pool of crates; a crate is on the line while `on`
  const pool = [];
  for (let k = 0; k < 8; k++) {
    const cg = mk("g", {}, top);
    const c = { g: cg, el: solid(cg), dots: [], on: false, x: 0, n: 1, rel: false, wait: 0, go: 0, out: false,
      s: tween(1), z: tween(0), drawn: "" };
    for (let d = 0; d < 6; d++) c.dots.push(flatDot(cg, C, 0.75, "dot off"));
    cg.remove();
    pool.push(c);
  }
  let nextN = 1;
  function load(n, x, now, grow) {
    const c = pool.find((p) => !p.on);
    if (!c) return null;
    Object.assign(c, { on: true, x, n, rel: false, wait: 0, go: 0, out: false, drawn: "" });
    c.s = tween(grow ? 0 : 1);
    if (grow) tset(c.s, 1, now, 0);
    c.z = tween(0);
    c.dots.forEach((d, k) => d.setAttribute("class", k === n - 1 ? "dot m" : "dot off"));
    nextN = (n % 6) + 1;
    return c;
  }
  const line = () => pool.filter((c) => c.on).sort((a, b) => b.x - a.x);
  function drawCrate(c, now) {
    const lift = tval(c.z, now), h = CH[c.n - 1] * tval(c.s, now);
    const key = `${c.x.toFixed(2)} ${lift.toFixed(2)} ${h.toFixed(2)}`;
    if (key === c.drawn) return;
    c.drawn = key;
    const [ring, inner] = rings(c.x - CW / 2, 4, c.x + CW / 2, 26, 3, 1.2);
    const tz = BZ1 + lift + Math.max(h, 0.4);
    put(c.el, prism(P, front, ring, inner, BZ1 + lift, tz));
    c.dots.forEach((d, k) => place(d, P(c.x + ((k % 3) - 1) * 4.2, 15 + (Math.floor(k / 3) - 0.5) * 5, tz)));
  }

  const t0 = performance.now();
  REST.forEach(([n, x]) => { const c = load(n, x, t0, false); if (x > XS) c.rel = true; });
  nextN = 1;

  let act = null, ptr = null, gate = false, spawnT = SPAWN * 0.6, order = "", said = "";
  const where = (c) => (c.x < XA - 13 ? "build" : c.x <= XA + 13 ? "check" : c.rel ? "shipped" : c.x >= XS - 0.5 ? "your OK" : "queue");

  // a single row: the crate whose centre on screen is nearest the pointer's x,
  // its centre taken without its lift, so a rising crate never moves its hit (rule 01)
  function pick() {
    if (!ptr) return null;
    let best = null, bd = 18;
    for (const c of line()) {
      const [sx, sy] = P(c.x, 15, BZ1 + CH[c.n - 1] / 2);
      const d = Math.abs(sx - ptr[0]);
      if (d < bd && Math.abs(sy - ptr[1]) < 40) { bd = d; best = c; }
    }
    return best;
  }
  function release(c, now) {
    c.rel = true; c.go = now + 450; gate = true;
    tset(c.z, 0, now, 0);
    tset(bar.z, BAR, now, 0);
  }
  function choose(a, now) {
    const ln = line(), front0 = ln.find((c) => !c.rel);
    if (a !== act) {
      act = a;
      const ia = ln.indexOf(a);
      ln.forEach((c, i) => tset(c.z, a && !(a === front0 && a.x >= XS - 0.5) ? near(Math.abs(i - ia)) : 0, now, a ? Math.abs(i - ia) * stag : 0));
    }
    const txt = a ? `job ${a.n} · ${where(a)}` : "rest";
    if (txt !== said) { said = txt; read.textContent = txt; }
    if (reducedMotion()) tset(bar.z, a && a === front0 && a.x >= XS - 0.5 ? BAR : 0, now, 0);
    const mark = a || front0;
    for (const c of ln) c.el.sil.classList.toggle("hi", c === mark);
  }

  const B = register(stage, (dt, now) => {
    const still = reducedMotion();
    dt = Math.min(dt, 0.05);
    if (!still) {
      const ln = line();
      ln.forEach((c, i) => {
        const ahead = ln[i - 1];
        let lim = c.rel ? END : XS;
        if (ahead) lim = Math.min(lim, ahead.x - PITCH);
        if (now >= c.go && tdone(c.s, now) && !c.out) c.x = Math.max(c.x, Math.min(c.x + V * dt, lim));
        if (!c.rel && c.x >= XS - 0.5 && !gate) {
          c.wait += dt;
          if ((act === c && c.wait > 0.4) || (!ptr && c.wait > BEAT)) release(c, now);
        }
        if (c.rel && gate && c.x > XG + CW / 2 + 3) { gate = false; tset(bar.z, 0, now, 0); }
        if (c.rel && c.x >= END - 0.01 && !c.out) { c.out = true; tset(c.s, 0, now, 0); }
        if (c.out && tdone(c.s, now)) { c.on = false; c.g.remove(); }
      });
      spawnT += dt;
      if (spawnT > SPAWN && !line().some((c) => c.x < X0 + PITCH)) { spawnT = 0; load(nextN, X0, now, true); }
    }
    choose(pick(), now);
    const ln = line();
    ln.forEach((c) => drawCrate(c, now));
    drawBar(tval(bar.z, now));
    // the curtain flickers while a crate passes under the arch
    const u = ln.find((c) => Math.abs(c.x - XA) < CW / 2 + 1);
    const p = u ? (u.x - XA + CW / 2 + 1) / (CW + 2) : -1;
    const on = !still && (p > 0.05 && p < 0.35 || p > 0.48 && p < 0.8);
    if (on !== lit) { lit = on; curtain.setAttribute("class", on ? "nf dash sil" : "nf dash"); }
    const all = ln.map((c) => [c.x + 15, c.g]).concat(fixed).sort((a, b) => a[0] - b[0]);
    const sig = all.map((e) => e[0]).join();
    if (sig !== order) { order = sig; all.forEach(([, el]) => top.appendChild(el)); }
    if (still) return !tdone(bar.z, now) || ln.some((c) => !tdone(c.z, now));
    return true;
  });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (pt) => { ptr = pt; B.wake(); },
    leave: () => { ptr = null; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gate-flow",
  means: "Jobs ride a line through a check and queue at a gate: point at the one that waits and the gate lifts to let it through.",
  rules: [1, 2, 4, 5, 7],
  range: [0, 45, 90],
  tour: [[150, 150], [230, 180], [292, 206], null],
  mount,
});
