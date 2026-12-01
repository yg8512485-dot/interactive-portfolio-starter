const hues = ["#afc8ff", "#9e99ff", "#58d4da", "#e5a2d6", "#ffca9e", "#f5f4ff"];

interface Star {
  x: number;
  y: number;
  dx: number;
  dy: number;
  radius: number;
  brightness: number;
  tint: string;
  glow: boolean;
}

export function makeLifeStars(stage: HTMLElement, base: HTMLCanvasElement, glow: HTMLCanvasElement, reduced: MediaQueryList) {
  const baseContext = base.getContext("2d");
  const glowContext = glow.getContext("2d");
  if (!baseContext || !glowContext) return null;
  const sky = baseContext, lights = glowContext;
  const layers = [sky, lights];
  let stars: Star[] = [];
  let width = 0, height = 0, frame = 0, last = 0;
  let pointer: { x: number; y: number } | null = null;
  let displaced = false;

  function paint() {
    for (const layer of layers) layer.clearRect(0, 0, width, height);
    for (const star of stars) {
      const x = star.x + star.dx, y = star.y + star.dy;
      if (star.glow) {
        lights.globalAlpha = star.brightness * .19;
        lights.fillStyle = star.tint;
        lights.beginPath();
        lights.arc(x, y, star.radius * 2.65, 0, Math.PI * 2);
        lights.fill();
      }
      sky.globalAlpha = star.brightness;
      sky.fillStyle = star.tint;
      sky.beginPath();
      sky.arc(x, y, star.radius, 0, Math.PI * 2);
      sky.fill();
    }
  }

  function resize(w: number, h: number) {
    width = w;
    height = h;
    const density = Math.min(window.devicePixelRatio || 1, 1.5, 1700 / w);
    for (const layer of layers) {
      layer.canvas.width = Math.round(w * density);
      layer.canvas.height = Math.round(h * density);
      layer.setTransform(density, 0, 0, density, 0, 0);
    }

    let seed = 19;
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const count = w < 560 ? 750 : 1450;
    stars = [];
    for (let i = 0; i < count; i++) {
      const u = (random() - .5) * 3.5;
      const v = i % 3
        ? Math.sin(u * 2.5 + .8) * .28 + (random() + random() + random() - 1.5) * .35
        : (random() - .5) * 3.3;
      const scale = 1 / (.5 + random() * 2.7);
      const size = .45 + random() ** 3 * 1.85;
      const brightness = (.44 + random() * .50) * Math.min(scale + .24, 1.18);
      const x = w * (.5 + u * scale);
      const y = h * (.46 + v * scale);
      if (x < -8 || x > w + 8 || y < -8 || y > h + 8) continue;
      stars.push({
        x, y, dx: 0, dy: 0, brightness,
        radius: Math.min(2.75, size * (.45 + .7 * scale)),
        tint: hues[i % hues.length],
        glow: size > 1.43,
      });
    }
    displaced = false;
    paint();
    if (pointer) wake();
  }

  function animate(now: number) {
    frame = 0;
    // The photo tunnel keeps its own full-rate clock. Repaint only while stars are moving.
    if (last && now - last < 27) {
      wake();
      return;
    }
    const dt = last ? Math.min(.08, (now - last) / 1000) : 1 / 30;
    last = now;
    const ease = 1 - Math.exp(-dt * 10);
    const bounds = pointer && stage.getBoundingClientRect();
    const x = pointer && bounds ? pointer.x - bounds.left : -1;
    const y = pointer && bounds ? pointer.y - bounds.top : -1;
    const inBounds = x >= 0 && y >= 0 && x < width && y < height;
    const radius = Math.min(140, Math.max(85, width * .34));
    let unsettled = false, changed = false;
    displaced = false;
    for (const star of stars) {
      const vx = star.x - x, vy = star.y - y;
      let force = 0;
      if (inBounds && Math.abs(vx) < radius && Math.abs(vy) < radius) {
        const distance = Math.hypot(vx, vy);
        force = Math.max(0, 1 - distance / radius) ** 2 * (radius * .49) / Math.max(1, distance);
      }
      const targetX = (vx - vy * .85) * force;
      const targetY = (vy + vx * .85) * force;
      const close = Math.abs(star.dx - targetX) + Math.abs(star.dy - targetY) < .11;
      const dx = close ? targetX : star.dx + (targetX - star.dx) * ease;
      const dy = close ? targetY : star.dy + (targetY - star.dy) * ease;
      changed ||= dx !== star.dx || dy !== star.dy;
      unsettled ||= !close;
      displaced ||= dx !== 0 || dy !== 0;
      star.dx = dx;
      star.dy = dy;
    }
    if (changed) paint();
    if (unsettled) wake();
    else last = 0;
  }

  function wake() {
    if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function move(event: PointerEvent) {
    if (!event.isPrimary || reduced.matches) return;
    pointer = { x: event.clientX, y: event.clientY };
    wake();
  }

  function leave() {
    if (!pointer) return;
    pointer = null;
    wake();
  }

  function release(event: PointerEvent) {
    if (event.pointerType !== "mouse") leave();
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    pointer = null;
    if (!displaced) return;
    for (const star of stars) star.dx = star.dy = 0;
    displaced = false;
    paint();
  }

  stage.addEventListener("pointermove", move, { passive: true });
  stage.addEventListener("pointerdown", move, { passive: true });
  stage.addEventListener("pointerleave", leave);
  stage.addEventListener("pointercancel", leave);
  stage.addEventListener("pointerup", release);

  return {
    resize,
    reset,
    dispose() {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
      stage.removeEventListener("pointerup", release);
    },
  };
}
