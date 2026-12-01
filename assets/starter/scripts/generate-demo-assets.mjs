#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const deps = process.env.PORTFOLIO_MEDIA_NODE_MODULES;
const require = createRequire(deps ? resolve(deps, "../package.json") : import.meta.url);
const sharp = require("sharp");
const ffmpeg = process.env.PORTFOLIO_MEDIA_FFMPEG || "ffmpeg";
const Three = await import(pathToFileURL(resolve(dirname(require.resolve("three")), "three.module.js")).href);
const { RoundedBoxGeometry } = await import(pathToFileURL(require.resolve("three/addons/geometries/RoundedBoxGeometry.js")).href);
const { mergeGeometries } = await import(pathToFileURL(require.resolve("three/addons/utils/BufferGeometryUtils.js")).href);

const publicDir = resolve(process.argv[2] || join(here, "..", "public"));
const demo = join(publicDir, "demo");
const images = join(publicDir, "images");
await Promise.all([mkdir(demo, { recursive: true }), mkdir(images, { recursive: true })]);

const palettes = [
  { bg: "#101a27", glow: "#495a78", low: "#1e263b", mid: "#806878", hi: "#efbd99", spark: "#f9dbc1" },
  { bg: "#081a24", glow: "#214f63", low: "#152e3f", mid: "#4a97a9", hi: "#8cd6c6", spark: "#d4f7de" },
  { bg: "#171a19", glow: "#465a52", low: "#2e3d3b", mid: "#839b87", hi: "#c3c6a4", spark: "#ece8c9" },
  { bg: "#211813", glow: "#614633", low: "#39271e", mid: "#b5784f", hi: "#efbd82", spark: "#fbe0aa" },
  { bg: "#1b1326", glow: "#443052", low: "#2c253e", mid: "#947398", hi: "#d99cb3", spark: "#f6d4df" },
  { bg: "#141d31", glow: "#344865", low: "#202c49", mid: "#7e93bc", hi: "#b0c8e5", spark: "#ebeaf4" },
];

const TAU = Math.PI * 2;
const random = (seed) => () => {
  seed = Math.imul(seed, 1664525) + 1013904223 | 0;
  return (seed >>> 0) / 4294967296;
};
const round = (value) => Math.round(value * 10) / 10;
const svg = (width, height, body) => Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' + body + '</svg>',
);
const path = (points) => points.map(([x, y], i) => (i ? "L" : "M") + round(x) + " " + round(y)).join(" ");
const vertices = (count, sample) => Array.from({ length: count }, (_, i) => sample(i / (count - 1), i));

