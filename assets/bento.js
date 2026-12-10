/* "See it" brings a tile's screen into focus; pressing it again lets it go */
document.querySelectorAll(".tile .pill").forEach((b) => b.addEventListener("click", () => {
  const t = b.closest(".tile"), on = !t.classList.contains("on");
  document.querySelectorAll(".tile.on").forEach((x) => { x.classList.remove("on"); x.querySelector(".pill").setAttribute("aria-pressed", "false"); });
  t.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
}));
