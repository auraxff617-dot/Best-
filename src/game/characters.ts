import * as THREE from 'three';
import { CockroachId, PlayableCharacter } from './types';

export type OggyExpression = 'happy' | 'angry' | 'surprised' | 'hurt';
export type OggyAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'swim'
  | 'punch1'
  | 'punch2'
  | 'kick'
  | 'dodge'
  | 'hurt'
  | 'throw';

export interface OggyRig {
  variant?: PlayableCharacter;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  mouth: THREE.Mesh;
  carryAnchor: THREE.Object3D;
  stunStars: THREE.Group;
  shadow: THREE.Mesh;
  update: (
    dt: number,
    time: number,
    state: OggyAnimState,
    expression: OggyExpression,
    speedFactor: number,
    isStunned: boolean
  ) => void;
}

export interface RoachRig {
  id: CockroachId;
  name: string;
  colorHex: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  legsLeft: THREE.Group[];
  legsRight: THREE.Group[];
  leftAnt: THREE.Group;
  rightAnt: THREE.Group;
  wings: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouth: THREE.Mesh;
  stunStars: THREE.Group;
  carryAnchor: THREE.Object3D;
  shadow: THREE.Mesh;
  update: (
    dt: number,
    time: number,
    speed: number,
    mode: 'idle' | 'run' | 'hide' | 'prank' | 'attack' | 'stunned' | 'caught'
  ) => void;
}

function makeContactShadow(tex: THREE.CanvasTexture, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.015;
  mesh.renderOrder = 1;
  return mesh;
}

function makeStunStars(radius = 0.45): THREE.Group {
  const g = new THREE.Group();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xe6c347,
    emissive: 0xc8920a,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    metalness: 0.25,
  });
  const starGeo = new THREE.OctahedronGeometry(0.085, 0);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(starGeo, starMat);
    const a = (i / 4) * Math.PI * 2;
    m.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    g.add(m);
  }
  g.visible = false;
  return g;
}

