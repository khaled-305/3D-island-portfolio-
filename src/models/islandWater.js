import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute,
  MathUtils, Mesh, ShaderMaterial, Vector3,
} from "three";

// Travel time runs from negative values in the stream to zero at the lip.
// The falling sheet, its separate jets and the airborne spray share a clock.
export function waterfall({ breeze }, placeStone) {
  const lip = new Vector3(24.45, -0.28, -10.7);
  const outward = new Vector3(0.92, 0, -0.392);
  const rim = new Vector3(-outward.z, 0, outward.x);
  const speed = 2.95, gravity = 18, halfWidth = 2.36;
  const channel = new CatmullRomCurve3([
    [9, 1.36, -18], [11, 1.98, -16.7], [13, 1.9, -15.4], [16, 1.35, -14.5],
    [18, 1.04, -12.6], [21, 0.36, -11.45], [22.9, -0.06, -10.42],
  ].map(p => new Vector3(...p)).concat(lip));
  const coords = [], uvs = [], kinds = [], indices = [];
  const point = new Vector3(), across = new Vector3();
  let seed = 97;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  function vertex(x, time, kind, stride = 0) {
    const i = kinds.length;
    coords.push(point.x, point.y, point.z);
    uvs.push(x, time);
    kinds.push(kind);
    if (stride) indices.push(i - 1, i, i - stride, i - stride, i - stride - 1, i - 1);
  }

  // Smooth the bank direction over several samples at tight bends.
  const count = 40;
  const stream = channel.getSpacedPoints(count);
  const duration = channel.getLength() / speed;
  const columns = 25;
  stream.forEach((p, i) => {
    const progress = i / count;
    const lipWeight = MathUtils.smoothstep(progress, 0.72, 1);
    const bank = 1.68 + 0.14 * Math.sin(i * 0.38);
    const width = MathUtils.lerp(bank, halfWidth, lipWeight) * (0.4 + 0.6 * MathUtils.smoothstep(i, 0, 5));
    const up = stream[Math.max(i - 5, 0)], down = stream[Math.min(i + 5, count)];
    across.set(up.z - down.z, 0, down.x - up.x).normalize().lerp(rim, lipWeight).normalize();
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        point.copy(p).addScaledVector(across, side * (width + 0.05));
        point.y -= 0.22;
        placeStone(point);
      }
    }
    for (let j = 0; j < columns; j++) {
      const u = 2 * j / (columns - 1) - 1;
      point.copy(p).addScaledVector(across, u * width);
      point.y -= u * u * (0.42 - 0.3 * lipWeight);
      vertex(u, (progress - 1) * duration, 0, i && j ? columns : 0);
    }
  });
  // A spring between the boulders conceals the upstream end of the channel.
  for (const offset of [-0.78, 0, 0.78]) {
    point.copy(stream[0]).addScaledVector(rim, offset);
    point.y += 0.45;
    placeStone(point);
  }

  // Ballistic arcs separate as they leave the uneven stone shelf. Sample in
  // equal time steps, so a patch of foam naturally stretches as it speeds up.
  function cascade(center, width, launchSpeed, drift, main) {
    const steps = main ? 32 : 22, stride = main ? columns : 5;
    for (let i = main ? 1 : 0; i <= steps; i++) {
      const t = 1.34 * i / steps;
      for (let j = 0; j < stride; j++) {
        const x = 2 * j / (stride - 1) - 1;
        const u = center + width * x;
        const v = launchSpeed + 0.18 * Math.sin(12 * u) - 0.65 * u * u;
        point.copy(lip).addScaledVector(outward, t * v)
          .addScaledVector(rim, halfWidth * u + t * (drift + 0.27 * u));
        point.y -= 0.12 * u * u + 0.52 * t + gravity * t * t / 2;
        vertex(x, t, main ? 0 : 1 + center * 0.5, j && (main || i) ? stride : 0);
      }
    }
  }
  cascade(0, 1, speed, 0, true);
  for (const lane of [-0.84, -0.46, -0.14, 0.48, 0.84]) {
    cascade(lane, 0.07 + random() * 0.12, speed + 0.45 + random(), lane * 0.52, false);
  }

  // Particle quads follow the same depth test as the falls. The fractional
  // part of kind stores the launch phase for each droplet or puff of mist.
  for (let i = 0; i < 260; i++) {
    const phase = (i < 216 ? 2 : 3) + random();
    point.copy(lip).addScaledVector(rim, (2 * random() - 1) * halfWidth);
    vertex(-1, -1, phase);
    vertex(1, -1, phase);
    vertex(-1, 1, phase);
    vertex(1, 1, phase, 2);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(coords, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("kind", new Float32BufferAttribute(kinds, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { breeze, gravity: { value: gravity } },
    vertexShader: `
      uniform float breeze, gravity;
      attribute float kind;
      varying vec4 stream;
      varying float opacity;
      varying vec2 light;
      void main() {
        vec3 p = position;
        vec4 view;
        opacity = 1.0;
        if (kind < 2.0) {
          float flight = smoothstep(-0.08, 0.6, uv.y);
          float lane = kind > 0.5 ? (kind - 1.0) * 2.0 + uv.x * 0.12 : uv.x;
          float ripple = (uv.y - breeze) * 11.0 + lane * 6.0;
          p.y += 0.042 * sin(ripple) * (1.0 - flight);
          p.xz += flight * vec2(0.15 * sin(ripple), 0.1 * cos(ripple * 0.6));
          view = modelViewMatrix * vec4(p, 1.0);
          // Sky reflection grows at grazing angles; the warm key light stays
          // in world space as the visitor turns the miniature.
          vec3 n = normalize(-normalMatrix * normal);
          light.x = pow(max(0.0, 1.0 - abs(dot(n, normalize(-view.xyz)))), 3.0);
          vec3 sun = (viewMatrix * vec4(-0.734, 0.625, 0.266, 0.0)).xyz;
          light.y = max(0.0, dot(n, sun));
        } else {
          light = vec2(0.0);
          vec3 seed = fract(kind * vec3(32.71, 51.67, 79.06));
          float t = 1.42 * fract(kind + breeze * (0.65 + seed.x * 0.12));
          float side = (p.z + 10.7) * 0.64;
          vec3 velocity = vec3(2.2 + seed.y * 2.4, seed.z * 2.4 - 0.85, side + seed.x * 3.6 - 2.9);
          p += t * velocity;
          p.y -= 0.5 * gravity * t * t;
          velocity.y -= gravity * t;
          view = modelViewMatrix * vec4(p, 1.0);
          if (kind < 3.0) {
            vec2 axis = normalize((modelViewMatrix * vec4(velocity, 0.0)).xy);
            float radius = 0.034 + seed.z * 0.075;
            view.xy += radius * (vec2(-axis.y, axis.x) * uv.x + axis * uv.y * (1.0 + t * 3.8));
            opacity = smoothstep(0.0, 0.1, t);
          } else {
            view.xy += uv * (0.25 + t * t * 1.9);
            opacity = 0.28 * smoothstep(0.12, 0.86, t);
          }
        }
        stream = vec4(uv, max(0.0, -p.y - 0.28), kind);
        gl_Position = projectionMatrix * view;
        opacity *= smoothstep(-0.995, -0.82, gl_Position.y / gl_Position.w);
      }`,
    fragmentShader: `
      uniform float breeze;
      varying vec4 stream;
      varying float opacity;
      varying vec2 light;
      float hash(vec2 p) {
        vec3 p3 = fract(p.xyx * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float noiseAt(vec2 p) {
        vec2 cell = floor(p), f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
        return mix(mix(hash(cell), hash(cell + vec2(1,0)), f.x),
                   mix(hash(cell + vec2(0,1)), hash(cell + vec2(1,1)), f.x), f.y);
      }
      void main() {
        float x = stream.x, t = stream.y, drop = stream.z;
        float alpha = opacity;
        vec3 color = vec3(0.93, 0.98, 0.99);
        if (stream.w >= 2.0) {
          float r = max(0.0, 1.0 - dot(stream.xy, stream.xy));
          alpha *= r * r * (1.0 - smoothstep(8.0, 14.5, drop));
        } else {
          float fall = smoothstep(-0.28, 0.25, t);
          float flow = t - breeze + stream.w * 3.1;
          float lane = stream.w > 0.5 ? x * 0.16 + stream.w * 2.0 : x;
          // Domain distortion bends the current around pools of slower water.
          float swell = noiseAt(vec2(lane * 2.6, flow * 3.7));
          vec2 uv = vec2(lane + 0.14 * (swell - 0.5), flow + 0.055 * swell);
          float wave = noiseAt(uv * vec2(6.5, 5.8));
          float strands = noiseAt(uv * vec2(15.0, 9.5) + wave * 0.78);
          float spray = noiseAt(uv * vec2(31.0, 19.0) + strands);
          float aeration = wave * 0.42 + strands * 0.43 + spray * 0.15;
          float edge = abs(x) + fall * max(strands - 0.4, 0.0) * (0.16 + drop * 0.03);
          float foam = smoothstep(0.56, 0.83, aeration + 0.06 * fall + 0.075 * edge);
          float shine = smoothstep(0.68, 0.87, wave * 0.3 + spray * 0.7);
          vec3 water = mix(vec3(0.005, 0.10, 0.12), vec3(0.021, 0.42, 0.48), swell + 0.15 * fall);
          water = mix(water, vec3(0.32, 0.64, 0.82), light.x * 0.54);
          color = mix(water, color, foam) * (0.65 + 0.36 * light.y);
          color += vec3(1.0, 0.74, 0.42) * shine * (0.26 + 0.72 * light.y);
          float shade = 0.54 + 0.3 * smoothstep(-3.5, 0.0, t) + 0.16 * fall;
          color *= shade * (1.0 - 0.4 * edge * (1.0 - fall));
          alpha *= 1.0 - smoothstep(0.84 - 0.18 * fall, 1.0, edge);
          alpha *= 1.0 - smoothstep(5.0, 14.6, drop + 3.2 * (1.0 - foam));
          if (stream.w > 0.5) {
            alpha *= smoothstep(0.0, 0.3, t) * smoothstep(0.33, 0.76, aeration);
            color = mix(color, vec3(0.94, 1.0, 1.0), 0.72);
          }
        }
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }`,
  });
  material.forceSinglePass = true;
  return new Mesh(geometry, material);
}
