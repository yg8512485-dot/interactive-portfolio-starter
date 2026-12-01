const circle = Math.PI * 2;
const random = (low: number, high: number) => low + Math.random() * (high - low);

function fishGlint(silver: boolean) {
  const sprite = document.createElement("canvas");
  sprite.width = 64;
  sprite.height = 32;
  const ctx = sprite.getContext("2d")!;
  ctx.translate(32, 16);
  ctx.scale(1, .48);
  const halo = ctx.createRadialGradient(4, 0, 0, 4, 0, 26);
  halo.addColorStop(0, silver ? "#bfdfd879" : "#efcd797d");
  halo.addColorStop(.45, silver ? "#a9d3c52e" : "#c8a65234");
  halo.addColorStop(1, "transparent");
  ctx.fillStyle = halo;
  ctx.fillRect(-28, -26, 60, 52);
  ctx.fillStyle = silver ? "#e6f4e9" : "#ffe9a8";
  ctx.beginPath();
  ctx.moveTo(-14, 3);
  ctx.quadraticCurveTo(0, -4, 13, -2);
  ctx.quadraticCurveTo(11, 4, -14, 3);
  ctx.fill();
  return sprite;
}

// Plankton drifts along the wider current around the schools.
export function flowPoint(angle: number, lane: number, w: number, span: number) {
  return {
    x: w * (.5 + .285 * Math.sin(angle) + .046 * Math.sin(3 * angle + .4) + lane * .012 * Math.cos(angle)),
    y: span * (.205 * Math.sin(2 * angle + .35) - .135 * Math.sin(angle) + lane * .09 * Math.cos(2 * angle)),
  };
}

interface Point { x: number; y: number }

const formations = [
  { gap: .25, flare: .145, sweep: .042 }, // Open fan behind the leader.
  { gap: .256, flare: .063, sweep: -.078 }, // Two narrow files with staggered heads.
  { gap: .205, flare: .117, sweep: .104 }, // Swept wing, with one side trailing.
];

function makeSwimmer(index: number, formation: (typeof formations)[number]) {
  const row = Math.ceil(index / 2);
  const wing = index % 2 ? -1 : 1;
  return {
    phase: random(0, circle), stride: random(9, 15),
    lead: .77 - (row ? .09 + row * (formation.gap + wing * formation.sweep) : 0) + random(-.066, .066),
    spread: wing * (row ? .10 + row * formation.flare : 0) + random(-.064, .064),
    delay: row * random(.027, .063), depth: index ? random(.71, 1.12) : random(1.23, 1.40),
    silver: index > 0 && Math.random() < .62,
    sprint: random(10.6, 12.9), burstDuration: random(.46, .65),
    evade: wing * random(.25, .53),
    x: 0, y: 0, vx: 0, vy: 0, bearing: 0, kick: random(0, circle),
    wake: [] as Point[], lastWake: 0,
    escape: null as { started: number; target: number } | null, readyAt: 0,
  };
}

