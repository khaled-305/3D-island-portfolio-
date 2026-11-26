import {
  BufferGeometry, Color, DoubleSide, DodecahedronGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  Object3D, Vector3,
} from "three";

// These are the grass, cliff and terracotta swatches in the model's 32-color palette.
// Texture coordinates for each face point at a single swatch, so use local coordinates
// for surface detail. The pattern then stays attached to the miniature as it turns.
function applyIslandFinish(material, atlas, reveal, surface) {
  material.customProgramCacheKey = () => "miniature-" + surface;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.reveal = reveal;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float reveal;")
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        // Stable pixel coverage prevents double-darkening where roof, leaves and rock overlap.
        float threshold = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (reveal < 1.0 && reveal <= threshold) discard;`);
    if (surface === "plants") return;
    shader.uniforms.islandAtlas = { value: atlas };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 surfacePoint;\nvarying vec3 surfaceNormal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nsurfacePoint = position;\nsurfaceNormal = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D islandAtlas;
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
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float swatch = ${surface === "cliff" ? "6.0" : "floor(vMapUv.x * 32.0)"};
        vec3 albedo = diffuseColor.rgb;
        float strength = 0.0;
        if (swatch == 1.0) {
          albedo = sampleFinishTile(surfacePoint.xz / 5.6, vec2(0.5, 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.38, 0.50, 0.22), albedo, 0.70);
          diffuseColor.rgb *= mix(0.70, 1.0, smoothstep(0.12, 0.73, surfaceNormal.y));
          strength = 0.12;
        } else if (swatch == 6.0) {
          albedo = verticalPatch(vec2(0.0), vec2(8.5, 5.3));
          diffuseColor.rgb = mix(diffuseColor.rgb, albedo, 0.72);
          strength = 0.20;
        } else if ((swatch == 7.0 || swatch == 9.0) && surfaceNormal.y > 0.02) {
          albedo = verticalPatch(vec2(0.0, 0.5), vec2(7.2, 5.2));
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.98, 0.70, 0.55), albedo, 0.75);
          strength = 0.14;
        } else if (swatch == 2.0 || swatch == 4.0) {
          albedo = verticalPatch(vec2(0.5, 0.0), vec2(4.2));
          diffuseColor.rgb = mix(diffuseColor.rgb, albedo, 0.45);
          strength = 0.065;
        } else if (swatch == 14.0 || swatch == 15.0) {
          float variation = sin(dot(surfacePoint, vec3(0.7, 1.3, 0.21))) * 0.11;
          diffuseColor.rgb = mix(vec3(0.058, 0.108, 0.026), vec3(0.20, 0.27, 0.063),
            0.27 + variation + 0.33 * (swatch - 14.0));
        }
        float relief = dot(albedo, vec3(0.213, 0.715, 0.072));`)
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
function softenNormals(geometry, canopyOnly) {
  const { position, normal, uv } = geometry.attributes;
  const grouped = new Map();
  const direction = new Vector3();
  const indices = [];
  for (let i = 0; i < position.count; i += 1) {
    const swatch = uv && Math.floor(uv.getX(i) * 32);
    if (canopyOnly && swatch !== 14 && swatch !== 15) continue;
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map(value => Math.round(value * 512)).join(",");
    if (!grouped.has(key)) grouped.set(key, new Vector3());
    const sum = grouped.get(key);
    sum.add(direction.fromBufferAttribute(normal, i));
    indices.push([i, sum]);
  }
  if (!indices.length) return geometry;
  const result = canopyOnly ? geometry.clone() : geometry;
  for (const sum of grouped.values()) sum.normalize();
  for (const [i, sum] of indices) {
    direction.fromBufferAttribute(normal, i).lerp(sum, canopyOnly ? 0.82 : 0.7).normalize();
    result.attributes.normal.setXYZ(i, direction.x, direction.y, direction.z);
  }
  return result;
}

