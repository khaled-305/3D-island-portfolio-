import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshStandardMaterial, Object3D,
  RedFormat, ShaderMaterial, Vector3,
} from "three";
import { lawn } from "./islandLayout";
import { waterfall } from "./islandWater";
import { firs, villageLights } from "./islandVillage";

// These are the grass, cliff and terracotta swatches in the model's 32-color palette.
// Texture coordinates for each face point at a single swatch, so use local coordinates
// for surface detail. The pattern then stays attached to the miniature as it turns.
function applyIslandFinish(material, surface, { atlas, contact, breeze }) {
  material.customProgramCacheKey = () => "miniature-" + surface;
  material.onBeforeCompile = (shader) => {
    if (surface === "plants") {
      shader.uniforms.breeze = breeze;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float breeze;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          // Keep the base of each stem fixed as waves of wind cross the island.
          vec2 root = instanceMatrix[3].xz;
          float wind = sin(dot(root, vec2(0.8, 0.47)) + breeze * 1.8);
          wind += 0.35 * sin(dot(root, vec2(2.6, 1.7)) + breeze * 3.2);
          transformed.xz += vec2(0.10, 0.24) * position.y * wind;`);
      return;
    }
    shader.uniforms.islandAtlas = { value: atlas };
    shader.uniforms.contact = { value: contact };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 surfacePoint;\nvarying vec3 surfaceNormal;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        surfacePoint = position;
        surfaceNormal = normal;
        #ifdef USE_INSTANCING
          surfacePoint = (instanceMatrix * vec4(position, 1.0)).xyz;
          surfaceNormal = normalize(mat3(instanceMatrix) * normal);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D islandAtlas;
        uniform sampler2D contact;
        varying vec3 surfacePoint;
        varying vec3 surfaceNormal;
        vec3 sampleFinishTile(vec2 coords, vec2 quadrant) {
          // Each material occupies one quadrant. Leave a narrow inset around the image's joins.
          vec2 mirrored = 1.0 - abs(fract(coords * 0.5) * 2.0 - 1.0);
          // Keep overlapping roof tiles upright. The natural surfaces can mirror on both axes.
          if (quadrant.y > 0.0 && quadrant.x == 0.0) mirrored.y = fract(coords.y);
          vec2 localUv = mirrored * 0.482 + 0.009;
          return texture2D(islandAtlas, quadrant + localUv).rgb;
        }
        vec3 verticalPatch(vec2 quadrant, vec2 size) {
          float blend = smoothstep(0.24, 0.77, abs(normalize(surfaceNormal).x));
          return mix(sampleFinishTile(surfacePoint.xy / size, quadrant),
                     sampleFinishTile(surfacePoint.zy / size, quadrant), blend);
        }
        // Side walls, sloping faces and rock tops get independent projections.
        vec3 rockPatch(vec3 p) {
          vec3 n = abs(surfaceNormal);
          n *= n;
          n /= max(0.001, n.x + n.y + n.z);
          return n.x * sampleFinishTile(p.zy, vec2(0.0)) +
                 n.y * sampleFinishTile(p.xz, vec2(0.0)) +
                 n.z * sampleFinishTile(p.xy, vec2(0.0));
        }
        // Wrap the courses of terracotta around each tower. The eaves are
        // almost horizontal, so use radial distance as well as height.
        vec3 tiles(vec3 p) {
          vec2 center = vec2(-0.97, -1.19);
          float repeats = 4.0;
          if (p.x < -17.0) center = vec2(-21.65, 3.72);
          else if (p.z < -15.0) center = vec2(-4.24, -20.82);
          else if (p.z > 13.0) center = vec2(-12.03, 16.94);
          else if (p.x > 16.0) center = vec2(19.2, 4.8);
          else if (p.x < -9.0 && p.y < 5.0) center = vec2(-11.39, 6.88);
          else if (p.z > 2.0 && p.y > 13.3) {
            return sampleFinishTile(vec2(p.z / 5.7, p.y / 4.7), vec2(0.0, 0.5));
          }
          else repeats = p.y < 9.95 ? 10.0 : 4.0;
          vec2 radial = p.xz - center;
          float row = (p.y - length(radial) * 0.57) / 4.9;
          float angle = atan(radial.y, radial.x) / 6.283185;
          vec3 clay = sampleFinishTile(vec2(angle * repeats, row), vec2(0.0, 0.5));
          return clay * (0.84 + 0.22 * sin(34.0 * angle + 1.8 * row));
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float swatch = ${surface === "cliff" ? "6.0" : "floor(vMapUv.x * 32.0)"};
        vec3 albedo = diffuseColor.rgb;
        float strength = 0.0;
        if (swatch == 1.0 || swatch == 19.0) {
          vec2 lawn = surfacePoint.xz;
          albedo = sampleFinishTile(lawn / 6.7, vec2(0.5, 0.5));
          vec3 grass = albedo * vec3(0.91, 1.33, 0.76);
          grass *= 0.88 + 0.22 * sin(lawn.x * 0.76 + sin(lawn.y * 0.67)) * cos(lawn.y);
          diffuseColor.rgb = mix(vec3(0.16, 0.18, 0.045), grass, smoothstep(0.12, 0.73, surfaceNormal.y));
          diffuseColor.rgb *= 1.0 - 0.65 * texture2D(contact, lawn / 64.0 + 0.5).r;
          strength = 0.15;
        } else if (swatch == 0.0) {
          albedo = rockPatch(surfacePoint / 4.0);
          diffuseColor.rgb = mix(vec3(0.22, 0.21, 0.18), albedo * vec3(0.67, 0.83, 1.1), 0.68);
          strength = 0.12;
        } else if (swatch == 6.0) {
          albedo = rockPatch(surfacePoint / vec3(9.5, 7.1, 9.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, albedo * vec3(0.65, 0.81, 1.05), 0.74);
          diffuseColor.rgb *= mix(vec3(0.35, 0.46, 0.62), vec3(1.0), smoothstep(-14.0, -4.0, surfacePoint.y));
          float moss = smoothstep(0.17, 0.85, surfaceNormal.y + albedo.r - 0.30);
          float shelf = smoothstep(-7.0, -2.7, surfacePoint.y) * (1.0 - smoothstep(-2.7, -1.1, surfacePoint.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, albedo * vec3(0.43, 0.83, 0.22), moss * shelf);
          strength = 0.26;
        } else if ((swatch == 7.0 || swatch == 9.0 || (swatch == 12.0 && surfacePoint.y > 18.0)) && surfaceNormal.y > 0.02) {
          albedo = tiles(surfacePoint);
          diffuseColor.rgb = mix(diffuseColor.rgb * 0.6, albedo, 0.91) * vec3(1.20, 0.68, 0.62);
          strength = 0.23;
        } else if (swatch == 7.0 || swatch == 9.0) {
          albedo = verticalPatch(vec2(0.5, 0.0), vec2(2.8));
          diffuseColor.rgb = albedo * vec3(0.42, 0.22, 0.1);
          strength = 0.08;
        } else if (swatch == 2.0 || swatch == 4.0 || swatch == 17.0) {
          albedo = verticalPatch(vec2(0.5, 0.0), vec2(3.0));
          float course = surfacePoint.y * 1.55 + albedo.r * 0.08;
          float wall = abs(surfaceNormal.x) > abs(surfaceNormal.z) ? surfacePoint.z : surfacePoint.x;
          vec2 mortar = abs(fract(vec2(wall * 0.84 + 0.5 * floor(course), course)) - 0.5);
          float edge = smoothstep(0.36, 0.51, max(mortar.x, mortar.y));
          float wash = swatch == 4.0 && surfacePoint.y > 12.0 ? 0.48 : 0.19;
          albedo *= 1.0 - edge * wash;
          diffuseColor.rgb = mix(diffuseColor.rgb, albedo, 0.78);
          diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.25, 2.1, surfacePoint.y));
          if (swatch == 2.0) diffuseColor.rgb *= 1.0 - smoothstep(5.0, 7.3, surfacePoint.y) * 0.44;
          if (swatch == 17.0) diffuseColor.rgb *= vec3(0.70, 0.68, 0.72);
          if (swatch == 4.0 && surfacePoint.z > 4.0 && surfacePoint.y > 19.1) diffuseColor.rgb *= vec3(0.55, 0.31, 0.09);
          strength = 0.14;
        } else if (swatch == 3.0 || swatch == 10.0 || swatch == 11.0 || swatch == 12.0 || swatch == 13.0) {
          vec2 wood = vec2(surfacePoint.y / 8.0, (surfacePoint.z + surfacePoint.x) * 0.34);
          albedo = sampleFinishTile(wood, vec2(0.0));
          diffuseColor.rgb *= vec3(0.80, 0.52, 0.37) * (0.58 + 1.1 * albedo.r);
          strength = 0.045;
        } else if (swatch == 14.0 || swatch == 15.0) {
          vec2 canopy = vec2(surfacePoint.x + surfacePoint.z, surfacePoint.y) / 4.8;
          albedo = sampleFinishTile(canopy, vec2(0.5));
          float sun = clamp(0.27 + 0.22 * (swatch - 14.0) + surfaceNormal.y * 0.24, 0.0, 1.0);
          diffuseColor.rgb = mix(vec3(0.015, 0.055, 0.031), vec3(0.19, 0.27, 0.03), sun) * (0.42 + 2.6 * albedo.r);
          strength = 0.105;
        }
        float relief = dot(albedo, vec3(0.213, 0.715, 0.072));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (swatch == 8.0 || (swatch == 5.0 && surfacePoint.y < 8.0)) {
          totalEmissiveRadiance = vec3(2.8, 0.91, 0.12) * (0.87 + 0.25 * sin(surfacePoint.y * 2.0));
        }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        // Bump the lighting from atlas luminance in screen-space (Mikkelsen surface gradient).
        vec3 tangentY = cross(dFdy(-vViewPosition), normal);
        vec3 tangentX = cross(normal, dFdx(-vViewPosition));
        float determinant = dot(dFdx(-vViewPosition), tangentY) * faceDirection;
        vec3 gradient = sign(determinant) * (dFdx(relief) * tangentY + dFdy(relief) * tangentX);
        normal = normalize(max(abs(determinant), 1e-7) * normal - strength * gradient);`);
  };
}

