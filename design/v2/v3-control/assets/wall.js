/* The hero wall and the phone beside it, driven by one timeline, plus the routing steps.
   State is a pure function of t (seconds), so window.__seek(t) can pause on any frame. */
(() => {
  const POOL = [
    "Refund emails in Spanish", "Search by order number", "Nightly stock sync", "Gift cards at checkout",
    "Faster product images", "Staff can pause a member", "Door code resend button", "Tax on shipping for Canada",
    "Fix double charge on retry", "Weekly sales email", "Waitlist for sold out sizes", "Van app water gauge",
    "Class schedule on the phone", "Export members to CSV", "Coupon field on mobile", "Dark mode for receipts",
    "Abandoned cart reminder", "Late fee for overdue rentals", "Admin audit page filter", "Shipping label printing",
    "Upgrade Next.js", "Retry failed webhooks", "Heater schedule on the van", "Member photo upload",
    "Address autocomplete", "Return labels by email", "Price in local currency", "Booking reminders by text",
    "Merge duplicate customers", "Order notes for staff", "Sitemap for the shop", "Slow login page",
    "Bundle discount", "Remove unused images", "Daily backup check", "Invoice PDF layout",
  ];
  const MAXV = 10;
  let next = 431;
  const mk = (i, m) => ({ id: next++, t: POOL[i % POOL.length], m });

  function initial() {
    next = 431;
    const s = { n: { turn: 3, work: 128, ci: 41, ready: 63 }, v: { turn: [], work: [], ci: [], ready: [] }, pi: 0, arrive: {}, push: null };
    s.v.turn = [{ id: 418, t: "Stripe webhook retries twice", m: "5m" }, { id: 421, t: "Discount codes at checkout", m: "10m" }, { id: 426, t: "Which plan gets the trial", m: "14m" }];
    for (let k = 0; k < MAXV; k++) s.v.work.push(mk(s.pi++, (k * 3 + 1) + "m"));
    for (let k = 0; k < MAXV; k++) s.v.ci.push(mk(s.pi++, (k * 2 + 2) + "m"));
    for (let k = 0; k < MAXV; k++) s.v.ready.push(mk(s.pi++, (k * 5 + 6) + "m"));
    return s;
  }
  const refill = (s, g) => { if (s.v[g].length < MAXV && s.n[g] > s.v[g].length) s.v[g].push(mk(s.pi++, "40m")); };
  function move(s, from, to, at, idx) {
    const i = idx == null ? 0 : Math.min(idx, s.v[from].length - 1);
    const [r] = s.v[from].splice(i, 1);
    s.n[from]--; s.n[to]++;
    r.m = "now";
    s.v[to].unshift(r);
    if (to !== "turn" && s.v[to].length > MAXV) s.v[to].pop();
    refill(s, from);
    s.arrive[r.id] = at;
    return r;
  }
  function add(s, at) { const r = mk(s.pi++, "now"); s.v.work.unshift(r); s.n.work++; if (s.v.work.length > MAXV) s.v.work.pop(); s.arrive[r.id] = at; }

  const P = 12;
  const EVENTS = [
    [1.5, (s, at) => move(s, "work", "ci", at, 2)],
    [3.5, (s, at) => move(s, "ci", "ready", at, 3)],
    [5.0, (s, at) => { const r = move(s, "work", "turn", at, 1); s.push = { r, at }; }],
    [7.0, (s, at) => add(s, at)],
    [7.5, (s, at) => move(s, "work", "ci", at, 4)],
    [8.5, (s, at) => move(s, "ci", "ready", at, 1)],
    [9.5, (s, at) => add(s, at)],
    [10.5, (s, at) => move(s, "turn", "work", at, 0)],
    [11.5, (s) => { s.n.ready -= 2; s.v.ready.splice(-2, 2); refill(s, "ready"); refill(s, "ready"); }],
  ];
  function stateAt(t) {
    const s = initial();
    const cycles = Math.floor(t / P);
    for (let c = 0; c <= cycles; c++) for (const [et, fn] of EVENTS) { const at = c * P + et; if (at <= t) fn(s, at); }
    return s;
  }

  const $ = (q) => document.querySelector(q);
  const $$ = (q) => document.querySelectorAll(q);
  const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  let lastSig = "";
  function render(t, animate) {
    const s = stateAt(t);
    const sig = JSON.stringify([s.n, s.v]);
    if (sig !== lastSig) {
      lastSig = sig;
      const rowHTML = (r) => `<li class="row${animate && t - (s.arrive[r.id] ?? -99) < 1 ? " arrive" : ""}"><span class="t"><span class="id">#${r.id}</span> ${esc(r.t)}</span><span class="m">${r.m}</span></li>`;
      for (const g of ["turn", "work", "ci", "ready"]) {
        $(`[data-col="${g}"]`).innerHTML = s.v[g].map(rowHTML).join("");
        $$(`[data-n="${g}"]`).forEach((el) => { el.textContent = s.n[g]; });
        const more = $(`[data-more="${g}"]`);
        if (more) more.textContent = `and ${s.n[g] - s.v[g].length} more`;
      }
      $('[data-col="turn-ph"]').innerHTML = s.v.turn.map(rowHTML).join("");
      $('[data-col="work-ph"]').innerHTML = s.v.work.slice(0, 4).map(rowHTML).join("");
    }
    const push = $("#push");
    const on = s.push && t - s.push.at < 3.2;
    if (on) $("#push-t").textContent = `#${s.push.r.id} ${s.push.r.t}`;
    push.classList.toggle("on", !!on);
  }

  // routing: one step every 2.2 s
  const steps = [...$$(".step")], fill = $("#route-fill");
  function route(t) {
    const k = Math.floor(t / 2.2) % (steps.length + 1);
    const cur = Math.min(k, steps.length - 1);
    steps.forEach((el, i) => { el.classList.toggle("on", i <= cur); el.classList.toggle("now", i === cur); });
    fill.style.transform = `scaleX(${(cur + 1) / steps.length})`;
  }

  function clock() {
    const d = new Date();
    $("#clock").textContent = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false, t0 = performance.now(), visible = true, raf = 0;
  function loop(now) {
    raf = 0;
    if (paused || reduce.matches) return;
    const t = (now - t0) / 1000;
    if (visible) { render(t, true); route(t); }
    raf = requestAnimationFrame(loop);
  }
  const io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); });
  io.observe($(".deck")); io.observe($("#route"));

  render(0, false); route(4 * 2.2); clock();
  setInterval(clock, 60000);
  if (!reduce.matches) raf = requestAnimationFrame(loop);
  reduce.addEventListener("change", () => { if (!reduce.matches && !raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } else { render(0, false); route(4 * 2.2); } });

  window.__seek = (t, r) => { paused = true; document.body.classList.add("seeking"); lastSig = ""; render(t, false); route(r == null ? t : r); };
  window.__play = () => { paused = false; document.body.classList.remove("seeking"); t0 = performance.now(); if (!raf) raf = requestAnimationFrame(loop); };
})();
