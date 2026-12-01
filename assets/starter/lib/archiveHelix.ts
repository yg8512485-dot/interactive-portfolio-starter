import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, Scene,
  ShaderMaterial, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { archiveFlowerCounts, createArchiveFlowers } from "./archiveFlowers";

const circle = Math.PI * 2;
const pitch = 62 * Math.PI / 180;
const rowSpacing = 0.8;
const rowCount = 44;
const fieldHeight = rowSpacing * rowCount;
const fraction = (number: number) => number - Math.floor(number);
const random = (seed: number) => fraction(Math.sin(seed * 127.13 + 31) * 43758.5453);
const dustPalette = [0x75a76e, 0xb399dd, 0xe4879f, 0xe8a587, 0xddcc76].map((hex) => new Color(hex));
const palette = [0xa6ccff, 0xc3a7ff, 0xe99bd8, 0xf1b292, 0x9ccccf].map((hex) => new Color(hex));

function crystalGeometry() {
  const profile = [
    [0.23, -0.59], [0.47, -0.48], [0.76, -0.33], [0.96, -0.17], [0.98, 0.02],
    [0.76, 0.12], [0.69, 0.25], [0.91, 0.39], [0.94, 0.53], [0.62, 0.62], [0.18, 0.52],
  ].map(([radius, height]) => new Vector2(radius, height));
  const geometry = new LatheGeometry(profile, 22);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const angle = Math.atan2(z, x);
    const shape = 1 + 0.2 * Math.sin(angle * 3 + y * 4) + 0.13 * Math.cos(angle * 5 - y * 5);
    positions.setXYZ(i, x * shape, y + 0.2 * Math.cos(angle * 3 + y * 3), z * shape);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const glassVertex = `
  varying vec3 location;
  varying vec3 surfaceNormal;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    location = view.xyz;
    surfaceNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * view;
  }
`;

const glassFragment = `
  uniform float flow;
  varying vec3 location;
  varying vec3 surfaceNormal;
  void main() {
    vec3 normal = normalize(surfaceNormal);
    vec3 view = normalize(-location);
    vec3 facet = normalize(cross(dFdx(location), dFdy(location)));
    float rim = pow(max(0.0, 1.0 - abs(dot(normal, view))), 2.45);
    float plane = pow(abs(dot(facet, normalize(vec3(-0.76, 0.62, 0.48)))), 4.0);
    float reflection = pow(max(0.0, dot(reflect(-normalize(vec3(-0.53, 0.78, 0.87)), normal), view)), 8.0);
    float film = 0.5 + 0.5 * sin(normal.x * 7.0 + normal.y * 6.0 + location.y * 2.08 + flow * 0.9);
    vec3 spectral = mix(vec3(0.36, 0.57, 0.95), vec3(0.94, 0.53, 0.78), film);
    vec3 color = mix(spectral, vec3(0.9, 0.97, 1.0), min(0.85, reflection * 0.8 + rim * 0.28));
    gl_FragColor = vec4(color, 0.062 + rim * 0.32 + plane * 0.16 + reflection * 0.33);
  }
`;

function createDust() {
  const geometry = new BufferGeometry();
  const count = 5100;
  const positions = new Float32Array(count * 3);
  const hues = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const band = random(i * 7 + 1);
    const height = fieldHeight * (band - 0.5);
    const angle = height * 1.46 + random(i * 7 + 2) * 2.1 + (i % 2) * Math.PI;
    const radius = 0.76 + Math.pow(random(i * 7 + 3), 1.8) * 3.5;
    positions.set([Math.cos(angle) * radius, height, Math.sin(angle) * radius], i * 3);
    const tone = dustPalette[Math.floor(random(i * 7 + 4) * dustPalette.length)];
    hues.set([tone.r, tone.g, tone.b], i * 3);
    const size = random(i * 7 + 5);
    sizes[i] = i % 9 === 0 ? 3 + size * 6 : 0.28 + Math.pow(size, 2.4) * 1.3;
  }
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("tone", new BufferAttribute(hues, 3));
  geometry.setAttribute("scale", new BufferAttribute(sizes, 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { flow: { value: 0 }, pixelRatio: { value: 1 }, extent: { value: fieldHeight } },
    vertexShader: `
      attribute vec3 tone;
      attribute float scale;
      uniform float flow;
      uniform float pixelRatio;
      uniform float extent;
      varying vec3 dustColor;
      varying float dustOpacity;
      varying float haze;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - flow + extent * 0.5, extent) - extent * 0.5;
        float angle = flow * 1.46;
        p.xz = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p.xz;
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        float depth = clamp(0.56 + p.z * 0.14, 0.15, 1.0);
        gl_Position = projectionMatrix * view;
        haze = step(2.5, scale);
        gl_PointSize = clamp(scale * mix(38.0, 78.0, haze) * pixelRatio / -view.z, 0.65, mix(5.8, 52.0, haze));
        dustColor = tone;
        dustOpacity = depth * mix(0.66 + scale * 0.18, 0.102, haze);
      }
    `,
    fragmentShader: `
      varying vec3 dustColor;
      varying float dustOpacity;
      varying float haze;
      void main() {
        float distance = length(gl_PointCoord - 0.5) * 2.0;
        float edge = 1.0 - smoothstep(0.05, 1.0, distance);
        gl_FragColor = vec4(dustColor, mix(edge, edge * edge * edge, haze) * dustOpacity);
      }
    `,
  });
  const particles = new Points(geometry, material);
  particles.frustumCulled = false;
  return particles;
}