// Imported GLB vertices split at UV and face boundaries. Average their normals
// only on leaf canopies; masonry and roof edges keep their authored hard creases.
function softenNormals(geometry, canopyOnly, clone = canopyOnly) {
  const { position, normal, uv } = geometry.attributes;
  const grouped = new Map();
  const direction = new Vector3();
  const indices = [];
  for (let i = 0; i < position.count; i += 1) {
    const swatch = uv && Math.floor(uv.getX(i) * 32);
    if (canopyOnly && swatch !== 14 && swatch !== 15) continue;
    // Each axis fits in 16 bits at this precision. One numeric key avoids
    // allocating a string for every vertex as the model first appears.
    const key = Math.round(position.getX(i) * 512) * 2 ** 32
      + Math.round(position.getY(i) * 512) * 2 ** 16 + Math.round(position.getZ(i) * 512);
    if (!grouped.has(key)) grouped.set(key, new Vector3());
    const sum = grouped.get(key);
    sum.add(direction.fromBufferAttribute(normal, i));
    indices.push([i, sum]);
  }
  if (!indices.length) return geometry;
  const result = clone ? geometry.clone() : geometry;
  for (const sum of grouped.values()) sum.normalize();
  for (const [i, sum] of indices) {
    direction.fromBufferAttribute(normal, i).lerp(sum, canopyOnly ? 0.82 : 0.7).normalize();
    result.attributes.normal.setXYZ(i, direction.x, direction.y, direction.z);
  }
  return result;
}