function seededRandom(initial) {
  let seed = initial;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function foliageClusters(island) {
  const placements = [];
  const shade = new Color("#536943");
  const sun = new Color("#89965a");
  const matrix = new Matrix4();
  const point = new Vector3();
  const random = seededRandom(29);
  const transform = new Object3D();

  island.traverse((mesh) => {
    if (!mesh.isInstancedMesh || !/tree[12]_0/.test(mesh.name)) return;
    mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox;
    const center = bounds.getCenter(new Vector3());
    const radii = bounds.getSize(new Vector3()).multiplyScalar(0.42);
    for (let instance = 0; instance < mesh.count; instance += 1) {
      mesh.getMatrixAt(instance, matrix);
      for (let cluster = 0; cluster < 20; cluster += 1) {
        const azimuth = random() * Math.PI * 2;
        const y = random() * 2 - 1;
        const radius = Math.sqrt(1 - y * y);
        point.set(radius * Math.cos(azimuth), y, radius * Math.sin(azimuth)).multiply(radii).add(center);
        transform.position.copy(point);
        transform.rotation.set(random(), azimuth, random());
        transform.scale.copy(radii).multiplyScalar(0.24 + random() * 0.22);
        transform.updateMatrix();
        placements.push({
          matrix: matrix.clone().multiply(transform.matrix),
          color: new Color().lerpColors(shade, sun, random()),
        });
      }
    }
  });
  const leaves = new InstancedMesh(
    new DodecahedronGeometry(1),
    new MeshStandardMaterial({ roughness: 0.94 }),
    placements.length,
  );
  placements.forEach(({ matrix: placement, color }, i) => {
    leaves.setMatrixAt(i, placement);
    leaves.setColorAt(i, color);
  });
  leaves.castShadow = leaves.receiveShadow = true;
  return leaves;
}

function meadowTufts(ground) {
  const geometry = ground.geometry;
  const { position, uv } = geometry.attributes;
  const { index } = geometry;
  const a = new Vector3(), ab = new Vector3(), ac = new Vector3(), normal = new Vector3();
  const random = seededRandom(92);
  const matrices = [];
  const transform = new Object3D();
  for (let i = 0; i < index.count; i += 3) {
    const first = index.getX(i);
    if (Math.floor(uv.getX(first) * 32) !== 1) continue;
    a.fromBufferAttribute(position, first);
    ab.fromBufferAttribute(position, index.getX(i + 1)).sub(a);
    ac.fromBufferAttribute(position, index.getX(i + 2)).sub(a);
    normal.crossVectors(ab, ac);
    const area = normal.length() * 0.5;
    if (normal.y < area * 1.5) continue;
    const count = Math.floor(area * 0.76 + random());
    for (let k = 0; k < count; k += 1) {
      const u = Math.sqrt(random()), v = random();
      transform.position.copy(a).addScaledVector(ab, u * (1 - v)).addScaledVector(ac, u * v);
      transform.rotation.y = random() * 2 * Math.PI;
      transform.scale.setScalar(0.42 + random() * 0.82);
      transform.updateMatrix();
      matrices.push(transform.matrix.clone());
    }
  }
  const blades = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = i * 2.39996, x = Math.cos(angle), z = Math.sin(angle);
    const width = 0.055, height = 0.20 + 0.23 * random();
    blades.push(x * 0.11 + z * width, 0, z * 0.11 - x * width,
      x * 0.11 - z * width, 0, z * 0.11 + x * width, x * 0.23, height, z * 0.23);
  }
  const grass = new BufferGeometry();
  grass.setAttribute("position", new Float32BufferAttribute(blades, 3));
  grass.computeVertexNormals();
  const tufts = new InstancedMesh(grass, new MeshStandardMaterial({ roughness: 1, side: DoubleSide }), matrices.length);
  const shade = new Color("#6a773a"), sun = new Color("#b7ac61"), color = new Color();
  matrices.forEach((matrix, i) => {
    tufts.setMatrixAt(i, matrix);
    tufts.setColorAt(i, color.lerpColors(shade, sun, random()));
  });
  tufts.receiveShadow = true;
  return tufts;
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

export function detailIsland(scene, atlas, reveal) {
  const island = scene.clone(true);
  const source = island.getObjectByName("pCube11_rocks1_0").material;
  const finish = source.clone();
  finish.metalness = 0.05;
  finish.roughness = 1;
  finish.emissiveIntensity = 0.12;
  applyIslandFinish(finish, atlas, reveal, "palette");
  const canopyGeometry = [];
  island.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const soft = softenNormals(mesh.geometry, true);
    if (soft !== mesh.geometry) canopyGeometry.push(soft);
    mesh.geometry = soft;
    mesh.material = finish;
    mesh.castShadow = mesh.receiveShadow = true;
  });
  const leaves = foliageClusters(island);
  const cliff = sandstoneUndersides();
  const meadow = meadowTufts(island.getObjectByName("pCube11_rocks1_0"));
  applyIslandFinish(leaves.material, atlas, reveal, "plants");
  applyIslandFinish(meadow.material, atlas, reveal, "plants");
  applyIslandFinish(cliff.material, atlas, reveal, "cliff");
  island.add(leaves, cliff, meadow);
  return {
    island,
    dispose() {
      finish.dispose();
      canopyGeometry.forEach(geometry => geometry.dispose());
      island.traverse(mesh => { if (mesh.isInstancedMesh) mesh.dispose(); });
      for (const mesh of [leaves, cliff, meadow]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