function visual(width, height, subject, palette, seed, options = {}) {
  const rng = random(seed);
  const size = Math.min(width, height);
  const x = width * (options.focus ?? 0.5);
  const y = height * (options.y ?? 0.46);
  const radius = size * (options.scale ?? 0.255);
  const horizon = y + radius * 1.05;
  const edgeWidth = Math.max(0.9, size * 0.0015);
  const dust = Array.from({ length: options.background ? 105 : 88 }, () => {
    const dx = rng() * width;
    const dy = rng() * height;
    const near = Math.max(0.05, 1 - Math.abs(dx - x) / width);
    return '<circle cx="' + round(dx) + '" cy="' + round(dy) + '" r="' + round(0.35 + rng() ** 4 * size * 0.0024)
      + '" fill="' + palette.spark + '" opacity="' + round((0.05 + rng() ** 2 * 0.58) * near) + '"/>';
  }).join("");

  const defs = '<defs>'
    + '<radialGradient id="ambient" cx="' + x / width + '" cy="' + y / height + '" r="0.78"><stop stop-color="' + palette.glow + '"/><stop offset=".55" stop-color="' + palette.bg + '"/><stop offset="1" stop-color="#080b13"/></radialGradient>'
    + '<radialGradient id="bloom"><stop stop-color="' + palette.hi + '" stop-opacity=".46"/><stop offset="1" stop-color="' + palette.mid + '" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="orb" cx=".37" cy=".24" r=".68"><stop stop-color="' + palette.spark + '"/><stop offset=".35" stop-color="' + palette.hi + '"/><stop offset=".83" stop-color="' + palette.mid + '"/><stop offset="1" stop-color="' + palette.low + '"/></radialGradient>'
    + '<linearGradient id="metal" x1=".05" y1="0" x2=".88" y2="1"><stop stop-color="' + palette.spark + '"/><stop offset=".28" stop-color="' + palette.mid + '"/><stop offset=".63" stop-color="' + palette.low + '"/><stop offset="1" stop-color="#10141e"/></linearGradient>'
    + '<linearGradient id="edge" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="' + palette.hi + '" stop-opacity=".16"/><stop offset=".36" stop-color="' + palette.hi + '"/><stop offset=".73" stop-color="' + palette.mid + '"/><stop offset="1" stop-color="' + palette.mid + '" stop-opacity=".13"/></linearGradient>'
    + '<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + palette.low + '" stop-opacity="0"/><stop offset=".62" stop-color="' + palette.bg + '" stop-opacity=".65"/><stop offset="1" stop-color="#090c14"/></linearGradient>'
    + '<radialGradient id="shade"><stop stop-color="#060911" stop-opacity="0"/><stop offset="1" stop-color="#05070c" stop-opacity=".62"/></radialGradient>'
    + '</defs>';

  const floor = '<path d="M0 ' + horizon + 'H' + width + 'V' + height + 'H0Z" fill="url(#floor)" />'
    + Array.from({ length: 14 }, (_, i) => {
      const row = horizon + (height - horizon) * ((i + 1) / 15) ** 1.8;
      return '<path d="M0 ' + round(row) + 'H' + width + '" stroke="' + palette.hi + '" stroke-opacity="' + (i % 4 ? ".045" : ".09") + '" />';
    }).join("")
    + Array.from({ length: 16 }, (_, i) => {
      const target = width * (-0.8 + i * 0.17);
      return '<path d="M' + round(x + (target - x) * 0.075) + ' ' + round(horizon) + 'L' + round(target) + ' ' + height + '" stroke="' + palette.mid + '" stroke-opacity=".15" />';
    }).join("");

  let art = "";
  if (subject === "orbit" || subject === "halo") {
    const layers = subject === "halo" ? 17 : 11;
    art += '<ellipse cx="' + x + '" cy="' + (y + radius * 0.2) + '" rx="' + radius * 1.85 + '" ry="' + radius * 1.45 + '" fill="url(#bloom)" opacity=".52"/>';
    for (let k = 0; k < layers; k++) {
      const rr = radius * (0.58 + k * 0.064);
      const yy = y + rr * 0.28;
      const begin = 0.25 + k * 0.071;
      const pts = vertices(155, (t) => {
        const angle = begin + t * TAU * (0.81 + (k % 3) * 0.045);
        const modulation = 1 + 0.08 * Math.sin(angle * 3 + k * 0.29) + 0.04 * Math.cos(angle * 6.0);
        return [x + rr * Math.cos(angle) * modulation, yy + rr * (0.94 + k * 0.007) * Math.sin(angle) * modulation + rr * 0.31 * Math.cos(angle)];
      });
      art += '<path d="' + path(pts) + '" fill="none" stroke="url(#edge)" stroke-width="' + round(edgeWidth * (k % 4 === 0 ? 3.2 : 1.13)) + '" opacity="' + (k % 4 === 0 ? ".93" : ".62") + '"/>';
      const end = pts.at(-1);
      art += '<circle cx="' + round(end[0]) + '" cy="' + round(end[1]) + '" r="' + edgeWidth * (k % 4 === 0 ? 2.2 : 0.8) + '" fill="' + palette.spark + '" opacity=".83"/>';
    }
    art += '<circle cx="' + (x - radius * 0.08) + '" cy="' + (y + radius * 0.16) + '" r="' + (radius * (subject === "halo" ? 0.22 : 0.36)) + '" fill="url(#orb)" />';
  } else if (subject === "tide" || subject === "ribbons") {
    const tilt = options.background ? 0.15 : 0.26;
    for (let k = 0; k < 32; k++) {
      const baseline = y + (k - 14) * radius * 0.066;
      const pts = vertices(156, (t) => {
        const p = (t - 0.5) * 2;
        const fade = Math.exp(-p * p * 1.68);
        const xx = x + p * width * 0.68 + radius * 0.10 * Math.sin(p * 4.5 + k * 0.15) * fade;
        const yy = baseline - p * height * tilt + (Math.sin(p * 6.2 + k * 0.134) + 0.33 * Math.cos(p * 11.0 - k * 0.19)) * radius * (0.7 + (k % 5) * 0.032) * fade;
        return [xx, yy];
      });
      art += '<path d="' + path(pts) + '" fill="none" stroke="url(#edge)" stroke-width="' + (k % 8 === 0 ? 2.0 : 0.9) + '" opacity="' + (k % 6 === 0 ? '.78' : '.46') + '" />';
    }
    if (!options.background) art += '<circle cx="' + (x - radius * 0.60) + '" cy="' + (y - radius * 0.45) + '" r="' + (radius * 0.14) + '" fill="url(#orb)" opacity=".94"/>';
  } else if (subject === "terrain" || subject === "dunes") {
    art += '<ellipse cx="' + (x + radius * .35) + '" cy="' + (y - radius * .42) + '" rx="' + radius * 1.2 + '" ry="' + radius * 1.1 + '" fill="url(#bloom)" /><circle cx="' + (x + radius * .30) + '" cy="' + (y - radius * .38) + '" r="' + radius * .42 + '" fill="url(#orb)" opacity=".92"/>';
    for (let k = 0; k < 8; k++) {
      const ridge = vertices(78, (t) => {
        const p = (t - 0.5) * 2;
        return [t * width, y + radius * (0.21 + k * 0.25) + radius * (0.21 + k * .052) * (Math.sin(p * (3.15 + k * 0.29) + k * .85) + 0.22 * Math.cos(p * (13 + k) + k * 1.4))];
      });
      const contour = path(ridge);
      art += '<path d="' + contour + 'V' + height + 'H0Z" fill="' + (k % 2 ? palette.bg : palette.low) + '" opacity=".91"/><path d="' + contour + '" fill="none" stroke="url(#edge)" stroke-width="' + (1 + k * 0.15) + '" opacity="' + (0.57 - k * .045) + '"/>';
      if (k > 0) {
        for (let n = 1; n < 4; n++) {
          const echo = path(ridge.map(([px, py], i) => [px, py + n * (4 + k * 0.9) + Math.sin(i * 0.11) * n * 1.6]));
          art += '<path d="' + echo + '" fill="none" stroke="' + palette.hi + '" stroke-width=".8" opacity=".14"/>';
        }
      }
    }
  } else if (subject === "signal" || subject === "spires") {
    const spires = subject === "spires" ? 7 : 5;
    art += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + radius * 1.45 + '" ry="' + radius * 1.1 + '" fill="url(#bloom)" opacity=".76"/>';
    art += '<circle cx="' + (x + radius * 0.07) + '" cy="' + (y - radius * .46) + '" r="' + radius * .61 + '" fill="none" stroke="' + palette.hi + '" stroke-width="' + edgeWidth + '" opacity=".76"/>';
    for (let i = 0; i < spires; i++) {
      const at = (i - (spires - 1) / 2) / spires;
      const sx = x + radius * at * 3.25;
      const spire = radius * (0.72 + (1 - Math.abs(at) * 2) * 0.95 + rng() * .22);
      const sw = radius * (0.14 + rng() * 0.11);
      const ground = horizon + radius * (0.22 * Math.abs(at));
      art += '<path d="' + path([[sx-sw, ground], [sx-sw * .33, ground-spire * .91], [sx+sw *.02, ground-spire], [sx+sw *.62, ground-spire * .89], [sx+sw, ground]]) + 'Z" fill="url(#metal)" stroke="' + palette.mid + '" stroke-width="' + edgeWidth * .8 + '" />'
        + '<path d="' + path([[sx+sw*.02, ground-spire], [sx-sw*.1, ground-spire*.72], [sx+sw*.25, ground]]) + '" fill="none" stroke="' + palette.hi + '" stroke-width="' + edgeWidth + '" opacity=".72"/>';
      if (i % 2 === 0) art += '<circle cx="' + sx + '" cy="' + (ground-spire-radius*.12) + '" r="' + edgeWidth * 2.5 + '" fill="' + palette.spark + '"/>';
    }
  } else if (subject === "bloom" || subject === "kinetic") {
    const phase = options.phase ?? 0;
    art += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + radius * 1.6 + '" ry="' + radius * 1.4 + '" fill="url(#bloom)" opacity=".60"/>';
    for (let i = 0; i < 16; i++) {
      const arm = i / 16 * TAU + phase;
      const rr = (0.64 + i / 35) * radius;
      const points = vertices(78, (t) => {
        const a = arm + t * Math.PI * 2;
        const r = (0.12 + 0.88 * Math.sin(Math.PI * t) ** 1.4) * rr;
        return [x + r * Math.cos(a) + Math.sin(arm) * radius * .25, y + r * Math.sin(a) * 0.84 - Math.cos(arm) * radius * .21];
      });
      art += '<path d="' + path(points) + 'Z" fill="' + (i % 3 ? "none" : "url(#metal)") + '" fill-opacity=".37" stroke="url(#edge)" stroke-width="' + edgeWidth * (i % 4 ? 1 : 2.8) + '" opacity="' + (i % 3 ? ".75" : ".92") + '"/>';
    }
    art += '<circle cx="' + x + '" cy="' + y + '" r="' + radius*.17 + '" fill="url(#orb)" />';
  } else {
    const ax = options.phase ?? 0.2;
    art += '<circle cx="' + (x + radius * .31) + '" cy="' + (y - radius * .39) + '" r="' + radius * .71 + '" fill="url(#orb)" opacity=".92" />';
    for (let k = 0; k < 8; k++) {
      const angle = (k * .29 - .73 + ax);
      const off = (k - 3.5) * radius * .15;
      const pos = (a, b) => [x + off + radius * (Math.cos(angle) * a - Math.sin(angle) * b), y + radius * .22 + radius * (Math.sin(angle) * a + Math.cos(angle) * b)];
      const points = [pos(-1.28, .09), pos(.56, -.45), pos(1.14, -.35), pos(-.72, .22)];
      art += '<path d="' + path(points) + 'Z" fill="url(#metal)" stroke="' + palette.mid + '" stroke-width="' + edgeWidth * .85 + '" opacity=".94"/><path d="' + path(points.slice(0, 3)) + '" fill="none" stroke="url(#edge)" stroke-width="' + edgeWidth * 1.5 + '" />';
    }
  }

  const marks = options.background ? "" : '<g fill="none" stroke="' + palette.mid + '" stroke-opacity=".39"><rect x="' + width * .035 + '" y="' + height * .052 + '" width="' + width * .93 + '" height="' + height * .896 + '" rx="2"/><path d="M' + width * .5 + ' ' + height * .04 + 'v' + size*.019 + 'm0 ' + height*.887 + 'v' + size*.019 + '"/></g>';
  const vignette = '<rect width="' + width + '" height="' + height + '" fill="url(#shade)" opacity=".69"/>';
  return svg(width, height, defs + '<rect width="' + width + '" height="' + height + '" fill="url(#ambient)"/>' + dust + floor + art + vignette + marks);
}