function landscape(geometry) {
  const { position, uv } = geometry.attributes;
  // Level the small patch used for fetch so feet, paws and contact shadows
  // stay together. Set the boulder just beyond the puppy's running path.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    if (x < 14 || x > 24 || z > .1 || z < -11.5) continue;
    const swatch = Math.floor(uv.getX(i) * 32);
    const y = position.getY(i);
    const ground = lawn.y - (z - lawn.z) * lawn.grade;
    if (swatch === 1 && x < 22.2 && Math.abs(ground - y) < .4) {
      position.setY(i, ground);
      geometry.attributes.normal.setXYZ(i, 0, 1, lawn.grade);
    }
    if (swatch === 0 && x > 21.7 && z < -1.7 && z > -4.7) {
      position.setXYZ(i, x + 1, y - .65, z);
    }
  }
  // The mill replaces the vegetable plot. Keep the turf and the bridge.
  const triangles = geometry.index.array;
  let count = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i];
    if (position.getX(a) > 13 && position.getZ(a) > 21 && position.getY(a) > 1.8) {
      const swatch = Math.floor(uv.getX(a) * 32);
      if (swatch !== 19 && swatch !== 10) continue;
    }
    triangles[count++] = a;
    triangles[count++] = triangles[i + 1];
    triangles[count++] = triangles[i + 2];
  }
  geometry.setIndex(new BufferAttribute(triangles.subarray(0, count), 1));
}

