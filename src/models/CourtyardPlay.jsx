import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color, DataTexture, DynamicDrawUsage, Group, InstancedMesh, LatheGeometry,
  LinearFilter, MathUtils, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, SphereGeometry, Vector2, Vector3,
} from "three";

const TAU = Math.PI * 2;
const LOOP = 6.8;
const OPENING = 1.49;
const THROW = 0.98, CATCH = 1.67, PASS = 2.86;
const RETURN = 4.49, RECEIVE = 5.52;
const progress = (time, from, to) => MathUtils.clamp((time - from) / (to - from), 0, 1);
const ease = (time, from, to) => MathUtils.smoothstep(time, from, to);
const pulse = (time, a, b, c, d) => ease(time, a, b) * (1 - ease(time, c, d));

function arc(time, start, end) {
  const u = progress(time, start, end);
  return 4 * u * (1 - u);
}

function joint(parent, x = 0, y = 0, z = 0) {
  const node = new Object3D();
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}

function shadowTexture() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot((2 * x + 1) / size - 1, (2 * y + 1) / size - 1);
      const opacity = Math.max(0, 1 - distance * distance);
      pixels.set([255, 255, 255, Math.round(195 * opacity * opacity)], 4 * (y * size + x));
    }
  }
  const texture = new DataTexture(pixels, size, size);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeChild(root, shape, x, z, facing, outfit) {
  const feet = joint(root, x, 0, z);
  feet.rotation.y = facing;
  const hips = joint(feet, 0, 0.415, 0);
  const chest = joint(hips);
  const blob = (parent, color, at, scale) => shape("round", parent, color, at, scale);
  // The shirt profile flares at its hem, narrows at the waist and rounds over the shoulders.
  shape("shirt", chest, outfit.shirt, [0, 0.055, 0], [0.136, 0.26, 0.103]);
  blob(chest, outfit.shorts, [0, 0.04, -0.008], [0.126, 0.092, 0.093]);
  blob(chest, outfit.shorts, [0, 0.078, 0], [0.133, 0.041, 0.099]);
  if (!outfit.puffs) {
    blob(chest, outfit.shorts, [0, 0.139, 0.086], [0.085, 0.084, 0.019]);
    for (const side of [-1, 1]) {
      blob(chest, outfit.shorts, [side * 0.067, 0.243, 0.064], [0.022, 0.075, 0.031]);
      blob(chest, outfit.trim, [side * 0.067, 0.206, 0.096], [0.012, 0.012, 0.01]);
    }
  } else {
    blob(chest, outfit.trim, [0, 0.206, 0], [0.132, 0.037, 0.099]);
  }
  blob(chest, outfit.skin, [0, 0.332, 0], [0.047, 0.062, 0.047]);
  blob(chest, outfit.trim, [0, 0.315, 0.006], [0.069, 0.018, 0.055]);
  const head = joint(chest, 0, 0.356, 0.008);
  head.scale.setScalar(1.15);
  blob(head, outfit.skin, [0, 0.086, 0], [0.108, 0.125, 0.103]);
  blob(head, outfit.skin, [0, 0.062, 0.093], [0.027, 0.026, 0.028]);
  blob(head, "#672824", [0, 0.033, 0.090], [0.031, 0.013, 0.01]);
  const puffs = [];
  for (const side of [-1, 1]) {
    blob(head, outfit.skin, [side * 0.101, 0.075, 0], [0.020, 0.033, 0.019]);
    blob(head, "#251d23", [side * 0.043, 0.091, 0.092], [0.013, 0.016, 0.01]);
    blob(head, "#fff9ed", [side * 0.043, 0.098, 0.101], [0.005, 0.005, 0.005]);
  }
  blob(head, outfit.hair, [0, 0.144, -0.013], [0.114, 0.091, 0.110]);
  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7;
    blob(head, outfit.hair, [0.081 * Math.sin(a), 0.145, 0.073 * Math.cos(a) - 0.01], [0.045, 0.046, 0.047]);
  }
  if (outfit.puffs) {
    for (const side of [-1, 1]) {
      blob(head, outfit.trim, [side * 0.086, 0.185, -0.028], [0.044, 0.038, 0.034]);
      puffs.push(blob(head, outfit.hair, [side * 0.146, 0.209, -0.04], [0.079, 0.084, 0.077]));
    }
  } else {
    blob(head, outfit.shoe, [0, 0.178, -0.005], [0.145, 0.09, 0.147]);
    blob(head, outfit.shoe, [0, 0.157, 0.116], [0.116, 0.017, 0.097]);
    blob(head, outfit.trim, [0, 0.206, 0.135], [0.033, 0.033, 0.013]);
  }
  const arms = [-1, 1].map(side => {
    const shoulder = joint(chest, side * 0.109, 0.278, 0);
    shoulder.rotation.z = side * 0.19;
    blob(shoulder, outfit.shirt, [0, -0.047, 0], [0.054, 0.073, 0.054]);
    blob(shoulder, outfit.trim, [0, -0.096, 0], [0.049, 0.018, 0.049]);
    blob(shoulder, outfit.skin, [0, -0.113, 0], [0.039, 0.064, 0.039]);
    const elbow = joint(shoulder, 0, -0.134, 0);
    blob(elbow, outfit.skin, [0, -0.07, 0], [0.037, 0.089, 0.036]);
    const hand = joint(elbow, 0, -0.15, 0);
    blob(hand, outfit.skin, [0, 0, 0], [0.046, 0.049, 0.041]);
    return { shoulder, elbow, hand };
  });
  const legs = [-1, 1].map(side => {
    const leg = joint(hips, side * 0.062, 0.012, side * 0.035);
    blob(leg, outfit.shorts, [0, -0.061, 0], [0.060, 0.102, 0.064]);
    blob(leg, outfit.skin, [0, -0.151, 0], [0.042, 0.068, 0.043]);
    const knee = joint(leg, 0, -0.191, 0);
    blob(knee, outfit.skin, [0, -0.082, 0], [0.036, 0.098, 0.039]);
    blob(knee, outfit.sock, [0, -0.160, 0], [0.037, 0.047, 0.037]);
    const shoe = joint(knee, 0, -0.201, 0);
    blob(shoe, outfit.shoe, [0, 0.005, 0.025], [0.050, 0.030, 0.084]);
    blob(shoe, "#fff8eb", [0, -0.014, 0.029], [0.052, 0.017, 0.087]);
    return { leg, knee, shoe };
  });
  const grip = joint(arms[outfit.puffs ? 1 : 0].hand, 0, -0.067, 0.019);
  return { hips, chest, head, puffs, arms, legs, grip };
}