async function texture(input, file, { seed = 13, quality = 82 } = {}) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const grain = random(seed);
  for (let i = 0; i < data.length; i += 3) {
    const value = Math.round((grain() + grain() - 1) * 6);
    for (let j = 0; j < 3; j++) data[i+j] = Math.max(0, Math.min(255, data[i+j] + value));
  }
  const output = sharp(data, { raw: info });
  if (file.endsWith(".jpg")) return output.jpeg({ quality, mozjpeg: true }).toFile(file);
  return output.webp({ quality, effort: 5 }).toFile(file);
}

const numbers = (count) => Array.from({ length: count }, (_, index) => String(index + 1).padStart(2, "0"));
const subject = ["orbit", "tide", "terrain", "signal", "bloom", "planes"];
const tasks = [
  texture(visual(1600, 1000, "ribbons", palettes[0], 4771, { background: true, focus: .76, y:.47, scale:.23 }), join(demo, "hero.webp"), {quality: 83}),
  texture(visual(1200, 630, "orbit", palettes[1], 239, {focus:.56, scale:.29}), join(demo, "social-card.jpg"), {quality: 86}),
  ...numbers(6).map((id, i) => texture(visual(i === 2 ? 800 : 1240, i === 2 ? 1040 : 760, subject[i], palettes[i], 170 + i * 193, {scale: .28}), join(demo, "project-" + id + ".webp"))),
  ...numbers(3).map((id, i) => texture(visual(1180, 700, ["halo", "kinetic", "planes"][i], palettes[0], 806 + i * 154, {focus: .42 + i * .064, scale:.295 + i*.015, phase:i * .17}), join(demo, "frame-" + id + ".webp"))),
  ...numbers(7).map((id, i) => texture(visual(i === 5 ? 1050 : 690, i === 5 ? 690 : 920, ["halo","spires","kinetic","dunes","planes","ribbons","orbit"][i], palettes[(i + 4) % palettes.length], 2390 + i * 213, {focus: .47 + (i % 3) * .026, y:.41 + (i % 2)*.045, scale:.287, phase:i*.22}), join(demo, "life-" + id + ".webp"), {quality: 79})),
];

