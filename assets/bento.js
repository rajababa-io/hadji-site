/* "See it", or a click on the picture, opens a tile's screen large and readable in a dialog */
(() => {
  const d = document.createElement("dialog");
  d.className = "peek";
  d.setAttribute("aria-labelledby", "peek-title");
  d.innerHTML = '<img alt=""><form class="cap" method="dialog"><div><b id="peek-title"></b><span></span></div><a class="pill"></a><button class="x" aria-label="Close">×</button></form>';
  document.body.append(d);
  const img = d.querySelector("img"), title = d.querySelector("b"), line = d.querySelector(".cap span"), more = d.querySelector(".cap a");
  const open = (t) => {
    const src = t.querySelector(".art img"), link = t.querySelector("a.more");
    img.src = src.currentSrc || src.src; img.alt = src.alt; img.width = src.width; img.height = src.height;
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
})();