export function createOggyCharacter(
  shadowTex: THREE.CanvasTexture,
  furBump?: THREE.CanvasTexture,
  variant: PlayableCharacter = 'oggy'
): OggyRig {
  const isJack = variant === 'jack';
  const root = new THREE.Group();
  root.name = isJack ? 'Jack' : 'Oggy';

  const blueMat = new THREE.MeshPhysicalMaterial({
    color: isJack ? 0x5c8540 : 0x2682cf,
    roughness: isJack ? 0.82 : 0.78,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(isJack ? 0x99bd74 : 0x8ec8f5),
    bumpMap: furBump,
    bumpScale: furBump ? 0.024 : 0,
  });
  const lightBlueMat = new THREE.MeshPhysicalMaterial({
    color: isJack ? 0x7ba358 : 0x4da5e8,
    roughness: 0.82,
    sheen: 0.36,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(isJack ? 0xb4d18e : 0xb2daf8),
    bumpMap: furBump,
    bumpScale: furBump ? 0.018 : 0,
  });
  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: isJack ? 0xe2dec9 : 0xe6edf5,
    roughness: 0.85,
    sheen: 0.4,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(isJack ? 0xf2eee0 : 0xf5f8fc),
    bumpMap: furBump,
    bumpScale: furBump ? 0.016 : 0,
  });
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: isJack ? 0x25282c : 0xcf1c1c,
    roughness: isJack ? 0.24 : 0.16,
    metalness: 0.05,
    clearcoat: isJack ? 0.65 : 0.85,
    clearcoatRoughness: 0.14,
  });
  const pinkEarMat = new THREE.MeshStandardMaterial({
    color: isJack ? 0xb88f7a : 0xdf8aa9,
    roughness: 0.84,
  });
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f2f5,
    roughness: 0.72,
    sheen: 0.25,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xffffff),
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x161a1f,
    roughness: 0.48,
    metalness: 0.05,
  });
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: 0x1a2822,
    roughness: 0.55,
  });

  const shadow = makeContactShadow(shadowTex, 0.55);
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.82;
  root.add(bodyPivot);

  // Primary torso (plump rounded cat pear-shape, broader for Jack)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), blueMat);
  torso.scale.set(isJack ? 1.12 : 0.95, isJack ? 1.24 : 1.18, isJack ? 0.94 : 0.86);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), bellyMat);
  belly.scale.set(isJack ? 0.98 : 0.86, isJack ? 1.12 : 1.08, 0.48);
  belly.position.set(0, -0.05, isJack ? 0.27 : 0.24);
  bodyPivot.add(belly);

  // Neck collar ruff (+ rugged leather collar strap for Jack)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.16, 14), lightBlueMat);
  neck.position.set(0, 0.44, 0);
  bodyPivot.add(neck);
  if (isJack) {
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.7, metalness: 0.1 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.042, 8, 16), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.43, 0.01);
    bodyPivot.add(collar);
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.3, metalness: 0.75 })
    );
    buckle.position.set(0, 0.43, 0.25);
    bodyPivot.add(buckle);
    root.scale.setScalar(1.06);
  }

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0.04);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 22, 18), blueMat);
  head.scale.set(1.06, 0.96, 1.0);
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Muzzle / cheeks
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), bellyMat);
  muzzle.scale.set(1.18, 0.72, 0.78);
  muzzle.position.set(0, -0.08, 0.28);
  headPivot.add(muzzle);

  // Iconic big glossy red nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), noseMat);
  nose.scale.set(1.16, 0.92, 0.98);
  nose.position.set(0, 0.0, 0.42);
  nose.castShadow = true;
  headPivot.add(nose);

  // Eyes (tall expressive cartoon ovals)
  const makeEye = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.145, 0.13, 0.31);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), whiteMat);
    sclera.scale.set(0.84, 1.15, 0.52);
    g.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), darkMat);
    pupil.scale.set(0.85, 1.0, 0.5);
    pupil.position.set(-side * 0.015, -0.01, 0.048);
    g.add(pupil);
    // Eye sparkle
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), whiteMat);
    spark.position.set(-side * 0.002, 0.025, 0.068);
    g.add(spark);
    return g;
  };
  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);
  headPivot.add(leftEye, rightEye);

  // Eyebrows (thicker rugged brows for Jack)
  const browGeo = new THREE.BoxGeometry(isJack ? 0.18 : 0.15, isJack ? 0.054 : 0.038, 0.045);
  const leftBrow = new THREE.Mesh(browGeo, darkMat);
  leftBrow.position.set(-0.14, 0.28, 0.33);
  const rightBrow = new THREE.Mesh(browGeo, darkMat);
  rightBrow.position.set(0.14, 0.28, 0.33);
  headPivot.add(leftBrow, rightBrow);

  // Mouth
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI),
    darkMat
  );
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, -0.14, 0.42);
  headPivot.add(mouth);

  // Whiskers
  for (const side of [-1, 1] as const) {
    for (let i = -1; i <= 1; i++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.005, 0.24, 6), whiskerMat);
      w.rotation.z = Math.PI / 2 + side * i * 0.22;
      w.rotation.y = side * -0.25;
      w.position.set(side * 0.28, -0.05 + i * 0.045, 0.3);
      headPivot.add(w);
    }
  }

  // Ears
  const earGeo = new THREE.ConeGeometry(0.125, 0.34, 10);
  const innerEarGeo = new THREE.ConeGeometry(0.068, 0.22, 8);
  for (const side of [-1, 1] as const) {
    const earG = new THREE.Group();
    earG.position.set(side * 0.24, 0.31, -0.02);
    earG.rotation.z = -side * 0.34;
    earG.rotation.x = 0.08;
    const outer = new THREE.Mesh(earGeo, blueMat);
    outer.position.y = 0.14;
    outer.castShadow = true;
    const inner = new THREE.Mesh(innerEarGeo, pinkEarMat);
    inner.position.set(0, 0.12, 0.048);
    earG.add(outer, inner);
    headPivot.add(earG);
  }

  // Stun stars above head
  const stunStars = makeStunStars(0.46);
  stunStars.position.y = 0.62;
  headPivot.add(stunStars);

  // Articulated Arms with iconic cartoon white gloves
  const makeArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.42, 0.25, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), blueMat);
    g.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.42, 10), blueMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    g.add(upper);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.026, 8, 12), whiteMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.4;
    g.add(cuff);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), whiteMat);
    glove.scale.set(1.06, 0.92, 1.16);
    glove.position.set(0, -0.5, 0.04);
    glove.castShadow = true;
    g.add(glove);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), whiteMat);
    thumb.position.set(-side * 0.095, -0.46, 0.08);
    g.add(thumb);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Carry anchor in front of Oggy's chest/hands
  const carryAnchor = new THREE.Object3D();
  carryAnchor.position.set(0, 0.12, 0.72);
  bodyPivot.add(carryAnchor);

  // Articulated Legs
  const makeLeg = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.18, -0.36, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.38, 10), blueMat);
    leg.position.y = -0.18;
    leg.castShadow = true;
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), whiteMat);
    foot.scale.set(0.95, 0.56, 1.45);
    foot.position.set(0, -0.39, 0.08);
    foot.castShadow = true;
    g.add(foot);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Tail (curved segmented cat tail)
  const tail = new THREE.Group();
  tail.position.set(0, -0.22, -0.35);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.05, -0.28),
    new THREE.Vector3(0, 0.28, -0.42),
    new THREE.Vector3(0, 0.48, -0.36),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.045, 8, false), blueMat);
  tailMesh.castShadow = true;
  tail.add(tailMesh);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), bellyMat);
  tailTip.position.set(0, 0.48, -0.36);
  tail.add(tailTip);
  bodyPivot.add(tail);

  let blinkTimer = 2.4;

  const update = (
    dt: number,
    time: number,
    state: OggyAnimState,
    expression: OggyExpression,
    speedFactor: number,
    isStunned: boolean
  ) => {
    // Blinking
    blinkTimer -= dt;
    let blinkScale = 1;
    if (blinkTimer < 0.12 && blinkTimer > 0) {
      blinkScale = 0.15;
    } else if (blinkTimer <= 0) {
      blinkTimer = 2.2 + Math.random() * 2.5;
    }
    leftEye.scale.y = blinkScale;
    rightEye.scale.y = blinkScale;

    // Expression brows & mouth
    if (expression === 'angry') {
      leftBrow.rotation.z = -0.36;
      rightBrow.rotation.z = 0.36;
      leftBrow.position.y = 0.24;
      rightBrow.position.y = 0.24;
      mouth.rotation.z = 0;
      mouth.scale.set(1.0, 0.7, 1);
    } else if (expression === 'surprised' || expression === 'hurt') {
      leftBrow.rotation.z = 0.25;
      rightBrow.rotation.z = -0.25;
      leftBrow.position.y = 0.31;
      rightBrow.position.y = 0.31;
      mouth.rotation.z = 0;
      mouth.scale.set(0.75, 1.35, 1);
    } else {
      leftBrow.rotation.z = 0.08;
      rightBrow.rotation.z = -0.08;
      leftBrow.position.y = 0.28;
      rightBrow.position.y = 0.28;
      mouth.rotation.z = Math.PI;
      mouth.scale.set(1.05, 0.9, 1);
    }

    stunStars.visible = isStunned;
    if (isStunned) {
      stunStars.rotation.y += dt * 4.5;
    }

    // Reset neutral base before applying pose
    const targetBodyRotX =
      state === 'run'
        ? 0.22
        : state === 'swim'
        ? 0.75
        : state === 'dodge'
        ? 0.55
        : state === 'hurt'
        ? -0.28
        : state === 'walk'
        ? 0.08
        : 0;

    bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, targetBodyRotX, Math.min(1, dt * 12));
    bodyPivot.rotation.z = THREE.MathUtils.lerp(
      bodyPivot.rotation.z,
      state === 'walk' || state === 'run' ? Math.sin(time * (state === 'run' ? 14 : 9)) * 0.06 : 0,
      Math.min(1, dt * 10)
    );

    // Base vertical bob
    let bobY = 0.82 + Math.sin(time * 2.4) * 0.025;
    let lArmX = 0;
    let rArmX = 0;
    let lArmZ = 0.14;
    let rArmZ = -0.14;
    let lLegX = 0;
    let rLegX = 0;

    if (state === 'walk' || state === 'run') {
      const freq = state === 'run' ? 14 : 8.5;
      const amp = state === 'run' ? 0.95 : 0.62;
      const s = Math.sin(time * freq) * amp * Math.max(0.4, speedFactor);
      lLegX = s;
      rLegX = -s;
      lArmX = -s * 0.85;
      rArmX = s * 0.85;
      bobY = 0.82 + Math.abs(Math.sin(time * freq)) * (state === 'run' ? 0.13 : 0.065);
    } else if (state === 'jump') {
      lLegX = -0.55;
      rLegX = 0.35;
      lArmX = -1.6;
      rArmX = -1.6;
      lArmZ = 0.45;
      rArmZ = -0.45;
      bobY = 0.88;
    } else if (state === 'fall') {
      lLegX = 0.25;
      rLegX = -0.35;
      lArmX = -2.1;
      rArmX = -2.1;
      lArmZ = 0.65;
      rArmZ = -0.65;
    } else if (state === 'swim') {
      const p = Math.sin(time * 6);
      lArmX = -1.2 + p * 0.9;
      rArmX = -1.2 - p * 0.9;
      lLegX = -p * 0.55;
      rLegX = p * 0.55;
      bobY = 0.65 + Math.sin(time * 4) * 0.08;
    } else if (state === 'punch1') {
      rArmX = -1.55;
      rArmZ = -0.05;
      lArmX = 0.45;
      bodyPivot.rotation.y = THREE.MathUtils.lerp(bodyPivot.rotation.y, -0.35, Math.min(1, dt * 18));
    } else if (state === 'punch2') {
      lArmX = -1.6;
      lArmZ = 0.05;
      rArmX = 0.45;
      bodyPivot.rotation.y = THREE.MathUtils.lerp(bodyPivot.rotation.y, 0.35, Math.min(1, dt * 18));
    } else if (state === 'kick') {
      rLegX = -1.45;
      lLegX = 0.25;
      lArmX = -0.8;
      rArmX = 0.6;
      bodyPivot.rotation.x = -0.22;
    } else if (state === 'throw') {
      lArmX = -1.85;
      rArmX = -1.85;
    } else if (state === 'dodge') {
      lArmX = -0.9;
      rArmX = -0.9;
      bobY = 0.72;
    } else if (state === 'hurt') {
      lArmX = -0.7;
      rArmX = -0.7;
      lArmZ = 0.65;
      rArmZ = -0.65;
    }

    if (state !== 'punch1' && state !== 'punch2') {
      bodyPivot.rotation.y = THREE.MathUtils.lerp(bodyPivot.rotation.y, 0, Math.min(1, dt * 12));
    }

    const k = Math.min(1, dt * 16);
    bodyPivot.position.y = THREE.MathUtils.lerp(bodyPivot.position.y, bobY, k);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, lArmX, k);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, rArmX, k);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, lArmZ, k);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, rArmZ, k);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, lLegX, k);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, rLegX, k);

    tail.rotation.y = Math.sin(time * (state === 'run' ? 9 : 3.2)) * 0.45;
    tail.rotation.x = Math.sin(time * 2.1) * 0.1;
    headPivot.rotation.y = state === 'idle' ? Math.sin(time * 1.1) * 0.12 : 0;
  };

  return {
    variant,
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tail,
    leftBrow,
    rightBrow,
    leftEye,
    rightEye,
    mouth,
    carryAnchor,
    stunStars,
    shadow,
    update,
  };
}