function seededRandom(initial) {
  let seed = initial;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Draw a soft contact shadow below masonry, rocks, fence posts and tree trunks.
// Bake it once in island coordinates, so turning the world needs no extra passes.
function contactShadows(geometry) {
  const size = 256;
  const mask = new Uint8Array(size * size);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    if (position.getY(i) > 2.4) continue;
    const swatch = Math.floor(uv.getX(i) * 32);
    if (swatch !== 0 && swatch !== 2 && swatch !== 11 && swatch !== 13 && swatch !== 16) continue;
    const x = Math.round(128 + position.getX(i) * 4);
    const y = Math.round(128 + position.getZ(i) * 4);
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const k = (y + dy) * size + x + dx;
        const amount = Math.max(0, 1 - (dx * dx + dy * dy) / 36);
        mask[k] = Math.max(mask[k], 255 * amount * amount);
      }
    }
  }
  const map = new DataTexture(mask, size, size, RedFormat);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Each tuft or sprig shares one of two meshes. The four petals on a
// sprig are also used for low wildflowers in the meadow and trailing vines.
function plantBatch(leaves) {
  const vertices = [];
  for (let i = 0; i < 4; i++) {
    const angle = i * 2.39996;
    const x = Math.cos(angle), z = Math.sin(angle);
    const height = 0.24 + i * 0.053;
    const width = leaves ? 0.14 : 0.06;
    const edge = (w) => [x * 0.18 + z * w, leaves ? height * 0.62 : 0, z * 0.18 - x * w];
    const left = edge(-width), right = edge(width);
    if (leaves) vertices.push(0, 0, 0, ...right, ...left);
    vertices.push(...left, ...right, x * 0.36, height, z * 0.36);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  const matrices = [], colors = [];
  const plant = new Object3D();
  return {
    add(point, scale, pitch, yaw, color) {
      plant.position.copy(point);
      plant.rotation.set(pitch, yaw, 0, "YXZ");
      plant.scale.setScalar(scale);
      plant.updateMatrix();
      plant.matrix.toArray(matrices, matrices.length);
      color.toArray(colors, colors.length);
    },
    build() {
      const batch = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 1, side: DoubleSide }), matrices.length / 16);
      batch.instanceMatrix.array.set(matrices);
      batch.instanceColor = new InstancedBufferAttribute(new Float32Array(colors), 3);
      batch.receiveShadow = true;
      return batch;
    },
  };
}