const robotArt = svg(720, 860, `
  <defs>
    <radialGradient id="aura"><stop stop-color="#8dd7e9" stop-opacity=".3"/><stop offset="1" stop-color="#436080" stop-opacity="0"/></radialGradient>
    <linearGradient id="shell" x1=".06" y1=".02" x2=".91" y2=".92"><stop stop-color="#f2f0e5"/><stop offset=".31" stop-color="#b5c5d0"/><stop offset=".72" stop-color="#627e9c"/><stop offset="1" stop-color="#3b4b68"/></linearGradient>
    <linearGradient id="body" x1=".04" y1=".04" x2=".98" y2=".98"><stop stop-color="#8196ae"/><stop offset=".74" stop-color="#465674"/><stop offset="1" stop-color="#27334b"/></linearGradient>
    <linearGradient id="glass" x1=".14" y1=".01" x2=".78" y2=".88"><stop stop-color="#274754"/><stop offset=".49" stop-color="#172d40"/><stop offset="1" stop-color="#0c182b"/></linearGradient>
    <linearGradient id="eyes" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dcffec"/><stop offset="1" stop-color="#70d9d6"/></linearGradient>
    <radialGradient id="amber" cx=".32" cy=".29"><stop stop-color="#fff3b6"/><stop offset="1" stop-color="#da9964"/></radialGradient>
  </defs>
  <ellipse cx="360" cy="460" rx="345" ry="397" fill="url(#aura)"/>
  <ellipse cx="360" cy="791" rx="203" ry="21" fill="#17202e" opacity=".72"/>
  <path d="M253 558H468V619H253Z" rx="25" fill="#415575" stroke="#728ca9" stroke-width="4"/>
  <path d="M217 619Q229 584 269 583H453Q495 584 505 622L552 734Q557 760 538 773Q528 782 507 782H210Q169 782 176 748Z" fill="url(#body)" stroke="#91a6b9" stroke-width="5"/>
  <path d="M264 624Q269 610 288 610H433Q451 610 458 623L475 705Q478 730 453 735H265Q241 733 244 709Z" fill="url(#shell)" stroke="#b9ccd6" stroke-width="4"/>
  <path d="M298 651H424Q435 652 437 663L443 691Q444 703 430 706H290Q278 706 279 693L284 663Q285 652 298 651Z" fill="url(#glass)" stroke="#374c64" stroke-width="4"/>
  <path d="M311 677H350M364 677H406" stroke="#79d4d2" stroke-width="8" stroke-linecap="round"/>
  <path d="M360 205V116" stroke="#8da8bc" stroke-width="18" stroke-linecap="round"/>
  <circle cx="360" cy="105" r="25" fill="url(#amber)" stroke="#f5cc8d" stroke-width="3"/>
  <path d="M135 335Q115 336 111 357V430Q115 452 135 454H178V334Z" fill="url(#body)" stroke="#86a2b4" stroke-width="4"/>
  <path d="M585 335Q605 336 609 357V430Q605 452 585 454H542V334Z" fill="url(#body)" stroke="#86a2b4" stroke-width="4"/>
  <rect x="133" y="219" width="454" height="340" rx="93" fill="#526b8c" stroke="#547291" stroke-width="5"/>
  <rect x="132" y="197" width="456" height="326" rx="97" fill="url(#shell)" stroke="#c6d9df" stroke-width="5"/>
  <rect x="166" y="255" width="388" height="227" rx="71" fill="#4a6980" stroke="#cadbe0" stroke-width="4"/>
  <rect x="180" y="269" width="360" height="198" rx="56" fill="url(#glass)" stroke="#111d31" stroke-width="5"/>
  <path d="M204 302C249 287 463 283 509 302" fill="none" stroke="#b1dfe0" stroke-opacity=".24" stroke-width="3"/>
  <rect x="242" y="332" width="55" height="46" rx="19" fill="url(#eyes)"/>
  <rect x="423" y="332" width="55" height="46" rx="19" fill="url(#eyes)"/>
  <path d="M335 417Q360 429 385 417" fill="none" stroke="#83e1d8" stroke-width="7" stroke-linecap="round"/>
  <path d="M230 232Q360 209 490 232" fill="none" stroke="#f1f1e1" stroke-opacity=".71" stroke-width="3" stroke-linecap="round"/>
`);
tasks.push(sharp(robotArt).webp({ quality: 88, alphaQuality: 88, effort: 5 }).toFile(join(demo, "avatar.webp")));