export function createCockroachCharacter(
  id: CockroachId,
  shadowTex: THREE.CanvasTexture,
  chitinBump?: THREE.CanvasTexture
): RoachRig {
  const root = new THREE.Group();

  const configs: Record<
    CockroachId,
    {
      name: string;
      bodyColor: number;
      headColor: number;
      leftEyeColor: number;
      rightEyeColor: number;
      bellyColor: number;
      scaleX: number;
      scaleY: number;
      scaleZ: number;
      antLen: number;
      hex: string;
    }
  > = {
    joey: {
      name: 'Joey',
      bodyColor: 0x7b2cbf,
      headColor: 0xc77dff,
      leftEyeColor: 0xff4d9e,
      rightEyeColor: 0xffe600,
      bellyColor: 0xe0aaff,
      scaleX: 0.92,
      scaleY: 0.86,
      scaleZ: 0.92,
      antLen: 0.56,
      hex: '#c77dff',
    },
    deedee: {
      name: 'Dee Dee',
      bodyColor: 0x1b6ca8,
      headColor: 0xff8811,
      leftEyeColor: 0x3dff62,
      rightEyeColor: 0x3dff62,
      bellyColor: 0xffc380,
      scaleX: 1.28,
      scaleY: 1.05,
      scaleZ: 1.14,
      antLen: 0.48,
      hex: '#ff8811',
    },
    marky: {
      name: 'Marky',
      bodyColor: 0x426158,
      headColor: 0x7dd8a5,
      leftEyeColor: 0xff3b66,
      rightEyeColor: 0xff3b66,
      bellyColor: 0xc2f5d9,
      scaleX: 0.74,
      scaleY: 1.56,
      scaleZ: 0.78,
      antLen: 1.04,
      hex: '#7dd8a5',
    },
  };

  const cfg = configs[id];
  root.name = cfg.name;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: cfg.bodyColor,
    roughness: 0.38,
    metalness: 0.18,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    iridescence: 0.25,
    iridescenceIOR: 1.32,
    bumpMap: chitinBump,
    bumpScale: chitinBump ? 0.026 : 0,
  });
  const headMat = new THREE.MeshPhysicalMaterial({
    color: cfg.headColor,
    roughness: 0.52,
    metalness: 0.06,
    clearcoat: 0.2,
    clearcoatRoughness: 0.38,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: cfg.bellyColor,
    roughness: 0.72,
    bumpMap: chitinBump,
    bumpScale: chitinBump ? 0.015 : 0,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.48,
    metalness: 0.12,
  });
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0e2eb,
    transparent: true,
    opacity: 0.38,
    roughness: 0.2,
    metalness: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const shadow = makeContactShadow(shadowTex, 0.42);
  root.add(shadow);

  const baseBodyY = 0.48 * cfg.scaleY;
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = baseBodyY;
  root.add(bodyPivot);

  // Upright cartoon cockroach body (iconic bouncy posture)
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), bodyMat);
  thorax.scale.set(0.9 * cfg.scaleX, 1.32 * cfg.scaleY, 0.82 * cfg.scaleZ);
  thorax.castShadow = true;
  thorax.receiveShadow = true;
  bodyPivot.add(thorax);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bellyMat);
  belly.scale.set(0.75 * cfg.scaleX, 1.15 * cfg.scaleY, 0.45);
  belly.position.set(0, -0.02, 0.14 * cfg.scaleZ);
  bodyPivot.add(belly);

  // Shiny shell segments on back
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), bodyMat);
  shell.scale.set(0.95 * cfg.scaleX, 1.2 * cfg.scaleY, 0.6);
  shell.position.set(0, 0.02, -0.1 * cfg.scaleZ);
  bodyPivot.add(shell);

  // Wings (flutter when dashing or caught!)
  const wings = new THREE.Group();
  wings.position.set(0, 0.14 * cfg.scaleY, -0.18 * cfg.scaleZ);
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.46), wingMat);
    wing.position.set(side * 0.14, -0.08, -0.05);
    wing.rotation.z = -side * 0.35;
    wing.rotation.x = 0.25;
    wings.add(wing);
  }
  bodyPivot.add(wings);

  // Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.36 * cfg.scaleY, 0.04);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), headMat);
  head.scale.set(cfg.scaleX > 1.1 ? 1.18 : 0.96, 1.0, 0.95);
  head.castShadow = true;
  headPivot.add(head);

  // Crisp expressive cartoon eyes (no unwanted lantern glow)
  const makeRoachEye = (side: -1 | 1, color: number) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.095, 0.06, 0.175);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.28,
      metalness: 0.04,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mat);
    ball.scale.set(0.9, 1.15, 0.55);
    eg.add(ball);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkMat);
    pupil.position.set(-side * 0.01, -0.005, 0.038);
    eg.add(pupil);
    return eg;
  };
  headPivot.add(makeRoachEye(-1, cfg.leftEyeColor));
  headPivot.add(makeRoachEye(1, cfg.rightEyeColor));

  // Eyebrows
  const bGeo = new THREE.BoxGeometry(0.11, 0.028, 0.03);
  const leftBrow = new THREE.Mesh(bGeo, darkMat);
  leftBrow.position.set(-0.09, 0.17, 0.2);
  const rightBrow = new THREE.Mesh(bGeo, darkMat);
  rightBrow.position.set(0.09, 0.17, 0.2);
  headPivot.add(leftBrow, rightBrow);

  // Mischievous grin mouth
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.016, 6, 12, Math.PI),
    darkMat
  );
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, -0.08, 0.2);
  headPivot.add(mouth);

  // Curved bouncy antennae
  const makeAntenna = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.09, 0.19, 0.0);
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.08, cfg.antLen * 0.55, 0.08),
      new THREE.Vector3(side * 0.22, cfg.antLen * 0.9, -0.06),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.016, 6, false), darkMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), headMat);
    tip.position.set(side * 0.22, cfg.antLen * 0.9, -0.06);
    g.add(tube, tip);
    return g;
  };
  const leftAnt = makeAntenna(-1);
  const rightAnt = makeAntenna(1);
  headPivot.add(leftAnt, rightAnt);

  // Stun stars
  const stunStars = makeStunStars(0.32);
  stunStars.position.y = 0.44;
  headPivot.add(stunStars);

  // 6 cartoon insect legs (extra long slender legs for tall Marky!)
  const legsLeft: THREE.Group[] = [];
  const legsRight: THREE.Group[] = [];
  const legYs = [0.06, -0.08, -0.22];
  const legLenMul = id === 'marky' ? 1.48 : 1.0;
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1] as const) {
      const lg = new THREE.Group();
      lg.position.set(side * 0.17 * cfg.scaleX, legYs[i] * cfg.scaleY, 0.02);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.24 * legLenMul, 6), darkMat);
      upper.rotation.z = side * 0.9;
      upper.position.set(side * 0.09 * legLenMul, -0.05 * legLenMul, 0);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.2 * legLenMul, 6), darkMat);
      lower.position.set(side * 0.17 * legLenMul, -0.17 * legLenMul, 0.02);
      lg.add(upper, lower);
      bodyPivot.add(lg);
      if (side === -1) legsLeft.push(lg);
      else legsRight.push(lg);
    }
  }

  const carryAnchor = new THREE.Object3D();
  carryAnchor.position.set(0, 0.08, 0.42);
  bodyPivot.add(carryAnchor);

  const update = (
    dt: number,
    time: number,
    speed: number,
    mode: 'idle' | 'run' | 'hide' | 'prank' | 'attack' | 'stunned' | 'caught'
  ) => {
    const phaseOffset = id === 'joey' ? 0 : id === 'deedee' ? 2.1 : 4.2;
    const t = time + phaseOffset;

    stunStars.visible = mode === 'stunned';
    if (mode === 'stunned') {
      stunStars.rotation.y += dt * 6;
      bodyPivot.scale.y = THREE.MathUtils.lerp(bodyPivot.scale.y, 1, Math.min(1, dt * 10));
      bodyPivot.rotation.z = Math.sin(t * 9) * 0.22;
      bodyPivot.position.y = baseBodyY;
    } else if (mode === 'hide') {
      bodyPivot.scale.y = THREE.MathUtils.lerp(bodyPivot.scale.y, 0.62, Math.min(1, dt * 10));
      bodyPivot.position.y = 0.28 * cfg.scaleY;
      bodyPivot.rotation.z = 0;
    } else {
      bodyPivot.scale.y = THREE.MathUtils.lerp(bodyPivot.scale.y, 1, Math.min(1, dt * 10));
      const hop = mode === 'run' ? Math.abs(Math.sin(t * 16)) * 0.09 : Math.sin(t * 4) * 0.025;
      bodyPivot.position.y = baseBodyY + hop;
      bodyPivot.rotation.z =
        mode === 'run'
          ? Math.sin(t * 16) * 0.14
          : mode === 'prank'
          ? Math.sin(t * 12) * 0.2
          : 0;
    }

    bodyPivot.rotation.x = mode === 'run' ? 0.24 : mode === 'attack' ? 0.42 : mode === 'caught' ? 0.32 : 0;

    // Wing flutter
    const wingSpeed = mode === 'run' || mode === 'caught' || mode === 'attack' ? 32 : 5;
    const wingAmp = mode === 'run' || mode === 'caught' ? 0.52 : 0.07;
    wings.children.forEach((w, idx) => {
      const s = idx === 0 ? -1 : 1;
      w.rotation.y = s * (0.25 + Math.sin(t * wingSpeed) * wingAmp);
    });

    // Antenna wiggle
    leftAnt.rotation.x = Math.sin(t * 6.5) * 0.25;
    rightAnt.rotation.x = Math.cos(t * 7.2) * 0.25;

    // Leg scurry
    const scurryAmp = mode === 'run' ? 0.75 : mode === 'attack' ? 0.62 : speed > 0.2 ? 0.42 : 0.08;
    const scurryFreq = mode === 'run' ? 22 : 10;
    for (let i = 0; i < 3; i++) {
      legsLeft[i].rotation.x = Math.sin(t * scurryFreq + i * 1.3) * scurryAmp;
      legsRight[i].rotation.x = -Math.sin(t * scurryFreq + i * 1.3) * scurryAmp;
    }

    // Expressions (always reset rotation.z cleanly!)
    if (mode === 'attack' || mode === 'prank') {
      leftBrow.rotation.z = -0.4;
      rightBrow.rotation.z = 0.4;
      mouth.rotation.z = Math.PI;
      mouth.scale.set(1.2, 1.1, 1);
    } else if (mode === 'caught' || mode === 'run') {
      leftBrow.rotation.z = 0.3;
      rightBrow.rotation.z = -0.3;
      mouth.rotation.z = 0;
      mouth.scale.set(0.8, 1.2, 1);
    } else {
      leftBrow.rotation.z = -0.1;
      rightBrow.rotation.z = 0.1;
      mouth.rotation.z = Math.PI;
      mouth.scale.set(1.0, 0.9, 1);
    }
  };

  return {
    id,
    name: cfg.name,
    colorHex: cfg.hex,
    root,
    bodyPivot,
    headPivot,
    legsLeft,
    legsRight,
    leftAnt,
    rightAnt,
    wings,
    leftBrow,
    rightBrow,
    mouth,
    stunStars,
    carryAnchor,
    shadow,
    update,
  };
}