function vegetation(island) {
  const random = seededRandom(92);
  const leaves = plantBatch(true), grass = plantBatch(false);
  const shade = new Color("#326637"), sun = new Color("#c6ce38");
  const color = new Color();
  const straw = new Color("#ccbd61");
  const cream = new Color("#fff6e1"), poppy = new Color("#ff6747"), gold = new Color("#ffbf35");
  const matrix = new Matrix4();
  const a = new Vector3(), ab = new Vector3(), ac = new Vector3(), normal = new Vector3();
  const point = new Vector3();
  const rim = new Map();
  const inStream = ({ x, z }) => x > 13 && Math.abs(z + 10.7 + 0.48 * Math.max(0, 21 - x)) < 2.6;

  island.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { index, attributes: { position, uv } } = mesh.geometry;
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i);
      const swatch = Math.floor(uv.getX(first) * 32);
      const canopy = swatch === 14 || swatch === 15;
      if (!canopy && swatch !== 1) continue;
      a.fromBufferAttribute(position, first);
      ab.fromBufferAttribute(position, index.getX(i + 1)).sub(a);
      ac.fromBufferAttribute(position, index.getX(i + 2)).sub(a);
      normal.crossVectors(ab, ac);
      const area = normal.length() * 0.5;
      if (!canopy && a.y > -2 && Math.hypot(a.x, a.z) > 26) rim.set(Math.atan2(a.z, a.x), a.clone());
      if (!canopy && normal.y < area * 1.5) continue;
      for (let j = 0; j < (mesh.isInstancedMesh ? mesh.count : 1); j++) {
        if (mesh.isInstancedMesh) mesh.getMatrixAt(j, matrix);
        const count = Math.floor(area * (canopy ? 3.6 : 1.4) + random());
        for (let k = 0; k < count; k++) {
          const u = Math.sqrt(random()), v = random();
          point.copy(a).addScaledVector(ab, u * (1 - v)).addScaledVector(ac, u * v);
          if (mesh.isInstancedMesh) point.applyMatrix4(matrix);
          const yaw = random() * Math.PI * 2;
          color.lerpColors(shade, sun, random() * 0.78);
          if (canopy) {
            leaves.add(point, 0.76 + random() * 0.85, random() * 2.4, yaw, color);
          } else if (!inStream(point)) {
            grass.add(point, 0.42 + random() * 0.7, 0, yaw, color.lerp(straw, random() * 0.7));
            if (random() < 0.12) {
              point.y += 0.16;
              leaves.add(point, 0.55, 0.55, yaw, random() < 0.55 ? cream : random() < 0.5 ? poppy : gold);
            }
          }
        }
      }
    }
  });

  // Follow the authored 20-sided top rim. Patches hang down past the rock
  // in irregular strands so the grass does not end in a uniform cut edge.
  function ivy(point, scale) {
    if (inStream(point)) return;
    const length = Math.floor(1 + (6 * random() ** 2 + 29 * random() ** 15) * scale);
    for (let k = 0; k < length; k++) {
      color.lerpColors(shade, sun, random() * 0.78);
      leaves.add(point, scale * (1.65 - k / length), 1.3 + random() * 1.85, random() * 6.28, color);
      point.y -= 0.245 * scale;
      point.x += 0.12 * (random() - 0.5);
    }
  }
  const ring = [...rim].sort(([a], [b]) => a - b).map(([, vertex]) => vertex);
  ring.forEach((vertex, i) => {
    for (let s = 0; s < 24; s++) ivy(point.lerpVectors(vertex, ring[(i + 1) % ring.length], s / 24), 1);
  });
  for (const [x, y, z, r] of [[-18.6, -0.47, -21.74, 3.9], [-23.03, 1.6, 13.52, 5], [18.13, 2.23, 26.65, 5]]) {
    for (let i = 0; i < 80; i++) {
      const angle = i * Math.PI / 40;
      ivy(point.set(x + Math.cos(angle) * r, y, z + Math.sin(angle) * r), 0.68);
    }
  }

  // Small banks of flowers grow against the foundations and along the path.
  const flowers = [cream, gold, poppy];
  for (const [x, y, z, radius] of [
    [8.2, 0.55, 2.13, 1.58], [7.9, 0.55, -4.56, 1.68], [6.3, 1.08, 5.02, 1.18],
    [11.85, -0.22, 10.25, 1.14], [12.6, -0.96, 2.85, 1.02],
    [18.6, -0.74, 6.45, 1.08], [8.2, 0.16, -7.65, 1.2], [21.8, -0.28, -6.9, 1.05],
    [22.2, -1.1, 2.7, 1.38], [2.52, 0.69, -20.62, 1.22], [-8.9, 0.32, 14.9, 1.23],
    [15.35, 2.23, 29.45, 1.2], [21.67, 2.23, 25.42, 0.78],
    [18.67, 2.23, 24.7, 0.88], [20.55, 2.23, 28.8, 1.18], [18.1, 2.23, 30.45, 1.05],
  ]) {
    const petals = flowers[Math.floor(random() * flowers.length)];
    for (let i = 0; i < 54; i++) {
      const a = random() * 6.283, radiusXZ = Math.sqrt(random());
      const h = Math.sqrt(1 - radiusXZ * radiusXZ);
      point.set(x + radius * radiusXZ * Math.sin(a), y + h * radius * 0.52, z + radius * radiusXZ * Math.cos(a));
      leaves.add(point, 1.35, random() * 2.15, a, color.lerpColors(shade, sun, random() * 0.5));
      if (random() < 0.38) {
        point.y += 0.41;
        leaves.add(point, 0.56, 0.25, a, random() < 0.18 ? cream : petals);
      }
    }
  }
  // Creeping vines on the timber posts and the balcony balustrade.
  for (const [x, y, z, span] of [[7.45, 7.33, 2.35, 4.9], [7.45, 7.25, -5.16, 4.5], [-0.8, 11.46, 7.87, 1.25]]) {
    for (let i = 0; i < 82; i++) {
      const t = random();
      point.set(x + (random() - 0.5) * (span > 2 ? 0.72 : 3.3), y - t * span, z + 0.21 * Math.sin(t * 12));
      leaves.add(point, 0.93, 1.2 + random(), random() * 6.28, color.lerpColors(shade, sun, random() * 0.58));
    }
  }
  return [leaves.build(), grass.build()];
}