function makeDog(root, shape, { fur, patch, white, collar, terrier = false }) {
  const feet = joint(root);
  const trunk = joint(feet, 0, 0.235, 0);
  const nose = "#352a24";
  const blob = (parent, color, at, scale) => shape("round", parent, color, at, scale);
  blob(trunk, fur, [0, 0, 0], [0.10, 0.112, 0.19]);
  blob(trunk, white, [0, 0.014, 0.112], [0.096, 0.126, 0.104]);
  blob(trunk, patch, [0.008, 0.067, -0.080], [0.095, 0.065, 0.124]);
  const neck = joint(trunk, 0, 0.091, 0.127);
  blob(neck, collar, [0, 0.018, 0.021], [0.099, 0.041, 0.094]);
  blob(neck, "#ffcd4a", [0, -0.013, 0.111], [0.027, 0.032, 0.017]);
  blob(neck, fur, [0, 0.085, 0.052], [0.091, 0.098, 0.096]);
  if (terrier) blob(neck, patch, [-0.051, 0.106, 0.101], [0.038, 0.043, 0.030]);
  blob(neck, white, [0, 0.066, 0.128], [0.062, 0.048, 0.083]);
  blob(neck, nose, [0, 0.083, 0.197], [0.034, 0.023, 0.025]);
  const mouth = joint(neck, 0, 0.041, 0.247);
  const tongue = blob(neck, "#f76665", [0, 0.003, 0.176], [0.026, 0.048, 0.017]);
  const ears = [-1, 1].map(side => {
    blob(neck, nose, [side * 0.056, 0.108, 0.121], [0.015, 0.017, 0.013]);
    const ear = joint(neck, side * 0.073, 0.128, 0.035);
    if (terrier) {
      const fold = blob(ear, patch, [side * 0.005, 0.026, -0.005], [0.034, 0.061, 0.026]);
      fold.rotation.z = -side * 0.29;
    } else {
      blob(ear, patch, [side * 0.015, -0.050, -0.013], [0.036, 0.085, 0.045]);
    }
    return ear;
  });
  const tail = joint(trunk, 0, 0.034, -0.143);
  const plume = blob(tail, fur, [0, 0.047, -0.084], [0.034, 0.041, 0.107]);
  plume.rotation.x = 0.55;
  const tip = blob(tail, white, [0, 0.100, -0.161], [0.030, 0.034, 0.064]);
  tip.rotation.x = 0.69;
  const legs = [];
  for (const z of [-0.12, 0.105]) {
    for (const side of [-1, 1]) {
      const hip = joint(trunk, side * 0.064, -0.011, z);
      blob(hip, fur, [0, -0.073, 0], [0.036, 0.094, 0.042]);
      const knee = joint(hip, 0, -0.108, 0);
      blob(knee, white, [0, -0.047, 0], [0.029, 0.068, 0.031]);
      blob(knee, white, [0, -0.084, 0.017], [0.037, 0.032, 0.049]);
      legs.push({ hip, knee, front: z > 0, side });
    }
  }
  return { feet, trunk, neck, mouth, tongue, ears, tail, legs };
}