const waterW = 1440;
const waterH = 816;
const depth = random(6328);
let stones = "";
for (let row = 0; row < 12; row++) {
  const cy = waterH * (-0.12 + row * 0.106);
  const spread = 88 + row * 9;
  for (let col = -1; col < 17; col++) {
    const cx = col * spread + (row % 2) * spread * 0.48 + (depth() - 0.5) * 53;
    const py = cy + (depth() - 0.5) * 64;
    const r = (0.77 + depth() * 0.55) * (28 + row * 4.4);
    const shape = vertices(10, (t) => {
      const a = t * TAU;
      const rr = (0.66 + depth() * 0.32) * r;
      return [cx + rr * Math.cos(a), py + rr * Math.sin(a) * (0.51 + row * 0.036)];
    });
    const tint = ["#28434a", "#344e50", "#203a42", "#3b514f", "#504e4a"][(row + col + 18) % 5];
    stones += '<path d="' + path(shape) + 'Z" fill="' + tint + '" fill-opacity="' + (0.39 + depth()*0.34) + '" stroke="#527477" stroke-opacity=".18" stroke-width="1.1"/>';
    stones += '<path d="' + path(shape.slice(5, 9).map(([px, yy]) => [px * .88 + cx * .12, yy * .76 + py * .24 - 3])) + '" fill="none" stroke="#9cb6ae" stroke-opacity=".11" stroke-width="2.3"/>';
  }
}
const rockBed = svg(waterW, waterH, `
  <defs>
    <radialGradient id="water" cx=".58" cy=".43"><stop stop-color="#476d70"/><stop offset=".49" stop-color="#24474f"/><stop offset="1" stop-color="#091722"/></radialGradient>
    <radialGradient id="ink" cx=".56" cy=".32" r=".67"><stop stop-color="#0a2532" stop-opacity="0"/><stop offset="1" stop-color="#07101a" stop-opacity=".72"/></radialGradient>
  </defs>
  <rect width="${waterW}" height="${waterH}" fill="url(#water)"/>
  ${stones}
  <rect width="${waterW}" height="${waterH}" fill="url(#ink)"/>
`);
tasks.push(texture(rockBed, join(images, "passage-deep-water.webp"), {quality:78, seed:990}));