// A single batch for the outcrops, path and stream bed. Leave the foreground
// clear for the animated group and keep the water's lip free of large stones.
function rockGarden(uniforms) {
  const random = seededRandom(64);
  const transform = new Object3D();
  const stones = [];
  const point = new Vector3();
  function stone(position, width, height, depth, tint, tilt = 0) {
    transform.position.copy(position);
    transform.rotation.set(tilt, random() * 0.9, tilt * 1.7, "YXZ");
    transform.scale.set(width, height, depth);
    transform.updateMatrix();
    stones.push({ matrix: transform.matrix.clone(), color: new Color(tint).multiplyScalar(0.65 + random() * 0.46) });
  }
  for (const [y, radius, count] of [[-4.4, 24.8, 48], [-7.7, 21.5, 38], [-10.1, 16, 32], [-12.2, 9.8, 21]]) {
    for (let i = 0; i < count; i++) {
      const angle = (i + random() * 0.8) * 2 * Math.PI / count;
      point.set(radius * Math.cos(angle), y - 1.35 * random(), radius * Math.sin(angle));
      if (point.x > 20 && Math.abs(point.z + 10.6) < 4) continue;
      const size = 1.35 + random() * 2.39;
      stone(point, size * 1.15, size * 0.78, size, "#ae9881", random() * 2.6);
    }
  }
  const footpath = [
    [8.7, 0.55, -1.0], [9.5, -0.03, -0.95], [10.2, -0.5, -0.3],
    [10.65, -0.68, 0.7], [10.55, -0.59, 1.8], [10.3, -0.52, 2.9],
    [10.4, -0.47, 4.0], [10.8, -0.57, 5.1], [11.5, -0.57, 6.2],
    [12, -0.4, 7.4], [12.35, -0.19, 8.5], [12.6, -0.1, 9.7],
    [12.7, -0.1, 10.8], [12.6, -0.16, 12], [12.25, -0.24, 13.1],
    [12.0, -0.26, 14.3], [12.25, -0.42, 15.5], [12.7, -0.54, 16.7],
    [13.2, -0.62, 17.8],
    [16.3, 2.21, 23.1], [17.25, 2.21, 23.68], [18.45, 2.21, 23.82],
    [19.63, 2.21, 24.45], [20.23, 2.21, 25.45], [20.17, 2.21, 26.43],
  ];
  for (const coords of footpath) stone(point.set(...coords), 1.03, 0.21, 0.65, "#f9e3b3");
  const stream = waterfall(uniforms, position => {
    const r = 0.3 + random() * 0.86;
    stone(position, r * 1.23, r * 0.85, r, "#a89170", random());
  });
  // Break up the regular twenty-sided outline without smoothing away the
  // ledges. All the stones reuse this one weathered shape.
  const stoneGeometry = new IcosahedronGeometry(1, 1);
  const vertices = stoneGeometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const { x, y, z } = point.fromBufferAttribute(vertices, i);
    point.multiplyScalar(0.94 + 0.11 * Math.sin(4 * x + 2 * y) * Math.cos(5 * z - 3 * y));
    vertices.setXYZ(i, point.x, point.y, point.z);
  }
  stoneGeometry.computeVertexNormals();
  softenNormals(stoneGeometry, false);
  const outcrops = new InstancedMesh(stoneGeometry, new MeshStandardMaterial({ roughness: 1 }), stones.length);
  stones.forEach(({ matrix, color }, i) => {
    outcrops.setMatrixAt(i, matrix);
    outcrops.setColorAt(i, color);
  });
  outcrops.receiveShadow = outcrops.castShadow = true;
  applyIslandFinish(outcrops.material, "cliff", uniforms);
  return [outcrops, stream];
}