function angleBetween(target: number, current: number) {
  const difference = target - current;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

function schoolCenter(time: number, phase: number, w: number, span: number, pace: number): Point {
  const t = time * pace;
  return {
    x: w * (.5 + .267 * Math.sin(t + phase) + .067 * Math.sin(t * 1.61 + phase * 1.9)),
    y: span * (.113 * Math.sin(t * 1.15 + phase * 1.7) + .086 * Math.cos(t * 1.86 + phase)),
  };
}

export function makeLightFish(groups: number, maxCount: number) {
  const sprites = [fishGlint(false), fishGlint(true)];
  const schools = Array.from({ length: groups }, (_, group) => ({
    phase: circle * group / groups + random(-.42, .42),
    pace: random(.31, .47),
    course: 0,
    fish: Array.from({ length: maxCount }, (_, index) => makeSwimmer(index, formations[group % formations.length])),
  }));
  let lastTime = -Infinity;
  let oldPhase = Number.NaN, oldCount = 0;

  return function draw(
    ctx: CanvasRenderingContext2D, w: number, span: number, seconds: number,
    phase: number, size: number, count: number,
    disturb?: (x: number, y: number) => Point,
  ) {
    const elapsed = seconds - lastTime;
    const reset = oldPhase !== phase || oldCount !== count || elapsed > .45 || elapsed < 0;
    const dt = Math.min(.05, Math.max(0, elapsed));
    const headingEase = 1 - Math.exp(-dt * 12);
    const damp = Math.exp(-dt * 5);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const school of schools) {
      const lane = phase + school.phase;
      const ahead = schoolCenter(seconds + .15, lane, w, span, school.pace);
      const before = schoolCenter(seconds - .15, lane, w, span, school.pace);
      const course = Math.atan2(ahead.y - before.y, ahead.x - before.x);
      school.course = reset ? course : school.course + angleBetween(course, school.course) * (1 - Math.exp(-dt * 5));
      const forwardX = Math.cos(school.course), forwardY = Math.sin(school.course);
      const spacingX = Math.min(w * .19, size * 6.1);
      const spacingY = Math.min(w * .28, size * 2.85);
      const breathing = 1 + .19 * Math.sin(seconds * .73 + lane);
      const separation = Math.max(6, size * .67);
      for (let i = 0; i < count; i++) {
        const fish = school.fish[i];
        const center = schoolCenter(seconds - fish.delay, lane, w, span, school.pace);
        const drift = Math.sin(seconds * 1.06 + fish.phase) * .062;
        const back = (fish.lead + drift) * spacingX;
        const side = (fish.spread * breathing + .088 * Math.sin(seconds * .83 + fish.phase)) * spacingY;
        const tx = center.x + forwardX * back - forwardY * side;
        const ty = center.y + forwardY * back + forwardX * side;
        if (reset) {
          fish.x = tx / w;
          fish.y = ty / span;
          fish.vx = (ahead.x - before.x) / .3;
          fish.vy = (ahead.y - before.y) / .3;
          fish.bearing = course;
          fish.wake = [];
          fish.lastWake = seconds;
          fish.escape = null;
          fish.readyAt = seconds;
          continue;
        }
        const x = fish.x * w, y = fish.y * span;
        if (fish.escape && seconds - fish.escape.started >= fish.burstDuration) fish.escape = null;
        const alarm = disturb?.(x, y);
        if (alarm && !fish.escape && seconds >= fish.readyAt && Math.hypot(alarm.x, alarm.y) > .095) {
          // Keep the escape course after the wavefront moves on, so the fish swims clear.
          fish.escape = { started: seconds, target: Math.atan2(alarm.y, alarm.x) + fish.evade };
          fish.readyAt = seconds + fish.burstDuration + .34;
        }
        if (fish.escape) {
          const age = (seconds - fish.escape.started) / fish.burstDuration;
          const speed = Math.hypot(fish.vx, fish.vy);
          const heading = speed > 4 ? Math.atan2(fish.vy, fish.vx) : fish.bearing;
          const target = fish.escape.target + Math.sin(age * Math.PI) * fish.evade * .42;
          const turn = angleBetween(target, heading);
          const next = heading + Math.sign(turn) * Math.min(Math.abs(turn), dt * 16);
          const topSpeed = Math.min(435, size * fish.sprint);
          const drive = .60 + .40 * Math.sin(age * Math.PI);
          const nextSpeed = speed + (topSpeed * drive - speed) * (1 - Math.exp(-dt * 8));
          fish.vx = Math.cos(next) * nextSpeed;
          fish.vy = Math.sin(next) * nextSpeed;
        } else {
          let ax = (tx - x) * 9.5;
          let ay = (ty - y) * 9.5;
          for (let other = 0; other < count; other++) {
            if (other === i) continue;
            const neighbor = school.fish[other];
            const dx = (fish.x - neighbor.x) * w, dy = (fish.y - neighbor.y) * span;
            const distance = Math.hypot(dx, dy);
            if (distance >= separation || distance < .15) continue;
            const avoid = (1 - distance / separation) * 155;
            ax += dx / distance * avoid;
            ay += dy / distance * avoid;
          }
          fish.vx = fish.vx * damp + ax * dt;
          fish.vy = fish.vy * damp + ay * dt;
        }
        fish.x += fish.vx * dt / w;
        fish.y += fish.vy * dt / span;
        if (Math.hypot(fish.vx, fish.vy) > 4) {
          fish.bearing += angleBetween(Math.atan2(fish.vy, fish.vx), fish.bearing) * headingEase;
        }
      }

      for (let i = 0; i < count; i++) {
        const fish = school.fish[i];
        const x = fish.x * w, y = fish.y * span;
        const speed = Math.hypot(fish.vx, fish.vy);
        const effort = Math.min(1, speed / (size * 4));
        const burst = fish.escape ? Math.min(1, (seconds - fish.escape.started) / .055,
          (fish.escape.started + fish.burstDuration - seconds) / .13) : 0;
        const length = fish.depth * size;
        const color = fish.silver ? "#bee3e0" : "#e9d28f";
        ctx.strokeStyle = color;
        let front = { x: fish.x, y: fish.y };
        for (let index = 0; index < fish.wake.length; index++) {
          const point = fish.wake[index];
          const fade = 1 - index / 7;
          ctx.globalAlpha = (.055 + .24 * effort + .18 * burst) * fade * fade;
          ctx.lineWidth = Math.max(.3, length * .05 * fade);
          ctx.beginPath();
          ctx.moveTo(front.x * w, front.y * span);
          ctx.lineTo(point.x * w, point.y * span);
          ctx.stroke();
          front = point;
        }
        if (seconds - fish.lastWake >= .03) {
          fish.wake.unshift({ x: fish.x, y: fish.y });
          if (fish.wake.length > 7) fish.wake.pop();
          fish.lastWake = seconds;
        }

        fish.kick = (fish.kick + dt * (fish.stride * (.7 + .8 * effort) + 22 * burst)) % circle;
        const bend = Math.sin(fish.kick) * length * (.10 + .08 * effort + .20 * burst);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(fish.bearing + Math.sin(fish.kick - .6) * (.075 + .09 * burst));
        ctx.fillStyle = color;
        ctx.globalAlpha = .44 + .18 * effort + .18 * burst;
        ctx.beginPath();
        ctx.moveTo(-length * .08, length * .019);
        ctx.quadraticCurveTo(-length * .24, 0, -length * (.37 + .07 * burst), bend);
        ctx.quadraticCurveTo(-length * .28, bend * .88 + length * .067, -length * .1, length * .06);
        ctx.fill();
        ctx.globalAlpha = .69 + .2 * effort + .10 * Math.sin(fish.kick - 1);
        ctx.drawImage(sprites[Number(fish.silver)], -length / 2, -length / 4, length, length / 2);
        ctx.restore();
      }
    }
    lastTime = seconds;
    oldPhase = phase;
    oldCount = count;
  };
}
