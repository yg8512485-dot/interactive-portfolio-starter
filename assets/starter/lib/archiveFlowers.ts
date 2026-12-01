import {
  Color, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3,
} from "three";

const turn = Math.PI * 2;
const bloomColors = [0xe289ab, 0xa78bd9, 0xe8ac80, 0xe2c96a, 0xf0d1c1].map((hex) => new Color(hex));
const shades = {
  stem: new Color(0x405e39),
  leaf: new Color(0x6a9a52),
  petal: new Color(0xffffff),
  fold: new Color(0x997782),
  heart: new Color(0xe3ba63),
};
const random = (seed: number) => {
  const value = Math.sin(seed * 34.83 + 16) * 43758.5453;
  return value - Math.floor(value);
};

function flowerGeometry() {
  const positions: number[] = [];
  const colors: number[] = [];
  const petals: number[] = [];
  const triangle = (a: Vector3, b: Vector3, c: Vector3, tones: [Color, Color, Color], blossom = 0) => {
    positions.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    for (const tone of tones) colors.push(tone.r, tone.g, tone.b);
    petals.push(blossom, blossom, blossom);
  };

  for (const [stem, tip] of [
    [new Vector3(-0.045, -0.34, 0), new Vector3(-0.17, 0.11, 0.02)],
    [new Vector3(0.025, -0.36, -0.025), new Vector3(0.02, 0.27, -0.02)],
    [new Vector3(0.06, -0.33, 0.01), new Vector3(0.19, 0.03, 0.035)],
  ]) {
    const baseA = stem.clone().add(new Vector3(-0.013, 0, 0));
    const baseB = stem.clone().add(new Vector3(0.013, 0, 0));
    const topA = tip.clone().add(new Vector3(-0.008, 0, 0));
    const topB = tip.clone().add(new Vector3(0.008, 0, 0));
    triangle(baseA, baseB, topA, [shades.stem, shades.stem, shades.leaf]);
    triangle(topA, topB, baseB, [shades.leaf, shades.leaf, shades.stem]);

    for (const side of [-1, 1]) {
      const root = stem.clone().lerp(tip, side === -1 ? 0.35 : 0.52);
      const leafTip = root.clone().add(new Vector3(side * 0.16, 0.115, -0.015));
      const crease = root.clone().lerp(leafTip, 0.53).add(new Vector3(0, 0, 0.037));
      const outer = crease.clone().add(new Vector3(-side * 0.022, 0.051, -0.032));
      const inner = crease.clone().add(new Vector3(side * 0.027, -0.043, -0.03));
      triangle(root, outer, crease, [shades.stem, shades.leaf, shades.leaf]);
      triangle(crease, outer, leafTip, [shades.leaf, shades.leaf, shades.stem]);
      triangle(root, crease, inner, [shades.stem, shades.leaf, shades.stem]);
      triangle(crease, leafTip, inner, [shades.leaf, shades.stem, shades.stem]);
    }

    const radius = 0.105 + tip.y * 0.13;
    const center = tip.clone().add(new Vector3(0, 0, 0.019));
    const polar = (angle: number, length: number, relief: number) =>
      tip.clone().add(new Vector3(Math.cos(angle) * length, Math.sin(angle) * length, relief));
    const bloomCenter = tip.clone().add(new Vector3(0, 0, 0.04));
    for (let i = 0; i < 5; i++) {
      const angle = i * turn / 5 + tip.x * 3;
      const a = polar(angle - 0.41, radius * 0.66, 0.018);
      const b = polar(angle - 0.22, radius, 0.045);
      const c = polar(angle + 0.2, radius * 0.96, 0.06);
      const d = polar(angle + 0.41, radius * 0.66, 0.029);
      const ridge = polar(angle, radius * 0.55, 0.038);
      triangle(center, a, ridge, [shades.fold, shades.petal, shades.petal], 1);
      triangle(ridge, a, b, [shades.petal, shades.fold, shades.petal], 1);
      triangle(ridge, b, c, [shades.petal, shades.petal, shades.petal], 1);
      triangle(ridge, c, d, [shades.petal, shades.petal, shades.fold], 1);
      triangle(ridge, d, center, [shades.petal, shades.fold, shades.fold], 1);
      triangle(bloomCenter, polar(angle, radius * 0.24, 0.03),
        polar(angle + turn / 5, radius * 0.24, 0.03), [shades.heart, shades.heart, shades.heart]);
    }
  }

  const result = new InstancedBufferGeometry();
  result.setAttribute("position", new Float32BufferAttribute(positions, 3));
  result.setAttribute("plantTone", new Float32BufferAttribute(colors, 3));
  result.setAttribute("blossom", new Float32BufferAttribute(petals, 1));
  return result;
}

export const archiveFlowerCounts = { wide: 960, compact: 510 };

export function createArchiveFlowers(fieldHeight: number) {
  const capacity = archiveFlowerCounts.wide;
  const geometry = flowerGeometry();
  const clusters = new Float32Array(capacity * 4);
  const tones = new Float32Array(capacity * 3);
  for (let i = 0; i < capacity; i++) {
    const height = (random(i * 7 + 1) - 0.5) * fieldHeight;
    const strand = (i % 3) * turn / 3;
    const angle = height * 0.83 + strand + (random(i * 7 + 2) - 0.5) * 0.92;
    const radius = 1.22 + Math.pow(random(i * 7 + 3), 1.88) * 3.6;
    const scale = 0.065 + Math.pow(random(i * 7 + 4), 2.3) * 0.39;
    clusters.set([height, angle, radius, scale], i * 4);
    const tone = bloomColors[Math.floor(random(i * 7 + 5) * bloomColors.length)];
    tones.set([tone.r, tone.g, tone.b], i * 3);
  }
  geometry.setAttribute("cluster", new InstancedBufferAttribute(clusters, 4));
  geometry.setAttribute("bloomTone", new InstancedBufferAttribute(tones, 3));
  geometry.instanceCount = capacity;
  const material = new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { flow: { value: 0 }, time: { value: 0 }, extent: { value: fieldHeight } },
    vertexShader: `
      attribute vec4 cluster;
      attribute vec3 bloomTone;
      attribute vec3 plantTone;
      attribute float blossom;
      uniform float flow;
      uniform float time;
      uniform float extent;
      varying vec3 tone;
      varying float visibility;
      mat2 spin(float angle) {
        return mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
      }
      void main() {
        float height = mod(cluster.x - flow + extent * 0.5, extent) - extent * 0.5;
        float air = sin(time * 0.75 + cluster.y * 3.8);
        float angle = cluster.y + flow * 0.58 + air * 0.09;
        float radius = cluster.z + sin(height * 1.4 + cluster.y) * 0.21;
        vec3 plant = position * cluster.w;
        plant.xy = spin(0.45 * sin(cluster.y * 4.7) + air * 0.22) * plant.xy;
        plant.xz = spin(angle * 1.36) * plant.xz;
        plant += vec3(cos(angle) * radius, height + air * 0.11, sin(angle) * radius);
        vec4 view = modelViewMatrix * vec4(plant, 1.0);
        gl_Position = projectionMatrix * view;
        tone = mix(plantTone, plantTone * bloomTone, blossom);
        float near = clamp((20.0 + view.z) / 9.0, 0.22, 1.0);
        visibility = near * mix(0.58, 0.94, blossom);
      }
    `,
    fragmentShader: `
      varying vec3 tone;
      varying float visibility;
      void main() {
        gl_FragColor = vec4(tone, visibility);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
