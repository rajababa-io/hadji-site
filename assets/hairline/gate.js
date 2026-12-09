/**
 * Gate: a conveyor on legs carries six job crates through a checker arch to a
 * lift gate, where the front crate waits for an OK. The pointer picks a crate:
 * it rises off the belt and its neighbours rise less, staggered outwards from
 * it. Pick the crate at the gate and the gate's bar lifts. Each crate's place
 * in line is punched on its lid in a 3 x 2 grid. The slider is the stagger, in ms.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 222, BW = 30, BZ0 = 10, BZ1 = 16, XA = 88, XG = 176, LIFT = 14, BAR = 13;
const CX = [20, 53, 86, 121, 159, 200], CH = [14, 18, 12, 16, 17, 13], CW = 22, WAIT = 4;
const STAGE = ["build", "build", "check", "build", "gate", "done"];
const near = (d) => (d === 0 ? LIFT : d === 1 ? 6 : d === 2 ? 2 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, -9, 0], [L, 39, 0], [L, -9, 0], [0, 39, 0], [XA, -8, 50], [XA, 38, 50], [20, 4, BZ1 + 18 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.1) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b);
    const el = solid(g);
    put(el, prism(P, front, ring, inner, z0, z1));
    return { el, ring, inner };
  };

  // legs, under the belt
  for (const lx of [6, 108, 208]) box(lx, 3, lx + 6, 8, 0, BZ0, 1.5, 0.6);
  for (const lx of [6, 108, 208]) box(lx, 22, lx + 6, 27, 0, BZ0, 1.5, 0.6);
  // far posts of the arch and the gate stand behind the belt
  box(XA - 3, -8, XA + 3, -3, 0, 50);
  box(XG - 3, -8, XG + 3, -3, 0, 38);
  // the belt, with its rollers marked along the near face
  box(0, 0, L, BW, BZ0, BZ1, 5, 1.6);
  let ticks = "";
  for (let x = 12; x < L - 6; x += 12) ticks += seg(P(x, BW, BZ0 + 1.2), P(x, BW, BZ1 - 1.2));
  mk("path", { d: ticks, class: "nf lo" }, g);
  // the checker's light curtain: guides hanging from the arch's beam to the belt
  let curtain = "";
  for (let y = 4; y <= BW - 4; y += 5.5) curtain += seg(P(XA, y, 45), P(XA, y, BZ1));
  mk("path", { d: curtain, class: "nf dash" }, g);

  // everything above the belt, painted by ascending x + y of its centre
  const items = [];
  const crates = CX.map((cx, i) => {
    const [ring, inner] = rings(cx - CW / 2, 4, cx + CW / 2, 26, 3, 1.2);
    const c = { i, cx, h: CH[i], ring, inner, z: tween(0), drawn: NaN, n: CX.length - i };
    items.push([cx + 15, () => {
      c.el = solid(g);
      c.dots = [];
      for (let k = 0; k < 6; k++) c.dots.push(flatDot(g, C, 0.75, k === c.n - 1 ? "dot m" : "dot off"));
    }]);
    return c;
  });
  let bar;
  items.push([XA + 15, () => box(XA - 3, -8, XA + 3, 38, 45, 50)]);
  items.push([XA + 36, () => box(XA - 3, 33, XA + 3, 38, 0, 45)]);
  const [br, bi] = rings(XG - 2, -6, XG + 2, 36, 2, 0.8);
  items.push([XG + 15, () => { bar = { el: solid(g), ring: br, inner: bi, z: tween(0), drawn: NaN }; }]);
  items.push([XG + 36, () => box(XG - 3, 33, XG + 3, 38, 0, 38)]);
  items.sort((a, b) => a[0] - b[0]).forEach(([, make]) => make());

  function drawCrate(c, lift) {
    if (lift === c.drawn) return;
    c.drawn = lift;
    const top = BZ1 + c.h + lift;
    put(c.el, prism(P, front, c.ring, c.inner, BZ1 + lift, top));
    c.dots.forEach((d, k) => place(d, P(c.cx + ((k % 3) - 1) * 4.2, 15 + (Math.floor(k / 3) - 0.5) * 5, top)));
  }
  function drawBar(lift) {
    if (lift === bar.drawn) return;
    bar.drawn = lift;
    put(bar.el, prism(P, front, bar.ring, bar.inner, 18 + lift, 25 + lift));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of crates) { drawCrate(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; }
    drawBar(tval(bar.z, now));
    if (!tdone(bar.z, now)) moving = true;
    return moving;
  });
  bag.add(B.unregister);

  // hit test on each crate's REST centre on screen, which never moves (rule 01)
  const rest = crates.map((c) => P(c.cx, 15, BZ1 + c.h / 2));
  function hit([x, y]) {
    let best = -1, bd = Infinity;
    rest.forEach((p, i) => { const d = Math.abs(x - p[0]); if (d < bd) { bd = d; best = i; } });
    return best >= 0 && bd < 26 && Math.abs(y - rest[best][1]) < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    crates.forEach((c, i) => {
      const d = Math.abs(i - from);
      tset(c.z, a < 0 ? 0 : near(Math.abs(i - a)), now, from >= 0 ? d * stag : 0);
      c.el.sil.classList.toggle("hi", a < 0 ? i === WAIT : i === a);
    });
    tset(bar.z, a === WAIT ? BAR : 0, now, 0);
    read.textContent = a < 0 ? "rest" : `job ${crates[a].n} · ${STAGE[a]}`;
    B.wake();
  }
  setActive(-1);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gate",
  means: "Jobs ride a line through a check to a gate: the one under the pointer rises, and the gate lifts for the job that waits.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[150, 150], [230, 180], [300, 200], null],
  mount,
});