// The original terrain has four separate circular bases. Set the outcrops into
// their measured rims so each island keeps its own silhouette as it rotates.
function sandstoneUndersides() {
  const bases = [
    [-0.03, -0.36, -2.6, 26.1, 12.0],
    [-18.60, -21.74, -0.8, 3.9, 2.6],
    [-23.03, 13.52, 0.96, 4.95, 3.1],
    [18.13, 26.65, 1.54, 4.95, 3.3],
  ];
  const layers = [
    [0, 0.992, "#82794f"], [0.10, 1.0, "#927555"], [0.21, 0.96, "#89745c"],
    [0.27, 0.93, "#a79275"], [0.38, 0.89, "#9a8063"], [0.53, 0.78, "#806b56"],
    [0.60, 0.74, "#9c8a70"], [0.74, 0.60, "#89755f"], [0.88, 0.39, "#8e775f"],
    [1, 0, "#706354"],
  ];
  const coords = [];
  const colors = [];
  for (const [cx, cz, top, radius, depth] of bases) {
    const count = radius > 10 ? 63 : 27;
    const rings = layers.map(([fraction, width]) => Array.from({ length: count }, (_, i) => {
      const angle = i * 2 * Math.PI / count;
      const ridges = Math.sin(angle * 9 + cz) * 0.046 + Math.sin(angle * 17 + cx) * 0.022;
      const eroded = 1 + (ridges + Math.sin(angle * 3 - fraction * 4) * 0.058) * Math.min(1, fraction * 6);
      const horizontal = radius * width * eroded;
      const ledge = 1 + 0.17 * Math.sin(angle * 3 + fraction) + 0.055 * Math.cos(angle * 7 + cz);
      return [cx + horizontal * Math.cos(angle), top - depth * fraction * ledge, cz + horizontal * Math.sin(angle)];
    }));
    for (let ring = 0; ring < rings.length - 1; ring += 1) {
      for (let i = 0; i < count; i += 1) {
        const next = (i + 1) % count;
        const color = new Color(layers[ring][2]);
        color.multiplyScalar(0.87 + 0.16 * Math.cos(i * 1.76 + ring * 2.7));
        const vertices = [rings[ring][i], rings[ring][next], rings[ring+1][i],
          rings[ring][next], rings[ring+1][next], rings[ring+1][i]];
        for (const vertex of vertices) {
          coords.push(...vertex);
          colors.push(color.r, color.g, color.b);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(coords, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  softenNormals(geometry, false);
  const cliff = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  cliff.castShadow = cliff.receiveShadow = true;
  return cliff;
}

// Camera-facing wisps leave the chimney in local space, pick up a crosswind,
// then disperse. One transparent draw, without a texture or per-frame uploads.
function chimneySmoke({ breeze }) {
  const vertices = [];
  for (let i = 0; i < 28; i++) {
    const t = i / 14;
    vertices.push(-1, -1, t, 1, -1, t, -1, 1, t, -1, 1, t, 1, -1, t, 1, 1, t);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { breeze },
    vertexShader: `
      uniform float breeze;
      varying vec2 offset;
      varying float alpha, phase;
      void main() {
        bool mainFlue = position.z < 1.0;
        float size = mainFlue ? 1.0 : 0.61;
        vec3 origin = mainFlue ? vec3(-1.0,18.95,-6.94) : vec3(-21.64,10.24,3.71);
        phase = position.z * 83.0 + breeze;
        float age = fract(position.z + breeze * (mainFlue ? 0.137 : 0.176));
        vec3 drift = vec3(sin(phase * 0.6) * age, age * 10.0,
                          -age * age * 7.1 + sin(age * 8.0 - breeze * 1.3) * age + cos(phase) * age * 0.56);
        vec4 mv = modelViewMatrix * vec4(origin + drift * size, 1.0);
        offset = position.xy;
        mv.xy += offset * (0.59 + age * 2.95) * size;
        alpha = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.08, 1.0, age));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec2 offset;
      varying float alpha, phase;
      void main() {
        vec2 eddy = offset + sin(offset.yx * 6.0 + phase) * 0.073;
        float density = 1.0 - smoothstep(0.0, 0.81, dot(eddy, eddy));
        vec3 tint = mix(vec3(0.72,0.74,0.8), vec3(1.0,0.89,0.73), 0.65 + 0.6 * (eddy.y - eddy.x));
        gl_FragColor = vec4(tint, alpha * density * 0.34);
        #include <colorspace_fragment>
      }`,
  });
  const smoke = new Mesh(geometry, material);
  smoke.frustumCulled = false;
  return smoke;
}

export function detailIsland(scene, atlas) {
  const island = scene.clone(true);
  const terrain = island.getObjectByName("pCube11_rocks1_0");
  const ground = terrain.geometry.clone();
  landscape(ground);
  terrain.geometry = ground;
  const contact = contactShadows(ground);
  const breeze = { value: 0 };
  const uniforms = { atlas, contact, breeze };
  const finish = terrain.material.clone();
  finish.metalness = 0.05;
  finish.roughness = 1;
  finish.emissiveIntensity = 0.12;
  applyIslandFinish(finish, "palette", uniforms);
  const canopyGeometry = [];
  island.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const soft = softenNormals(mesh.geometry, true, mesh !== terrain);
    if (soft !== mesh.geometry) canopyGeometry.push(soft);
    mesh.geometry = soft;
    mesh.material = finish;
    mesh.castShadow = mesh.receiveShadow = true;
  });
  const plants = vegetation(island);
  const cliff = sandstoneUndersides();
  const details = [
    ...plants, firs(seededRandom(25)), cliff, ...rockGarden(uniforms),
    ...villageLights(uniforms), chimneySmoke(uniforms),
  ];
  for (const plant of plants) applyIslandFinish(plant.material, "plants", uniforms);
  applyIslandFinish(cliff.material, "cliff", uniforms);
  island.add(...details);
  return {
    island,
    breeze,
    setDetail(compact) {
      // At phone sizes each cluster is a few pixels across. Keep two
      // petals per sprig and blade pairs, without rebuilding the island.
      const count = compact ? 2 : 4;
      plants[0].geometry.setDrawRange(0, count * 6);
      plants[1].geometry.setDrawRange(0, count * 3);
    },
    dispose() {
      finish.dispose();
      contact.dispose();
      ground.dispose();
      canopyGeometry.forEach(geometry => geometry.dispose());
      island.traverse(mesh => { if (mesh.isInstancedMesh) mesh.dispose(); });
      for (const mesh of details) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