const light = Buffer.alloc(waterW * waterH * 3);
for (let y = 0; y < waterH; y++) {
  const v = y / waterH;
  for (let x = 0; x < waterW; x++) {
    const u = x / waterW;
    const warp = Math.sin(u * 12.6 + v * 5.7) * 0.68 + Math.sin(v * 9.7 - u * 8.2) * 0.36;
    const a = Math.sin(u * (24 + v * 6.4) + v * 33.2 + warp * 3.5);
    const b = Math.sin(v * 41.6 - u * 22.9 + warp * 2.5);
    const c = Math.sin(u * 33.5 + v * 35.2 - warp * 2.1);
    const border = Math.min(Math.abs(a), Math.abs(b * .72 + c * .55));
    const edge = Math.exp(-border * border * 105) * 0.86 + Math.exp(-border * border * 12) * 0.14;
    const gain = Math.max(0, 1 - 0.89 * ((u - .54) ** 2 + (v - .32) ** 2)) * (.43 + .57 * Math.sin(1.3 + warp + u * 12) ** 2);
    const k = (y * waterW + x) * 3;
    light[k] = 101 * edge * gain;
    light[k + 1] = 166 * edge * gain;
    light[k + 2] = 169 * edge * gain;
  }
}
tasks.push(sharp(light, { raw: { width: waterW, height: waterH, channels: 3 } }).webp({quality: 80, effort: 5}).toFile(join(images, "passage-reflections.webp")));

