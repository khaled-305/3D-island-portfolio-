import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh,
  Mesh, MeshStandardMaterial, Object3D, ShaderMaterial,
} from "three";

const TAU = Math.PI * 2;

// A shared evergreen silhouette with staggered whorls of bent branches.
// The tips catch the sun while lower needles stay dark inside the crown.
export function firs(random) {
  const placements = [
    [-14.2, -1.1, 11.2, 17.4], [-9.3, -1.2, 11.6, 12], [-7, -1.4, 23.4, 10.5],
    [2.4, -1.3, 21.5, 13.6], [6.1, -1.3, 19.9, 8.5], [-18, -1.5, 1.1, 13],
    [-18, -1.3, -12.1, 16.3], [-14.2, -1.3, -15.6, 12.7], [-11, -1.1, -21.6, 15.2],
    [-8, -0.9, -22.8, 9.4], [3.8, -0.8, -22.7, 5.5], [16, 2.1, 30.6, 5.95],
  ];
  const coords = [], colors = [];
  const bark = new Color("#623d2d"), shade = new Color("#123b31"), light = new Color("#82a048");
  const base = new Color(), tip = new Color();
  const vertex = (p, c) => { coords.push(...p); colors.push(c.r, c.g, c.b); };
  const ring = (angle, y, radius) => [radius * Math.sin(angle), y, radius * Math.cos(angle)];
  for (let i = 0; i < 8; i++) {
    vertex(ring(i * TAU / 8, 0, 0.019), bark);
    vertex(ring((i + 1) * TAU / 8, 0, 0.019), bark);
    vertex([0, 0.96, 0], bark);
  }
  for (let tier = 0; tier < 16; tier++) {
    const t = tier / 16, y = 0.30 + 0.71 * t;
    const count = 13 - Math.floor(8 * t);
    for (let i = 0; i < count; i++) {
      const angle = (i + 0.36 * random()) * TAU / count + tier * 2.4;
      const length = (1 - t) ** 0.75 * (0.155 + 0.10 * random());
      const down = length * (0.54 + random() * 0.32);
      base.lerpColors(shade, light, (0.04 + t * 0.25) * random());
      tip.lerpColors(shade, light, 0.25 + 0.38 * random() + 0.26 * t);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const inset = 0.21 * j;
          vertex(ring(angle, y - down * inset, length * inset), base);
          vertex(ring(angle + side * (0.64 - 0.17 * j), y - down * (inset + 0.65), length * (inset + 0.54)), base);
          vertex(ring(angle + side * 0.025, y - down * (inset + 0.42), length * (inset + 0.67)), tip);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(coords, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({ side: DoubleSide, roughness: 1, vertexColors: true });
  const trees = new InstancedMesh(geometry, material, placements.length);
  const pose = new Object3D();
  placements.forEach(([x, y, z, size], i) => {
    pose.position.set(x, y, z);
    pose.scale.set(size * (0.81 + random() * 0.32), size, size);
    pose.rotation.set((random() - 0.5) * 0.12, random() * TAU, (random() - 0.5) * 0.095);
    pose.updateMatrix();
    trees.setMatrixAt(i, pose.matrix);
  });
  trees.castShadow = trees.receiveShadow = true;
  return trees;
}

// The light sources and their haloes are batched separately. The opaque
// lanterns write depth and the translucent glow follows them around the island.
export function villageLights({ breeze }) {
  const coords = [], colors = [], centers = [], corners = [];
  const bronze = new Color("#73492d"), brass = new Color("#cca158"), glass = new Color(4, 1.3, 0.12);
  function lathe(x, y, z, r1, r2, height, color, dx = 0, dz = 0) {
    for (let i = 0; i < 6; i++) {
      const a = TAU * i / 6, b = TAU * (i + 1) / 6;
      const point = (angle, r, h) => {
        coords.push(x + Math.cos(angle) * r + (h ? dx : 0), y + h, z + Math.sin(angle) * r + (h ? dz : 0));
        colors.push(color.r, color.g, color.b);
      };
      point(a, r1, 0); point(a, r2, height); point(b, r1, 0);
      point(b, r1, 0); point(a, r2, height); point(b, r2, height);
    }
  }
  // The small garden bridge rises with the planks. The rope sags between
  // the carved posts at either end of the crossing.
  for (const [x1, z1, x2, z2] of [[11.96,18.65,14.86,22.95], [13.76,17.54,16.33,21.86]]) {
    const dx = (x2 - x1) / 10, dz = (z2 - z1) / 10;
    lathe(x1, -0.88, z1, 0.14, 0.12, 2.45, bronze);
    lathe(x2, 2.09, z2, 0.14, 0.12, 2.47, bronze);
    const height = t => 1.19 + t * 0.305 - 0.39 * Math.sin(t * Math.PI / 10);
    for (let i = 0; i < 10; i++) {
      lathe(x1 + i * dx, height(i), z1 + i * dz, 0.15, 0.15, height(i + 1) - height(i), brass, dx, dz);
    }
  }
  function glow(x, y, z, radius) {
    for (const [u, v] of [[-1,-1], [1,-1], [-1,1], [-1,1], [1,-1], [1,1]]) {
      centers.push(x, y, z);
      corners.push(u, v, radius);
    }
  }
  // Front door, bridge piers, the cottage garden and the side tower.
  for (const [x, y, z, post] of [
    [8.38, 4.03, 1.54, 0], [8.38, 4.03, -4.04, 0],
    [13.76, 1.97, 17.54, 0], [16.33, 6.35, 21.86, 2.0], [14.75, 4.7, 12.3, 5.25],
    [13.22, 2.69, -4.2, 2.9], [10.2, 3.65, -10.6, 3.35], [1, 5.25, -22.5, 6.15],
  ]) {
    if (post) lathe(x, y - post, z, 0.12, 0.09, post - 0.36, bronze);
    lathe(x, y - 0.5, z, 0.11, 0.37, 0.16, brass);
    lathe(x, y - 0.34, z, 0.23, 0.30, 0.67, glass);
    lathe(x, y + 0.33, z, 0.42, 0.06, 0.35, bronze);
    lathe(x, y + 0.68, z, 0.08, 0.02, 0.19, brass);
    glow(x, y, z, 1.8);
  }
  // The glass itself is part of the authored model.
  for (const pane of [
    [5.4, 4.56, -7.9], [4.98, 4.56, 5.82], [-5, 4.56, 5.99], [-9.05, 4.56, -1.16],
    [-4.86, 4.56, -8.66], [-1.13, 10.5, -9.21], [-0.65, 16.07, 5.84],
    [-23.58, 2.71, 5.51], [-10.65, 4.15, 19.88], [-1.19, 5.31, -20.73],
    [19.24, 3.07, 4.86], [-11.4, 3.63, 6.85],
  ]) glow(...pane, 2.5);
  // The bridge lanterns anchor a sagging cord. Fold the fabric along its
  // length and let only the free ends catch the same gusts as the meadow.
  const cord = t => [16.33 - 1.58 * t, 7.04 - 1.65 * t - 5.6 * t * (1 - t), 21.86 - 9.56 * t];
  for (let i = 0; i < 24; i++) {
    const [x, y, z] = cord(i / 24);
    const [endX, endY, endZ] = cord((i + 1) / 24);
    lathe(x, y, z, .047, .047, endY - y, bronze, endX - x, endZ - z);
  }
  const loose = new Array(coords.length / 3).fill(0);
  const flags = ["#ff5132", "#ffd05a", "#fff2c9", "#21c6bf"];
  for (let i = 1; i <= 8; i++) {
    const fabric = new Color(flags[(i - 1) % flags.length]);
    const point = (side, h) => {
      const [x, y, z] = cord(i / 9 + side * (1 - h) * .046);
      coords.push(x + h * .31, y - h * 1.22, z - h * .21);
      colors.push(fabric.r, fabric.g, fabric.b);
      loose.push(h);
    };
    for (let j = 0; j < 3; j++) {
      const top = j / 3, end = (j + 1) / 3;
      point(-1, top); point(-1, end); point(1, top);
      if (j < 2) { point(-1, end); point(1, end); point(1, top); }
    }
  }
  const lamps = new BufferGeometry();
  lamps.setAttribute("loose", new Float32BufferAttribute(loose, 1));
  lamps.setAttribute("position", new Float32BufferAttribute(coords, 3));
  lamps.setAttribute("color", new Float32BufferAttribute(colors, 3));
  lamps.computeVertexNormals();
  const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.58, side: DoubleSide });
  metal.onBeforeCompile = shader => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float breeze;\nattribute float loose;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        float gust = sin(4.2 * breeze - position.z - 2.4 * loose);
        transformed.x += loose * (.35 * gust + .12 * sin(breeze * 7.5 + position.z));
        transformed.y += loose * .15 * (1.0 + gust);
        transformed.z -= loose * .19 * gust;`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if (vColor.r > 2.0) totalEmissiveRadiance = vColor;`);
  };
  const planes = new BufferGeometry();
  planes.setAttribute("position", new Float32BufferAttribute(centers, 3));
  planes.setAttribute("corner", new Float32BufferAttribute(corners, 3));
  const glowMaterial = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { breeze },
    vertexShader: `
      attribute vec3 corner;
      varying vec2 offset;
      varying float heat;
      uniform float breeze;
      void main() {
        offset = corner.xy;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        mv.xy += corner.xy * corner.z;
        mv.z += 0.46;
        heat = (corner.z > 2.0 ? 0.28 : 0.63) + 0.04 * sin(position.x + breeze * 4.3);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec2 offset;
      varying float heat;
      void main() {
        float halo = max(0.0, 1.0 - length(offset));
        gl_FragColor = vec4(1.0, 0.46, 0.08, heat * halo * halo);
      }`,
  });
  return [new Mesh(lamps, metal), new Mesh(planes, glowMaterial)];
}