function swing(t, release) {
  return pulse(t, release - .34, release + .06, release + .26, release + .79)
    - pulse(t, release - .78, release - .39, release - .34, release - .01);
}

function arm({ shoulder, elbow }, side, hold, swing, cheer, catchBall, reach = 0) {
  shoulder.rotation.x = -.24 - .38 * hold - 1.47 * swing - 2.46 * cheer - 1.46 * catchBall - .95 * reach;
  shoulder.rotation.z = side * (.2 + .42 * cheer + .29 * Math.max(-swing, 0) - .46 * catchBall + .15 * reach);
  elbow.rotation.x = -.24 - .88 * hold * (1 - Math.max(swing, reach, catchBall, 0)) - .23 * cheer;
}

// Crouch before takeoff, fold the legs in flight and absorb the landing.
function jump(child, t, start, end, kneel, turn, encore = 0) {
  const local = encore && t > encore - .4 ? t - encore : t - start;
  const duration = end - start;
  const height = arc(local, 0, duration);
  const dip = kneel + pulse(local, -.26, -.09, -.08, 0) * .61
    + pulse(local, duration, duration + .07, duration + .08, duration + .31) * .55;
  child.hips.rotation.y = turn * height;
  child.hips.position.y = .415 + .205 * height - .392 * (1 - Math.cos(dip));
  child.legs.forEach(({ leg, knee, shoe }, i) => {
    leg.rotation.x = -dip - (i ? .54 : .16) * height;
    knee.rotation.x = dip * 2 + (i ? .85 : 1.11) * height;
    shoe.rotation.x = -dip - height * .28;
  });
}

function bound(animal, beat, phase, run, leap, bow, look) {
  const stride = Math.sin(phase) * run;
  animal.trunk.position.y = .235 + .031 * Math.abs(stride) - .033 * bow;
  animal.trunk.rotation.x = .10 * stride + .39 * bow - .27 * leap;
  animal.neck.rotation.x = -.04 - .64 * look - .22 * bow + .07 * Math.sin(beat * 3);
  animal.tail.rotation.y = (.68 + .25 * bow) * Math.sin(beat * 13);
  animal.tail.rotation.x = .35 + .31 * bow + .16 * Math.sin(beat * 7);
  animal.ears.forEach((ear, i) => {
    ear.rotation.z = (i ? 1 : -1) * (.12 + .39 * (run + stride) + .55 * leap);
    ear.rotation.x = .45 * run + .54 * leap;
  });
  for (const { hip, knee, front, side } of animal.legs) {
    const cycle = Math.sin(phase + side * .55) * run * (front ? 1 : -1);
    hip.rotation.x = .66 * cycle + (front ? -1.19 : .78) * leap - (front ? 1.1 : .31) * bow;
    knee.rotation.x = Math.max(cycle, 0) * .65 + .28 * leap;
    hip.scale.y = 1 + (front ? .02 : .15) * bow;
  }
}

function trackShadow(shadow, object) {
  shadow.position.x = object.position.x;
  shadow.position.z = object.position.z;
  shadow.rotation.z = object.rotation.y;
}

