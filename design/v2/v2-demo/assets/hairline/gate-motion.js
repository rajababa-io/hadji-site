/**
 * Gate, in motion: a copy of gate.js (MIT, @lucasmarkes/hairline) with ambient
 * motion in place of the pointer. Job crates ride the belt, pass under the
 * checker arch, and stop at the lift gate until the bar lifts for them (your
 * OK); past the gate they sink into the end of the line (shipped), and a new
 * crate rises at the start (a new idea). All motion runs inside
 * register(stage, tick); the kernel sleeps it offscreen and holds it still
 * under reduced motion, where the figure rests as the original drawing.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, put, register, solid, reducedMotion,
} = HL;

const L = 222, BW = 30, BZ0 = 10, BZ1 = 16, XA = 88, XG = 176, BAR = 13;
const CX = [20, 53, 86, 121, 159, 200], CH = [14, 18, 12, 16, 17, 13], CW = 22, WAIT = 4;
const SPEED = 15, GAP = 33, START = CW / 2 + 2, END = L - CW / 2 - 3, STOP = XG - 3 - CW / 2 - 2;
const HOLD = 2.4, GROW = 1.6; // seconds the crate waits at the gate; seconds to rise or sink

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, -9, 0], [L, 39, 0], [L, -9, 0], [0, 39, 0], [XA, -8, 50], [XA, 38, 50], [20, 4, BZ1 + 18 + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.1, parent = g) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b);
    const el = solid(parent);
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
  // the checker's light curtain
  let curtain = "";
  for (let y = 4; y <= BW - 4; y += 5.5) curtain += seg(P(XA, y, 45), P(XA, y, BZ1));
  const curtainEl = mk("path", { d: curtain, class: "nf dash" }, g);

  // everything above the belt is a group, re-ordered by x + y whenever a crate passes something
  const layer = mk("g", {}, g);
  const fixed = [];
  const hold = (key, make) => { const wrap = mk("g", {}, layer); make(wrap); fixed.push({ key, wrap }); };
  hold(XA + 15, (w) => box(XA - 3, -8, XA + 3, 38, 45, 50, 2.5, 1.1, w));
  hold(XA + 36, (w) => box(XA - 3, 33, XA + 3, 38, 0, 45, 2.5, 1.1, w));
  let bar;
  const [br, bi] = rings(XG - 2, -6, XG + 2, 36, 2, 0.8);
  hold(XG + 15, (w) => { bar = { el: solid(w), ring: br, inner: bi, z: tween(0, 900), drawn: NaN }; });
  hold(XG + 36, (w) => box(XG - 3, 33, XG + 3, 38, 0, 38, 2.5, 1.1, w));

  const crates = CX.map((cx, i) => {
    const wrap = mk("g", {}, layer);
    const el = solid(wrap);
    const n = CX.length - i;
    const dots = [];
    for (let k = 0; k < 6; k++) dots.push(flatDot(wrap, C, 0.75, k === n - 1 ? "dot m" : "dot off"));
    return { i, x: cx, h: CH[i], s: 1, phase: "ride", wrap, el, dots, drawn: "" };
  });

  function drawCrate(c) {
    const key = `${c.x.toFixed(2)}|${c.s.toFixed(3)}`;
    if (key === c.drawn) return;
    c.drawn = key;
    const visible = c.s > 0.04;
    c.wrap.style.display = visible ? "" : "none";
    if (!visible) return;
    const [ring, inner] = rings(c.x - CW / 2, 4, c.x + CW / 2, 26, 3, 1.2);
    const top = BZ1 + c.h * c.s;
    put(c.el, prism(P, front, ring, inner, BZ1, top));
    c.dots.forEach((d, k) => place(d, P(c.x + ((k % 3) - 1) * 4.2, 15 + (Math.floor(k / 3) - 0.5) * 5, top)));
  }
  function drawBar(lift) {
    if (lift === bar.drawn) return;
    bar.drawn = lift;
    put(bar.el, prism(P, front, bar.ring, bar.inner, 18 + lift, 25 + lift));
  }
  let order = "";
  function paintOrder() {
    const all = fixed.map((f) => [f.key, f.wrap]).concat(crates.map((c) => [c.x + 15 - 0.001, c.wrap]));
    all.sort((a, b) => a[0] - b[0]);
    const sig = all.map(([k]) => k.toFixed(0)).join(",");
    if (sig === order) return;
    order = sig;
    for (const [, w] of all) layer.appendChild(w);
  }

  // the gate: closed, then waiting for a crate's OK, then open until it is through
  let gate = "closed", waited = 0, through = null, said = "";
  const say = (v) => { if (v !== said) { said = v; read.textContent = v; } };
  const mark = (c, on) => c.el.sil.classList.toggle("hi", on);

  function rest() {
    crates.forEach((c, i) => { c.x = CX[i]; c.s = 1; c.phase = "ride"; mark(c, i === WAIT); drawCrate(c); });
    gate = "closed"; waited = 0; through = null;
    tset(bar.z, 0, 0, 0);
    drawBar(0);
    bar.el.sil.classList.remove("hi");
    curtainEl.setAttribute("class", "nf dash");
    paintOrder();
    say("waiting");
  }

  function step(dt, now) {
    const byFront = crates.slice().sort((a, b) => b.x - a.x);
    let ahead = null;
    for (const c of byFront) {
      if (c.phase === "sink") {
        c.s = Math.max(0, c.s - dt / GROW);
        if (c.s === 0) c.phase = "gone";
      } else if (c.phase === "ride" || c.phase === "rise") {
        if (c.phase === "rise") { c.s = Math.min(1, c.s + dt / GROW); if (c.s === 1) c.phase = "ride"; }
        let limit = END;
        if (ahead && ahead.phase !== "gone") limit = Math.min(limit, ahead.x - GAP);
        if (c !== through && c.x <= STOP + 0.001) limit = Math.min(limit, STOP);
        c.x = Math.min(limit, c.x + SPEED * dt);
        if (c.x >= END - 0.001) c.phase = "sink";
      }
      if (c.phase !== "gone") ahead = c;
    }
    // a crate that has sunk comes back at the start, once there is room
    const rear = crates.filter((c) => c.phase !== "gone").reduce((m, c) => Math.min(m, c.x), Infinity);
    for (const c of crates) {
      if (c.phase === "gone" && rear - START >= GAP) { c.x = START; c.s = 0; c.phase = "rise"; break; }
    }

    const atGate = crates.find((c) => c.phase === "ride" && Math.abs(c.x - STOP) < 0.01);
    if (gate === "closed" && atGate) { gate = "waiting"; waited = 0; through = atGate; }
    if (gate === "waiting") {
      waited += dt;
      if (waited >= HOLD) { gate = "open"; tset(bar.z, BAR, now, 0); }
    }
    if (gate === "open" && through && through.x > XG + CW / 2 + 3) {
      gate = "closed"; through = null; tset(bar.z, 0, now, 0);
    }
    crates.forEach((c) => mark(c, gate === "waiting" && c === through));
    bar.el.sil.classList.toggle("hi", gate === "waiting");
    const scanning = crates.some((c) => c.phase !== "gone" && Math.abs(c.x - XA) < CW / 2);
    curtainEl.setAttribute("class", scanning ? "nf dash hi" : "nf dash");
    const rising = crates.some((c) => c.phase === "rise");
    say(gate === "waiting" ? "waiting" : gate === "open" ? "approved" : scanning ? "checking" : rising ? "in" : "moving");

    crates.forEach(drawCrate);
    drawBar(tval(bar.z, now));
    paintOrder();
  }

  // where each part meets the ground line, in viewBox units, for labels drawn outside the figure
  if (read.anchors) read.anchors({
    in: P(12, BW, BZ0), moving: P(54, BW, BZ0), checking: P(XA, 38, 0), waiting: P(XG, 38, 0), approved: P(L - 4, BW, BZ0),
  });

  let still = false;
  const B = register(stage, (dt, now) => {
    if (reducedMotion()) { if (!still) { still = true; rest(); } return false; }
    if (still) { still = false; }
    step(dt, now);
    return true;
  });
  bag.add(B.unregister);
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
