(() => {
  const links = [...document.querySelectorAll(".site-nav a")];
  const current = links.findIndex((a) => a.hasAttribute("aria-current") || a.hasAttribute("data-active"));
  if (current === -1) return;
  let start = null;
  const isHorizontallyScrollable = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const ox = getComputedStyle(n).overflowX;
      if (n.scrollWidth > n.clientWidth && (ox === "auto" || ox === "scroll")) return true;
    }
    return false;
  };
  document.addEventListener("touchstart", (e) => {
    start = null;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX < 30 || t.clientX > window.innerWidth - 30) return;
    if ((window.visualViewport?.scale ?? 1) > 1.05) return;
    const el = e.target instanceof Element ? e.target : e.target.parentElement;
    if (!el || el.closest("a, button, input, textarea, select, label, summary, [contenteditable], [role='button']")) return;
    if (isHorizontallyScrollable(el)) return;
    start = { x: t.clientX, y: t.clientY, t: performance.now() };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) start = null; }, { passive: true });
  document.addEventListener("touchcancel", () => { start = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!start) return;
    const s = start;
    start = null;
    if (window.getSelection()?.toString()) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    if (performance.now() - s.t > 600 || Math.abs(dx) < 55 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
    const next = links[current + (dx < 0 ? 1 : -1)];
    if (next) window.location.href = next.href;
  }, { passive: true });
})();