// Invisible joint hierarchies drive two opaque instance batches. Each costume piece
// carries its own vertex tint, while animation updates only the instance matrices.
function makeGame() {
  const skeleton = new Group();
  const artwork = new Group();
  const batches = { round: [], shirt: [], shade: [] };
  function shape(kind, parent, color, position, scale) {
    const node = joint(parent, ...position);
    node.scale.set(...scale);
    batches[kind].push({ node, color });
    return node;
  }
  const thrower = makeChild(skeleton, shape, -1.51, -0.1, 1.08, {
    skin: "#af6945", hair: "#30201d", shirt: "#ffc02c", trim: "#fff2bc",
    shorts: "#2371bc", sock: "#fff9ea", shoe: "#fa3924",
  });
  const friend = makeChild(skeleton, shape, 1.49, -0.16, -1.02, {
    skin: "#a46240", hair: "#2c211f", shirt: "#17c7c9", trim: "#fff295",
    shorts: "#ff6846", sock: "#fff4dc", shoe: "#2874af", puffs: true,
  });
  const dog = makeDog(skeleton, shape, { fur: "#e99647", patch: "#914929", white: "#fff3ce", collar: "#eb1d18" });
  const puppy = makeDog(skeleton, shape, { fur: "#fff5de", patch: "#3a332d", white: "#fff9f0", collar: "#21bfcf", terrier: true });
  dog.feet.scale.setScalar(1.12);
  puppy.feet.scale.setScalar(0.91);
  const ball = shape("round", skeleton, "#ff2414", [0, 0, 0], [0.102, 0.102, 0.102]);
  const ballStripe = shape("round", skeleton, "#fffde7", [0, 0, 0], [0.108, 0.083, 0.108]);
  const shadows = [
    [-1.51, -.1, .29, .2], [1.49, -.16, .28, .19],
    [0, 0, .21, .32], [0, 0, .17, .26], [0, 0, .13, .13],
  ].map(([x, z, w, h]) => {
    const shadow = shape("shade", skeleton, "#382817", [x,0.009,z], [w,h,1]);
    shadow.rotation.x = -Math.PI / 2;
    return shadow;
  });
  const sphere = new SphereGeometry(1, 9, 6);
  const shirt = new LatheGeometry([[0,0],[0.90,0.02],[0.93,0.15],[0.81,0.53],[1.01,0.80],[0.84,0.92],[0.43,1.0],[0,1.0]].map(([x,y]) => new Vector2(x,y)), 12);
  const ground = new PlaneGeometry(2, 2);
  const material = new MeshStandardMaterial({ roughness: 0.84 });
  const mask = shadowTexture();
  const shade = new MeshBasicMaterial({ map: mask, transparent: true, opacity: 0.67, depthWrite: false });
  const geometry = { round: sphere, shirt, shade: ground };
  const meshes = Object.entries(batches).map(([kind, pieces]) => {
    const mesh = new InstancedMesh(geometry[kind], kind === "shade" ? shade : material, pieces.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = kind !== "shade";
    pieces.forEach(({ color }, index) => mesh.setColorAt(index, new Color(color)));
    artwork.add(mesh);
    return { mesh, pieces };
  });

  function choreograph(t) {
    // A toss to the retriever, a handoff to the other child, then a high lob back.
    const beat = t * TAU / LOOP;
    const up = pulse(t, .97, 1.41, 1.79, 2.18);
    const reach = pulse(t, 2.13, 2.75, 3.10, 3.78);
    const waiting = pulse(t, 4.42, 5.42, RECEIVE, 5.9);
    const settle = pulse(t, RECEIVE, 5.68, 5.72, 6.04);
    const first = swing(t, THROW), second = swing(t, RETURN);
    const delight = pulse(t, 1.54, 1.96, 2.25, 2.83);
    const again = pulse(t, 5.35, 5.73, 6.06, 6.6);
    const cheer = up + again;
    const watching = pulse(t, 2.33, 2.85, 3.62, 4.48);

    thrower.chest.rotation.set(.07 + .14 * watching - .18 * settle, .32 * first, -.11 * delight);
    thrower.head.rotation.y = .17 + .11 * Math.sin(beat * 2);
    thrower.head.rotation.x = .15 - .38 * up - .54 * waiting + .16 * watching;
    friend.chest.rotation.set(.07 + .57 * reach, -.32 * second, .1 * cheer);
    friend.head.rotation.y = -.23 + .14 * Math.cos(beat * 2);
    friend.head.rotation.x = .13 - .48 * up - .22 * again - .18 * reach;

    const holding = 1 - pulse(t, THROW, 1.45, 5.05, RECEIVE);
    const receiving = pulse(t, 2.62, PASS, RETURN, 5.01);
    arm(thrower.arms[0], -1, holding, first, delight, waiting);
    arm(thrower.arms[1], 1, 0, -.39 * first, delight, waiting);
    arm(friend.arms[1], 1, receiving, second, cheer, 0, reach);
    arm(friend.arms[0], -1, 0, -.39 * second, cheer, 0, reach * .46);
    jump(thrower, t, 1.87, 2.37, settle * .59, -.55);
    jump(friend, t, 1.36, 1.85, reach * .66, .4, 5.7);
    for (const puff of friend.puffs) puff.position.y = .21 + .035 * cheer * Math.sin(beat * 19);

    const sprint = ease(t, .69, 2.51), retreat = ease(t, 3.96, 5.96);
    const carrying = pulse(t, CATCH - .08, CATCH, PASS, PASS + .15);
    const run = pulse(t, .69, .92, 2.23, 2.51) + pulse(t, 3.96, 4.28, 5.72, 5.96);
    const leap = arc(t, 1.33, 1.99);
    const ready = pulse(t, .17, .49, .59, .97) + pulse(t, 3.41, 3.69, 3.81, 4.02);
    const look = pulse(t, .61, 1.27, CATCH, 1.98) + pulse(t, 4.33, 4.9, 5.23, 5.62);
    dog.feet.position.set(-.97 + 1.77 * (sprint - retreat), .52 * leap,
      .32 - .21 * pulse(t, 3.41, 3.94, 6.14, LOOP));
    dog.feet.rotation.y = 1.47 + .33 * pulse(t, 1.87, 2.56, 3.43, 3.91)
      - 3.08 * pulse(t, 3.51, 4.12, 5.77, LOOP);
    bound(dog, beat, 17 * (sprint + retreat), run, leap, ready, look);
    dog.tongue.scale.y = .048 - .047 * carrying;

    // The terrier crosses in a separate lane and leaps just after the second toss.
    const dash = ease(t, 1.46, 3.18), chase = ease(t, 4.83, 6.36);
    const scamper = pulse(t, 1.44, 1.63, 2.9, 3.2) + pulse(t, 4.84, 5.04, 6.06, 6.38);
    const spring = arc(t, 4.74, 5.23);
    const bow = pulse(t, 2.97, 3.24, 3.7, 4.12) + pulse(t, 6.26, 6.49, 6.55, LOOP);
    puppy.feet.position.set(-.62 + 1.01 * (dash - chase), .34 * spring,
      .81 - .15 * Math.sin(dash * Math.PI));
    puppy.feet.rotation.y = 1.03 + .93 * pulse(t, .9, 1.4, 2.83, 3.19)
      + 1.48 * pulse(t, 2.87, 3.28, 4.10, 4.93) - 2.98 * pulse(t, 4.16, 4.79, 6.28, LOOP);
    bound(puppy, beat, 12 * (dash + chase), scamper, spring, bow, look);
    trackShadow(shadows[2], dog.feet);
    trackShadow(shadows[3], puppy.feet);
  }

  // Freeze the four points of contact in advance so a follow-through cannot
  // drag the ball through the air or pull it away from a moving snout.
  function anchor(time, node) {
    choreograph(time);
    return node.getWorldPosition(new Vector3());
  }
  const release = anchor(THROW, thrower.grip), bite = anchor(CATCH, dog.mouth);
  const lob = anchor(RETURN, friend.grip), hands = anchor(RECEIVE, thrower.grip);
  const palm = new Vector3();

  function pose(time) {
    const t = time % LOOP;
    choreograph(t);
    if (t < THROW || t >= RECEIVE) thrower.grip.getWorldPosition(ball.position);
    else if (t < CATCH) {
      ball.position.lerpVectors(release, bite, progress(t, THROW, CATCH));
      ball.position.y += .5 * arc(t, THROW, CATCH);
    } else if (t < PASS + .12) {
      dog.mouth.getWorldPosition(ball.position);
      ball.position.lerp(friend.grip.getWorldPosition(palm), ease(t, PASS - .12, PASS + .12));
    } else if (t < RETURN) friend.grip.getWorldPosition(ball.position);
    else {
      ball.position.lerpVectors(lob, hands, progress(t, RETURN, RECEIVE));
      ball.position.y += .78 * arc(t, RETURN, RECEIVE);
    }
    ballStripe.position.copy(ball.position);
    ball.rotation.z = ballStripe.rotation.z = .54 + TAU * (progress(t, RETURN, RECEIVE) - progress(t, THROW, CATCH));
    trackShadow(shadows[4], ball);

    skeleton.updateMatrixWorld(true);
    for (const { mesh, pieces } of meshes) {
      pieces.forEach(({ node }, index) => mesh.setMatrixAt(index, node.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  pose(OPENING);
  return {
    artwork, pose,
    dispose() {
      meshes.forEach(({ mesh }) => mesh.dispose());
      [sphere, shirt, ground, mask, material, shade].forEach(resource => resource.dispose());
    },
  };
}

export default function CourtyardPlay({ active = true }) {
  const game = useMemo(makeGame, []);
  const time = useRef(OPENING);
  useFrame((_, delta) => {
    if (!active) return;
    time.current = (time.current + Math.min(delta, 0.10)) % LOOP;
    game.pose(time.current);
  });
  useEffect(() => () => game.dispose(), [game]);
  return <primitive object={game.artwork} dispose={null} />;
}
