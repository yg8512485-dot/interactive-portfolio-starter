const lifetime = 1.34;
export const maxWaterRipples = 5;
export const rippleAspect = .68;

export interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  scale: number;
  energy: number;
}

export function sampleRipple(x: number, y: number, age: number, scale: number): WaterRipple | null {
  if (age < 0 || age >= lifetime) return null;
  const time = age / lifetime;
  return {
    x, y, scale,
    radius: (4 + 248 * (1 - (1 - time) ** 1.16)) * scale,
    energy: Math.min(1, time * 24) * (1 - time) ** 1.65,
  };
}

export function rippleForce(x: number, y: number, ripples: WaterRipple[]) {
  let dx = 0, dy = 0;
  for (const ripple of ripples) {
    const xGap = x - ripple.x;
    const yGap = y - ripple.y;
    const distance = Math.hypot(xGap, yGap / rippleAspect);
    if (distance < .1) continue;
    const gap = (distance - ripple.radius) / ripple.scale;
    const pressure = Math.max(0, 1 - Math.abs(gap + 4) / 46);
    const impulse = ripple.energy * pressure * pressure * Math.min(1, distance / (8 * ripple.scale));
    dx += xGap / distance * impulse;
    dy += yGap / distance * impulse;
  }
  const strength = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / strength, y: dy / strength };
}
