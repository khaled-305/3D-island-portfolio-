import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from "three";

const TAU = Math.PI * 2;
const oak = "#79422a", dark = "#45251c", copper = "#bc602d", brass = "#ffca66";
const linen = new Color(1.72, 1.45, .94), red = "#ed3524";
const hubHeight = 8.4;

// Bake the mill, lit panes and moving sails into three independent meshes.
function surfaces() {
  const points = [], colors = [];
  const tint = new Color();
  function face(color, a, b, c, d) {
    tint.set(color);
    points.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) colors.push(tint.r, tint.g, tint.b);
  }
  function finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  return { face, finish };
}

function tower() {
  const body = surfaces(), glass = surfaces();
  const segments = 20;
  // Place boards and windows on any face of the tapering wall.
  function point(angle, radius, y, offset = 0) {
    return [radius * Math.sin(angle) + offset * Math.cos(angle), y,
      radius * Math.cos(angle) - offset * Math.sin(angle)];
  }
  function band(y0, y1, r0, r1, palette, offset = 0) {
    for (let i = 0; i < segments; i++) {
      const a = (i + offset) * TAU / segments, b = a + TAU / segments;
      body.face(palette[i % palette.length], point(a, r0, y0), point(b, r0, y0),
        point(b, r1, y1), point(a, r1, y1));
    }
  }
  // Stagger the stone courses and use warm white limewash above the footings.
  for (let i = 0; i < 5; i++) {
    const y = i * .34 - .24, r = 2.26 - i * .04;
    band(y, y + .34, r, r - .04, ["#927767", "#b7a287", "#9c856d", "#c7ad89"], i * .5);
  }
  band(1.46, 5.8, 2.02, 1.57, ["#f6e2bb", "#f3deba", "#ebd5b2"]);
  band(5.8, 8.58, 1.57, 1.37, ["#dbad76", "#ebcca0"]);
  for (const [y, r] of [[1.4, 2.09], [5.44, 1.72], [7.67, 1.56], [8.43, 1.68]]) {
    band(y, y + .18, r, r - .02, [oak, dark]);
  }
  for (let i = 0; i < 8; i++) {
    const angle = (i + .5) * TAU / 8;
    body.face(oak, point(angle, 2.06, 1.48, -.09), point(angle, 2.06, 1.48, .09),
      point(angle, 1.41, 8.48, .08), point(angle, 1.41, 8.48, -.08));
  }

  for (let i = 0; i < 4; i++) {
    const side = i * TAU / 4;
    const corner = (x, y, depth) => point(side, 2.22 - y * .105 + depth, y, x);
    const panel = (mesh, color, x, y, w, h, depth) => {
      mesh.face(color, corner(x, y, depth), corner(x + w, y, depth),
        corner(x + w, y + h, depth), corner(x, y + h, depth));
    };
    const frame = (halfWidth, y, top, depth) => {
      panel(body, dark, -halfWidth, y, 2 * halfWidth, top - y, depth);
      for (const x of [-halfWidth, halfWidth]) {
        body.face(oak, corner(x, y, depth), corner(x, y, -.22),
          corner(x, top, -.22), corner(x, top, depth));
      }
      body.face(copper, corner(-halfWidth, top, depth), corner(halfWidth, top, depth),
        corner(halfWidth, top, -.22), corner(-halfWidth, top, -.22));
    };
    frame(.52, 3, 4.46, 0);
    panel(glass, "#ffbd57", -.38, 3.15, .76, 1.14, .02);
    panel(body, oak, -.045, 3.15, .09, 1.18, .04);
    panel(body, oak, -.4, 3.72, .8, .09, .04);
    panel(body, oak, -.67, 2.95, 1.34, .16, .05);
    if (i === 0 || i === 2) {
      frame(.75, 0, 2.52, .11);
      panel(body, oak, -.58, 0, 1.16, 2.32, .13);
      panel(glass, "#ffdc83", -.42, 1.47, .84, .59, .15);
      panel(body, brass, .28, .88, .17, .17, .15);
    }
  }

  // Overhanging wooden gallery and a curved, stepped terracotta cap.
  band(5.53, 5.88, 1.6, 2.39, [dark]);
  band(5.88, 6.07, 2.39, 2.39, [oak, copper]);
  band(6.07, 6.07, 2.39, 1.52, ["#ab6937", "#8a4e27"]);
  band(6.87, 7.01, 2.28, 2.28, [oak]);
  for (let i = 0; i < segments; i++) {
    const a = TAU * i / segments;
    body.face(dark, point(a, 2.28, 6, -.06), point(a, 2.28, 6, .06),
      point(a, 2.28, 7, .06), point(a, 2.28, 7, -.06));
  }
  band(8.48, 8.62, 1.47, 2.12, [dark]);
  for (let i = 0; i < 7; i++) {
    const y = 8.62 + .35 * i;
    const r = t => 1.94 * (1 - t / 7) ** 1.3 + .19;
    band(y, y + .35, r(i), r(i + 1) - .09, ["#b9431a", "#d65827", "#ad381b"], i * .5);
    band(y + .35, y + .35, r(i + 1) - .09, r(i + 1), [dark], i * .5);
  }
  band(11.07, 11.36, .19, .28, [brass]);
  band(11.36, 11.97, .28, 0, [copper]);
  return { tower: body.finish(), panes: glass.finish() };
}