const atlas = svg(256, 64, [0, 1, 2, 3].map((tile) => {
  const t = tile * 64;
  const blooms = [[16 + tile * 1.2, 23], [31, 11 + tile * 1.1], [47.7 - tile * .93, 27 - tile * 1.4]];
  return '<g transform="translate(' + t + ' 0)">' + blooms.map(([x, y], i) => {
    let petals = "";
    for (let petal = 0; petal < 6; petal++) {
      const petalAngle = petal * 60 + tile * 12 + i * 6;
      petals += '<ellipse cx="' + x + '" cy="' + (y - 4) + '" rx="2.8" ry="4.5" fill="' + (i % 2 ? "#f7d5a7" : "#c9dbdd") + '" opacity=".9" transform="rotate(' + petalAngle + ' ' + x + ' ' + y + ')"/>';
    }
    return '<path d="M' + (32 + (i-1)*4) + ' 63Q' + (x + (i-1)*4) + ' 45 ' + x + ' ' + y + '" stroke="#85a489" stroke-width="1.6" fill="none"/><path d="M' + (x + (i-1)*3) + ' 47q-9 -10 -12 -6q4 7 12 6Z" fill="#809880" opacity=".78"/>' + petals + '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#d9a668"/>';
  }).join("") + '</g>';
}).join(""));
tasks.push(sharp(atlas).webp({ lossless: true }).toFile(join(images, "water-flower-atlas.webp")));

await Promise.all(tasks);
console.log("Generated 18 artwork stills, the avatar, and the three water plates.");

const robotColors = [
  [185, 211, 217], // enamel
  [40, 70, 85], // face display
  [147, 240, 222], // display lights
  [93, 127, 151], // anodized trim
  [55, 72, 107], // mechanical housing
  [242, 175, 106], // signal lamp
];
const tileSize = 16;
const paintWidth = tileSize * robotColors.length;
const paint = Buffer.alloc(paintWidth * tileSize * 3);
for (let y = 0; y < tileSize; y++) {
  for (let x = 0; x < paintWidth; x++) {
    const color = robotColors[Math.floor(x / tileSize)];
    const strength = 0.91 + 0.11 * (1 - y / (tileSize - 1)) + 0.018 * Math.sin(x * 1.31 + y * 2.49);
    for (let channel = 0; channel < 3; channel++) {
      paint[(y * paintWidth + x) * 3 + channel] = Math.min(255, color[channel] * strength);
    }
  }
}

function flatTexture(rgb) {
  return sharp(Buffer.from([...rgb,...rgb,...rgb,...rgb]), { raw: { width: 2, height: 2, channels: 3 } }).png().toBuffer();
}

const [albedo, normal, roughMetal] = await Promise.all([
  sharp(paint, { raw: { width: paintWidth, height: tileSize, channels: 3 } }).png().toBuffer(),
  flatTexture([128,128,255]),
  flatTexture([255,136,87]),
]);

const components = [];
function part(geometry, color, center, rotation = [0, 0, 0]) {
  const mesh = geometry.index ? geometry.toNonIndexed() : geometry;
  if (geometry.index) geometry.dispose();
  mesh.rotateX(rotation[0]);
  mesh.rotateY(rotation[1]);
  mesh.rotateZ(rotation[2]);
  mesh.translate(...center);
  const uv = mesh.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    const s = (color * tileSize + 3 + uv.getX(i) * 10) / paintWidth;
    const t = (2 + uv.getY(i) * 12) / tileSize;
    uv.setXY(i, s, t);
  }
  components.push(mesh);
}

const box = (size, rounding, color, center, rotation) => part(new RoundedBoxGeometry(...size, 2, rounding), color, center, rotation);
const rod = (top, base, height, color, center, rotation) => part(new Three.CylinderGeometry(top, base, height, 12, 1), color, center, rotation);
const sphere = (radius, color, center) => part(new Three.SphereGeometry(radius, 16, 10), color, center);
const turn = [0, 0, Math.PI / 2];

box([1.12,.83,.56],.17,4,[0,-.48,-.07]);
box([.86,.65,.18],.10,0,[0,-.44,.23]);
box([.47,.22,.047],.065,1,[0,-.40,.33]);
for (const side of [-1,1]) {
  box([.15,.031,.036],.014,2,[.095*side,-.405,.36]);
  box([.31,.36,.45],.11,3,[.57*side,-.42,-.055],[0,0,side*.09]);
  rod(.16,.16,.11,3,[.667*side,.45,.005],turn);
  rod(.106,.11,.137,4,[.712*side,.45,.005],turn);
}
rod(.225,.255,.225,3,[0,-.035,-.03]);
rod(.192,.19,.034,4,[0,-.01,-.03]);
box([1.29,.82,.65],.18,0,[0,.46,-.065]);
box([1.12,.60,.20],.13,3,[0,.47,.265]);
box([1.04,.53,.125],.12,1,[0,.47,.348]);
for (const side of [-1,1]) {
  box([.19,.109,.045],.033,2,[.235*side,.52,.414]);
}
for (let i = -2; i <= 2; i++) {
  box([.035,.029,.026],.011,2,[i*.036,.352 + (i*i)*.005,.412]);
}
rod(.035,.046,.207,3,[0,.966,-.09]);
sphere(.094,5,[0,1.094,-.09]);

