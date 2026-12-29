import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const red = "#ff3114", cream = "#fff1cc", brass = "#f8af41", steel = "#283039";
const up = new Vector3(0, 1, 0);

// Loft rings along the fuselage, wings and rudder. Each pair of rings can
// have its own paint color, so the stripes don't need any extra meshes.
function loft(profile, point, paint, sides = 16) {
  const vertices = [], triangles = [], colors = [];
  const color = new Color();
  profile.forEach((ring, i) => {
    for (let j = 0; j < sides; ++j) {
      const angle = j * Math.PI * 2 / sides;
      vertices.push(...point(ring, Math.cos(angle), Math.sin(angle)));
      if (!i) continue;
      const a = (i - 1) * sides + j, b = (i - 1) * sides + (j + 1) % sides;
      triangles.push(a, a + sides, b, b, a + sides, b + sides);
      color.set(paint(ring, j));
      for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
    }
  });
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  shape.setIndex(triangles);
  shape.computeVertexNormals();
  const surface = shape.toNonIndexed();
  surface.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return surface;
}

function wing(x, y, span, chord) {
  const half = [[0, 1], [.7, 1], [.78, 1], [.91, .96], [.97, .76], [1, .25], [1.002, .01]];
  const profile = [...half.slice(1).reverse().map(([s, r]) => [-s, r]), ...half];
  return loft(profile, ([s, r], cos, sin) => [
    x - chord * r * cos,
    y + (.102 + .026 * cos) * r * sin,
    span * s,
  ], ([s]) => s === -.7 || s === .78 ? cream : red);
}

function airframe() {
  const parts = [];
  function add(shape, paint) {
    const part = shape.toNonIndexed();
    const color = new Color(paint);
    const colors = new Float32Array(part.attributes.position.array.length);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    part.setAttribute("color", new Float32BufferAttribute(colors, 3));
    part.deleteAttribute("uv");
    parts.push(part);
  }
  const oval = (paint, center, size) => add(new SphereGeometry(1, 10, 6).scale(...size).translate(...center), paint);
  function brace(a, b, width) {
    const from = new Vector3(...a), to = new Vector3(...b);
    const axis = to.clone().sub(from);
    const center = from.lerp(to, .5);
    const rod = new CylinderGeometry(width, width, axis.length(), 8)
      .applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.normalize()));
    add(rod.translate(center.x, center.y, center.z), steel);
  }

  parts.push(loft([
    [-2.6, .01, .12], [-2.53, .09, .11], [-2.22, .14, .08],
    [-1.56, .22, .05], [-1.31, .255, .04, cream], [-.45, .386, .02],
    [.35, .46], [1.21, .5], [1.36, .5, 0, cream], [1.67, .50],
    [1.77, .48], [1.87, .40], [1.87, .35, 0, brass],
    [1.82, .32, 0, steel], [1.82, .001, 0, "#101014"],
  ], ([x, r, y = 0], cos, sin) => [x, y + r * sin, r * cos],
  ([, , , color], j) => color || (j === 0 || j === 11 ? cream : red), 24));

  // Main wings, tailplane and fin.
  parts.push(wing(.62, 1.11, 2.96, .57), wing(.33, -.28, 2.8, .54));
  oval(red, [-2.15, .1, 0], [.56, .055, 1.05]);
  parts.push(loft([
    [.09, -2.08, .55], [.4, -2.15, .45], [.55, -2.2, .39],
    [.7, -2.25, .31], [.79, -2.3, .22], [.84, -2.32, .01],
  ], ([y, x, r], cos, sin) => [x + r * cos, y, .069 * r * sin / .45],
  ([y]) => y === .7 ? cream : red));

  // Open cockpit and aviator.
  oval("#914224", [-.34, .37, 0], [.45, .102, .275]);
  oval("#231821", [-.34, .4, 0], [.375, .115, .226]);
  oval("#56271a", [-.47, .59, 0], [.21, .218, .195]);
  oval("#ce9151", [-.34, .59, 0], [.138, .149, .169]);
  oval(brass, [-.28, .634, 0], [.115, .086, .20]);
  oval("#2c4b5d", [-.258, .64, 0], [.119, .069, .196]);

  for (const side of [-1, 1]) {
    const tip = 2.26 * side;
    for (const offset of [-.29, .29]) {
      brace([.35 + offset, -.25, tip], [.62 + offset, 1.11, tip], .037);
      brace([.64 + offset, .28, .29 * side], [.74 + offset, 1.11, .67 * side], .03);
    }
    // Cross-bracing and brass caps on the outer wing struts.
    brace([.44, -.26, tip], [.58, 1.1, .72 * side], .012);
    brace([.44, -.26, .39 * side], [.58, 1.1, tip], .012);
    for (const offset of [-.29, .29]) oval(brass, [.62 + offset, 1.06, tip], [.067, .09, .067]);
    for (let vent = 0; vent < 3; vent++) {
      oval("#501814", [.76 + vent * .155, .216, side * .432], [.038, .072, .048]);
    }
    const wheel = .64 * side;
    brace([.21, -.38, .23 * side], [1, -.97, wheel], .045);
    brace([1.29, -.33, .23 * side], [1, -.97, wheel], .045);
    add(new TorusGeometry(.205, .08, 8, 20).translate(1, -.97, wheel), "#1d1c22");
    oval(brass, [1, -.97, wheel], [.172, .172, .072]);
    oval(steel, [1, -.97, wheel + .06 * side], [.076, .076, .035]);
  }
  brace([1, -.97, -.65], [1, -.97, .65], .041);
  brace([-2.15, .03, 0], [-2.34, -.22, 0], .038);
  oval(steel, [-2.34, -.22, 0], [.09, .09, .055]);
  oval(brass, [1.98, 0, 0], [.225, .205, .205]);
  return mergeGeometries(parts);
}

export function Plane({ active }) {
  const geometry = useMemo(airframe, []);
  const propeller = useRef();
  const time = useRef(0);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (active) time.current += Math.min(.08, delta);
    propeller.current.rotation.x = time.current * 43;
  });

  return (
    <group>
      <mesh geometry={geometry}>
        <meshPhongMaterial vertexColors specular="#62534c" shininess={42} />
      </mesh>
      <mesh rotation-y={Math.PI / 2} position={[1.985, 0, 0]}>
        <ringGeometry args={[.16, 1.05, 32]} />
        <meshBasicMaterial color="#3e2921" side={DoubleSide} transparent opacity={.14} depthWrite={false} />
      </mesh>
      <mesh scale={[.052, 1.05, .109]} ref={propeller} position={[1.98, 0, 0]}>
        <sphereGeometry args={[1, 14, 8]} />
        <meshPhongMaterial color="#512c1d" transparent opacity={.48} depthWrite={false} />
      </mesh>
    </group>
  );
}