function sails() {
  const rotor = surfaces();
  for (let i = 0; i < 4; i++) {
    const angle = i * TAU / 4;
    const point = (x, y, z) => [x * Math.cos(angle) - y * Math.sin(angle),
      y * Math.cos(angle) + x * Math.sin(angle), z - x * .22];
    const strip = (x0, x1, y0, y1, depth, color) => {
      rotor.face(color, point(x0, y0, depth), point(x1, y0, depth),
        point(x1, y1, depth), point(x0, y1, depth));
    };
    // The spar carries a panel of taut canvas with open lattice on its trailing edge.
    for (const x of [-.128, .128]) {
      rotor.face(oak, point(x, 0, -.12), point(x, 4.7, -.12),
        point(x, 4.7, .09), point(x, 0, .09));
    }
    strip(-.128, .128, 0, 4.7, -.12, dark);
    strip(-.128, .128, 0, 4.7, .09, dark);
    strip(-.1, .068, .5, 4.7, .1, oak);
    strip(.014, .93, 1.15, 4.65, 0, linen);
    for (const z of [-.012, .012]) {
      strip(.01, .93, 3.83, 4.25, z, red);
      strip(.01, .93, 4.53, 4.65, z, red);
    }
    strip(.91, .98, 1.11, 4.7, .04, oak);
    strip(-.48, -.39, 1.11, 4.7, .04, oak);
    for (let j = 0; j <= 7; j++) {
      const y = 1.11 + .5 * j;
      strip(-.48, .98, y, y + .07, .06, j === 7 ? dark : "#a76a36");
      strip(.1, .98, y, y + .07, -.06, oak);
    }
    strip(-.14, .14, .72, .9, .11, brass);
  }
  function hub(z0, z1, r0, r1, color) {
    const at = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
    for (let i = 0; i < 12; i++) {
      const a = TAU * i / 12, b = a + TAU / 12;
      rotor.face(color, at(a, r0, z0), at(b, r0, z0), at(b, r1, z1), at(a, r1, z1));
    }
  }
  hub(-1.4, .15, .33, .46, dark);
  hub(.15, .27, .49, .43, copper);
  hub(.27, .32, .43, .23, brass);
  hub(.32, .5, .23, 0, dark);
  return rotor.finish();
}

export function Windmill({ active }) {
  const rotor = useRef();
  const mill = useMemo(() => ({ ...tower(), sails: sails() }), []);
  useEffect(() => () => Object.values(mill).forEach(geometry => geometry.dispose()), [mill]);
  useFrame((_, delta) => {
    if (active) rotor.current.rotation.z -= Math.min(delta, .08) * .76;
  });
  return (
    <group>
      <mesh geometry={mill.tower} castShadow receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={.92} />
      </mesh>
      <mesh geometry={mill.panes}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh ref={rotor} geometry={mill.sails} position={[0, hubHeight, 2.62]} rotation-z={.6}>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={.66} />
      </mesh>
    </group>
  );
}