export function createArchiveHelix(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) return null;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0, 15);
  const core = new Group();
  const drift = new Group();
  scene.add(core, drift);

  const geometry = crystalGeometry();
  const glass = new ShaderMaterial({
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
    uniforms: { flow: { value: 0 } },
    transparent: true,
    blending: AdditiveBlending,
    side: DoubleSide,
    depthWrite: false,
  });
  const shards = Array.from({ length: rowCount }, (_, row) => {
    const mesh = new Mesh(geometry, glass);
    const size = 0.59 + random(row + 13) * 0.37;
    mesh.scale.set(size * 1.26, 0.66 + random(row + 10) * 0.47, size);
    core.add(mesh);
    return mesh;
  });

  const threads = Array.from({ length: 3 }, (_, strand) => {
    const path = Array.from({ length: 105 }, (_, i) => {
      const y = (i / 104 - 0.5) * (fieldHeight + 4);
      const angle = y * 0.93 + circle * strand / 3;
      const radius = 1.04 + 0.2 * Math.sin(y * 1.12 + strand);
      return new Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle));
    });
    const ribbon = new Mesh(
      new TubeGeometry(new CatmullRomCurve3(path), 240, 0.014 + strand * 0.003, 5, false),
      new MeshBasicMaterial({
        color: palette[strand],
        transparent: true,
        opacity: 0.34,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    core.add(ribbon);
    return ribbon;
  });

  const dust = createDust();
  const flowers = createArchiveFlowers(fieldHeight);
  let axisOffset = 0;
  drift.add(dust, flowers);

  return {
    resize(width: number, height: number) {
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio, width < 700 ? 1.2 : 1.4);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      axisOffset = width >= 1024 ? camera.aspect * 0.39 : 0;
      drift.position.x = axisOffset;
      camera.updateProjectionMatrix();
      dust.material.uniforms.pixelRatio.value = ratio;
      flowers.geometry.instanceCount = width < 720 ? archiveFlowerCounts.compact : archiveFlowerCounts.wide;
    },
    render(position: number, seconds: number) {
      const turn = -position * pitch + seconds * 0.16;
      const travel = position * 1.08;
      core.rotation.y = turn;
      drift.rotation.y = turn;
      core.position.x = axisOffset + Math.sin(turn * 0.43) * 0.16;
      glass.uniforms.flow.value = turn;
      dust.material.uniforms.flow.value = travel + seconds * 0.15;
      flowers.material.uniforms.flow.value = travel + seconds * 0.08;
      flowers.material.uniforms.time.value = seconds;
      shards.forEach((mesh, row) => {
        const level = row * rowSpacing - travel;
        const y = (fraction(level / fieldHeight) - 0.5) * fieldHeight;
        const angle = row * 1.26;
        mesh.position.set(0.28 * Math.cos(angle), y, 0.28 * Math.sin(angle));
        mesh.rotation.set(0.28 * Math.sin(angle), angle + y * 0.13, 0.29 * Math.cos(angle));
      });
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      glass.dispose();
      dust.geometry.dispose();
      dust.material.dispose();
      flowers.geometry.dispose();
      flowers.material.dispose();
      threads.forEach((thread) => { thread.geometry.dispose(); thread.material.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
