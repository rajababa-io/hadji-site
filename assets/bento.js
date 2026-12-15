/* "See it", or a click on the picture, opens a tile's screen large and readable in a dialog */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const d = document.createElement("dialog");
  d.className = "peek";
  d.setAttribute("aria-labelledby", "peek-title");
  d.innerHTML = '<img alt=""><video muted loop playsinline hidden></video><form class="cap" method="dialog"><div><b id="peek-title"></b><span></span></div><a class="pill"></a><button class="x" aria-label="Close">×</button></form>';
  document.body.append(d);
  const img = d.querySelector("img"), vid = d.querySelector("video"), title = d.querySelector("b"), line = d.querySelector(".cap span"), more = d.querySelector(".cap a");
  const open = (t) => {
    const src = t.querySelector(".art img, .art video"), link = t.querySelector("a.more");
    const moving = src.tagName === "VIDEO";
    img.hidden = moving; vid.hidden = !moving;
    if (moving) {
      vid.poster = src.poster; vid.src = src.currentSrc || src.querySelector("source").src;
      vid.setAttribute("aria-label", src.getAttribute("aria-label"));
      if (!still.matches) vid.play().catch(() => {});
    } else {
      img.src = src.currentSrc || src.src; img.alt = src.alt; img.width = src.width; img.height = src.height;
    }
    title.textContent = t.querySelector("h3").textContent;
    line.textContent = t.querySelector("p").textContent;
    more.href = link.getAttribute("href"); more.textContent = "Learn more";
    d.showModal();
  };
  document.querySelectorAll(".tile .pill").forEach((b) => {
    const t = b.closest(".tile");
    b.addEventListener("click", () => open(t));
    t.querySelector(".art").addEventListener("click", () => open(t));
  });
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => vid.pause());
})();

/* moving screens play only while on screen, and never with reduced motion: the poster stands in */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const io = new IntersectionObserver((seen) => {
    for (const e of seen) {
      if (e.isIntersecting && !still.matches) e.target.play().catch(() => {});
      else e.target.pause();
    }
  }, { threshold: 0.25 });
  document.querySelectorAll("video[data-play]").forEach((v) => io.observe(v));
})();
