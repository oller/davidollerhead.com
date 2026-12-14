// Theme toggle: flips and saves overrides (clearing storage when returning to
// the system preference), with a circular wipe where supported.
(() => {
  const toggle = document.getElementById("theme-toggle");
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!toggle || !meta) return;

  toggle.addEventListener("click", () => {
    const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const next = (meta.content === "light dark" ? system : meta.content) === "dark" ? "light" : "dark";
    const matchesSystem = next === system;

    const apply = () => {
      meta.content = matchesSystem ? "light dark" : next;
      try {
        if (matchesSystem) localStorage.removeItem("theme");
        else localStorage.setItem("theme", next);
      } catch {}
    };

    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return apply();
    }

    // Wipe grows from the toggle to the farthest corner of the viewport
    const r = toggle.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const start = Math.max(r.width, r.height) / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    const root = document.documentElement;
    root.dataset.vtActive = "theme";

    const transition = document.startViewTransition(apply);
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(${start}px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => {});
    transition.finished.finally(() => {
      delete root.dataset.vtActive;
    });
  });
})();