const robot = mergeGeometries(components);
for (const mesh of components) mesh.dispose();
robot.computeBoundingBox();

function makeGlb(geometry, sourceImages) {
  const chunks = [];
  const views = [];
  let offset = 0;
  function insert(buffer, target) {
    const view = { buffer: 0, byteOffset: offset, byteLength: buffer.length };
    if (target) view.target = target;
    views.push(view);
    chunks.push(buffer);
    offset += buffer.length;
    const pad = (4 - offset % 4) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      offset += pad;
    }
    return views.length - 1;
  }
  const accessors = ["position", "normal", "uv"].map((name) => {
    const { array, count, itemSize } = geometry.getAttribute(name);
    const bufferView = insert(Buffer.from(array.buffer, array.byteOffset, array.byteLength), 34962);
    const accessor = { bufferView, componentType: 5126, count, type: "VEC" + itemSize };
    if (name === "position") {
      accessor.min = geometry.boundingBox.min.toArray();
      accessor.max = geometry.boundingBox.max.toArray();
    }
    return accessor;
  });
  const embeddedImages = sourceImages.map(bytes => ({ bufferView: insert(bytes), mimeType: "image/png" }));

  const document = {
    asset: { version: "2.0", generator: "Procedural portfolio demo asset generator" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: "Signal Robot", mesh: 0 }],
    meshes: [{ name: "Signal Robot", primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, material: 0 }] }],
    materials: [{
      name: "Palette, Satin Surface",
      pbrMetallicRoughness: {
        baseColorTexture: { index: 0 },
        roughnessFactor: 1,
        metallicFactor: 1,
        metallicRoughnessTexture: { index: 2 },
      },
      normalTexture: { index: 1, scale: 1 },
    }],
    images: embeddedImages,
    samplers: [{ magFilter: 9729, minFilter: 9729, wrapS: 33071, wrapT: 33071 }],
    textures: embeddedImages.map((_, source) => ({ sampler: 0, source })),
    accessors,
    bufferViews: views,
    buffers: [{ byteLength: offset }],
  };

  const json = Buffer.from(JSON.stringify(document));
  const jsonChunk = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
  const binChunk = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + jsonChunk.length + binChunk.length, 8);
  function chunkHeader(data, name) {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(data.length);
    header.write(name, 4);
    return header;
  }
  return Buffer.concat([header, chunkHeader(jsonChunk, "JSON"), jsonChunk, chunkHeader(binChunk, "BIN\0"), binChunk]);
}

await writeFile(join(demo, "robot.glb"), makeGlb(robot, [albedo, normal, roughMetal]));
console.log("Generated the single-mesh robot with three embedded textures.");

const reelInputs = ["01", "02", "05"];
const reelFilters = reelInputs.map((_, i) => {
  const motion = i % 2 ? "1.18-on*0.0019" : "1.07+on*0.00165";
  const hx = i === 1 ? "iw/2-iw/zoom/2+12*sin(on/16)" : "iw/2-iw/zoom/2";
  return "[" + i + ":v]scale=1440:-2,zoompan=z='" + motion + "':x='" + hx + "':y='ih/2-ih/zoom/2':d=58:s=768x432:fps=24"
    + ",setsar=1,format=yuv420p,fade=t=in:st=0:d=0.17,fade=t=out:st=2.23:d=0.17[v" + i + "]";
}).join(";") + ";[v0][v1][v2]concat=n=3:v=1:a=0[out]";
const encoding = spawnSync(ffmpeg, [
  "-v", "error", "-nostdin", "-y",
  ...reelInputs.flatMap(id => ["-i", join(demo, "project-" + id + ".webp")]),
  "-filter_complex_threads", "2", "-filter_complex", reelFilters, "-map", "[out]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-movflags", "+faststart",
  join(demo, "reel.mp4"),
], { encoding: "utf8" });
if (encoding.error || encoding.status !== 0) throw new Error(encoding.error?.message || encoding.stderr);
console.log("Generated the silent 768×432 H.264 motion reel.");
