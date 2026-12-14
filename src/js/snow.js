// Seasonal snowfall and accumulating drift along the top edge of the footer.
(() => {
  const canvas = document.getElementById("footer-snow");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const footer = canvas.closest(".site-footer");
  const toggle = document.getElementById("snow-toggle");
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!footer) return;

  const H = 184;
  const GROUND_Y = 148;
  const PUFF_THROTTLE_MS = 80;

  const DARK_PALETTE = {
    flakeRgb: "235, 243, 255",
    flakeAlpha: 1,
    puffRgb: "240, 246, 255",
    puffAlpha: 0.85,
    driftTop: "rgba(242, 247, 255, 0.96)",
    driftBottom: "rgba(186, 206, 238, 0.90)",
    driftStroke: null,
  };

  const LIGHT_PALETTE = {
    flakeRgb: "255, 255, 255",
    flakeAlpha: 0.95,
    puffRgb: "255, 255, 255",
    puffAlpha: 0.85,
    driftTop: "rgba(255, 255, 255, 0.98)",
    driftBottom: "rgba(218, 229, 242, 0.92)",
    driftStroke: "rgba(140, 162, 188, 0.35)",
  };

  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // Deterministic Mulberry32 PRNG for natural flake distribution without jitter
  const mulberry32 = (seed) => {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const rand = mulberry32(17);
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");
  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

  const isDark = () => {
    const content = meta?.content;
    if (content === "dark") return true;
    if (content === "light") return false;
    return darkQuery.matches;
  };

  const readSavedPref = () => {
    try {
      const v = localStorage.getItem("snow");
      return v === "paused" || v === "playing" ? v : null;
    } catch {
      return null;
    }
  };

  const writeSavedPref = (val) => {
    try {
      localStorage.setItem("snow", val);
    } catch {}
  };

  let palette = isDark() ? DARK_PALETTE : LIGHT_PALETTE;
  let width = 0;
  let dpr = Math.min(2, devicePixelRatio || 1);
  let flakes = [];
  let puffs = [];
  let base = new Float32Array(0);
  let depth = new Float32Array(0);
  let driftPath = null;
  let pathDirty = true;
  let driftGradient = null;

  let visible = true;
  let paused = false;
  let rafId = 0;
  let lastTime = 0;
  let lastPuffAt = 0;
  let dprCleanup = null;

  const computeInitialPaused = () => {
    const saved = readSavedPref();
    if (saved === "paused") return true;
    if (saved === "playing") return false;
    return reducedMotionQuery.matches;
  };

  const syncToggleUi = () => {
    if (!toggle) return;
    toggle.dataset.paused = paused ? "true" : "false";
    toggle.setAttribute("aria-label", paused ? "Resume snow" : "Pause snow");
  };

  const resetFlake = (f, fromTop) => {
    f.x = rand() * Math.max(1, width);
    f.y = fromTop ? -4 : rand() * GROUND_Y;
    f.vy = 14 + rand() * 18;
    f.r = 0.7 + rand() * 1.1;
    f.a = 0.38 + rand() * 0.5;
    f.sway = 0.5 + rand();
    f.phase = rand() * Math.PI * 2;
    return f;
  };

  const buildDriftBaseline = (cols) => {
    base = new Float32Array(cols);
    depth = new Float32Array(cols);
    for (let x = 0; x < cols; x++) {
      const h =
        6.5 *
        (0.68 +
          0.18 * Math.sin(x * 0.012 + 0.8) +
          0.09 * Math.sin(x * 0.037 + 3.1) +
          0.05 * Math.sin(x * 0.091 + 1.4));
      base[x] = h;
      depth[x] = h;
    }
    pathDirty = true;
  };

  const resize = (force = false) => {
    const w = footer.clientWidth;
    const nextDpr = Math.min(2, devicePixelRatio || 1);
    if (w <= 0) return false;
    if (!force && w === width && nextDpr === dpr) return false;

    const prevWidth = width;
    width = w;
    dpr = nextDpr;

    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    driftGradient = null;

    const cols = Math.max(2, Math.round(w));
    if (cols !== base.length) {
      buildDriftBaseline(cols);
    }

    const targetCount = Math.max(28, Math.min(110, Math.round(w / 15)));
    if (flakes.length === 0) {
      for (let i = 0; i < targetCount; i++) {
        flakes.push(resetFlake({}, false));
      }
    } else {
      while (flakes.length < targetCount) flakes.push(resetFlake({}, false));
      if (flakes.length > targetCount) flakes.length = targetCount;
      if (prevWidth > 0 && prevWidth !== w) {
        const scale = w / prevWidth;
        for (let i = 0; i < flakes.length; i++) flakes[i].x *= scale;
      }
    }

    return true;
  };

  const ensureGradient = () => {
    if (driftGradient) return driftGradient;
    const g = ctx.createLinearGradient(0, GROUND_Y - 12, 0, GROUND_Y + 2);
    g.addColorStop(0, palette.driftTop);
    g.addColorStop(1, palette.driftBottom);
    driftGradient = g;
    return g;
  };

  const ensureDriftPath = () => {
    const cols = depth.length;
    if (!pathDirty && driftPath) return driftPath;
    const p = new Path2D();
    p.moveTo(0, GROUND_Y + 2);
    for (let x = 0; x < cols; x++) {
      p.lineTo(x, GROUND_Y - depth[x]);
    }
    p.lineTo(cols - 1, GROUND_Y + 2);
    p.closePath();
    driftPath = p;
    pathDirty = false;
    return p;
  };

  const stepAndDraw = (nowMs, dt) => {
    if (width <= 0 || depth.length < 2) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, H);

    const cols = depth.length;
    const tSec = nowMs / 1000;

    if (dt > 0) {
      const relaxUp = Math.min(1, dt * 3);
      const relaxDown = Math.min(1, dt * 0.18);
      for (let x = 0; x < cols; x++) {
        const target = base[x];
        const maxD = target + 4.5;
        if (depth[x] < target - 0.02) {
          depth[x] += (target - depth[x]) * relaxUp;
          pathDirty = true;
        } else if (depth[x] > maxD) {
          depth[x] = maxD;
          pathDirty = true;
        } else if (depth[x] > target + 0.05) {
          depth[x] -= (depth[x] - target) * relaxDown;
          pathDirty = true;
        }
      }

      ctx.fillStyle = `rgb(${palette.flakeRgb})`;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const prevY = f.y;
        f.y += f.vy * dt;
        f.x += Math.sin(tSec * f.sway + f.phase) * 7 * dt;
        if (f.x < -4) f.x += width + 8;
        else if (f.x > width + 4) f.x -= width + 8;

        const col = Math.round(f.x);
        if (col >= 0 && col < cols) {
          const surfaceY = GROUND_Y - depth[col];
          if (prevY < surfaceY && f.y >= surfaceY) {
            for (let dx = -6; dx <= 6; dx++) {
              const c = col + dx;
              if (c >= 0 && c < cols) {
                const nextD = Math.min(
                  base[c] + 4.5,
                  depth[c] + 0.32 * f.r * Math.exp(-(dx * dx) / 10),
                );
                if (nextD > depth[c]) {
                  depth[c] = nextD;
                  pathDirty = true;
                }
              }
            }
            if (rand() < 0.28) {
              puffs.push({
                x: f.x,
                y: surfaceY - 0.5,
                vx: (rand() - 0.5) * 36,
                vy: -(8 + rand() * 12),
                life: 0,
                max: 0.7 + rand() * 0.55,
                r: f.r * 0.85,
                alphaScale: 0.76,
              });
            }
            resetFlake(f, true);
            continue;
          }
        }

        if (f.y > GROUND_Y + 14) {
          resetFlake(f, true);
          continue;
        }

        const fadeIn = clamp01(f.y / 36);
        const fadeOut = f.y > GROUND_Y + 2 ? clamp01(1 - (f.y - (GROUND_Y + 2)) / 12) : 1;
        const alpha = f.a * palette.flakeAlpha * fadeIn * fadeOut;
        if (alpha > 0.01) {
          ctx.globalAlpha = clamp01(alpha);
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.globalAlpha = 1;
    const path = ensureDriftPath();
    ctx.fillStyle = ensureGradient();
    ctx.fill(path);
    if (palette.driftStroke) {
      ctx.strokeStyle = palette.driftStroke;
      ctx.lineWidth = 0.75;
      ctx.stroke(path);
    }

    if (puffs.length > 0) {
      ctx.fillStyle = `rgb(${palette.puffRgb})`;
      const puffFadeRange = H - 4 - GROUND_Y;
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        if (dt > 0) {
          p.life += dt;
          if (p.life >= p.max) {
            puffs.splice(i, 1);
            continue;
          }
          p.vy += 75 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        if (p.y >= H - 4) {
          puffs.splice(i, 1);
          continue;
        }
        const yFade = p.y > GROUND_Y ? clamp01(1 - (p.y - GROUND_Y) / puffFadeRange) : 1;
        const alpha = palette.puffAlpha * p.alphaScale * (1 - p.life / p.max) * yFade;
        if (alpha > 0.01) {
          ctx.globalAlpha = clamp01(alpha);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTime = 0;
  };

  const canAnimate = () => !paused && visible && !document.hidden;

  const scheduleNext = () => {
    if (!canAnimate() || rafId) return;
    rafId = requestAnimationFrame(tick);
  };

  const tick = (now) => {
    rafId = 0;
    if (!canAnimate()) {
      lastTime = 0;
      return;
    }
    const dt = lastTime > 0 ? Math.min(0.1, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    if (Math.min(2, devicePixelRatio || 1) !== dpr) {
      resize(true);
    }
    stepAndDraw(now, dt);
    scheduleNext();
  };

  const startLoop = () => {
    scheduleNext();
  };

  const drawStatic = () => {
    if (width <= 0) resize(true);
    stepAndDraw(performance.now(), 0);
  };

  const updateTheme = () => {
    const next = isDark() ? DARK_PALETTE : LIGHT_PALETTE;
    if (next !== palette) {
      palette = next;
      driftGradient = null;
      drawStatic();
    }
  };

  const watchDpr = () => {
    if (dprCleanup) {
      dprCleanup();
      dprCleanup = null;
    }
    const currentDpr = devicePixelRatio;
    if (typeof currentDpr !== "number" || !Number.isFinite(currentDpr) || currentDpr <= 0) {
      return;
    }
    const mq = matchMedia(`(resolution: ${currentDpr}dppx)`);
    const onChange = () => {
      watchDpr();
      if (resize(true)) drawStatic();
    };
    mq.addEventListener("change", onChange);
    dprCleanup = () => mq.removeEventListener("change", onChange);
  };

  const spawnPuffAt = (localX) => {
    const cols = depth.length;
    if (cols < 2) return;
    const center = Math.max(0, Math.min(cols - 1, Math.round(localX)));
    const radius = 14;
    for (let dx = -radius; dx <= radius; dx++) {
      const c = center + dx;
      if (c >= 0 && c < cols) {
        const falloff = Math.exp(-(dx * dx) / 48);
        const dented = base[c] * (1 - 0.55 * falloff);
        if (dented < depth[c]) {
          depth[c] = dented;
          pathDirty = true;
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      puffs.push({
        x: Math.max(0, Math.min(width, localX + (Math.random() - 0.5) * 16)),
        y: GROUND_Y - depth[center] - 1,
        vx: (Math.random() - 0.5) * 52,
        vy: -(10 + Math.random() * 24),
        life: 0,
        max: 0.6 + Math.random() * 0.6,
        r: 0.7 + Math.random() * 0.9,
        alphaScale: 1,
      });
    }
    startLoop();
  };

  // Initialize state, canvas size, and initial draw
  paused = computeInitialPaused();
  syncToggleUi();
  resize(true);
  drawStatic();
  watchDpr();
  if (canAnimate()) startLoop();

  // Resize tracking
  new ResizeObserver(() => {
    if (resize()) drawStatic();
  }).observe(footer);

  // Theme tracking (both meta[name="color-scheme"] override and OS change)
  if (meta) {
    new MutationObserver(updateTheme).observe(meta, {
      attributes: true,
      attributeFilter: ["content"],
    });
  }
  darkQuery.addEventListener("change", updateTheme);

  // Off-screen pausing: prefer contentvisibilityautostatechange, fallback to IntersectionObserver
  if ("contentVisibility" in document.documentElement.style) {
    canvas.addEventListener("contentvisibilityautostatechange", (event) => {
      visible = !event.skipped;
      if (visible) {
        if (resize()) drawStatic();
        startLoop();
      } else {
        puffs.length = 0;
        stopLoop();
      }
    });
  } else {
    new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        visible = last ? last.isIntersecting : false;
        if (visible) {
          if (resize()) drawStatic();
          startLoop();
        } else {
          puffs.length = 0;
          stopLoop();
        }
      },
      { rootMargin: "200px" },
    ).observe(canvas);
  }

  // Document visibility & canvas context recovery
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      puffs.length = 0;
      stopLoop();
    } else {
      if (resize()) drawStatic();
      startLoop();
    }
  });

  canvas.addEventListener("contextrestored", () => {
    driftGradient = null;
    resize(true);
    drawStatic();
  });

  // Cursor-brush puffs along the top edge of the footer
  addEventListener(
    "pointermove",
    (e) => {
      if (!canAnimate()) return;
      const now = performance.now();
      if (now - lastPuffAt < PUFF_THROTTLE_MS) return;
      const rect = footer.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        Math.abs(e.clientY - rect.top) <= 18
      ) {
        lastPuffAt = now;
        spawnPuffAt(e.clientX - rect.left);
      }
    },
    { passive: true },
  );

  // Accessible pause/resume button (WCAG 2.2.2)
  if (toggle) {
    toggle.addEventListener("click", () => {
      paused = !paused;
      writeSavedPref(paused ? "paused" : "playing");
      syncToggleUi();
      if (paused) {
        puffs.length = 0;
        stopLoop();
        drawStatic();
      } else {
        startLoop();
      }
    });
  }

  // Follow OS reduced-motion changes unless the user explicitly chose a state
  reducedMotionQuery.addEventListener("change", () => {
    if (readSavedPref() !== null) return;
    paused = reducedMotionQuery.matches;
    syncToggleUi();
    if (paused) {
      puffs.length = 0;
      stopLoop();
      drawStatic();
    } else {
      startLoop();
    }
  });
})();
