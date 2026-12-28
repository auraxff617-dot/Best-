import * as THREE from 'three';

export type NpcKind =
  | 'bob'
  | 'olivia'
  | 'police'
  | 'shopkeeper'
  | 'baker'
  | 'citizen';

export interface NpcBot {
  id: string;
  name: string;
  kind: NpcKind;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headPivot: THREE.Group;
  waypoints: THREE.Vector3[];
  currentWp: number;
  speed: number;
  waitTimer: number;
  yaw: number;
  phase: number;
}

interface NpcSpec {
  id: string;
  name: string;
  kind: NpcKind;
  bodyColor: number;
  skinColor: number;
  pantsColor: number;
  accentColor?: number;
  scale?: number;
  speed: number;
  waypoints: [number, number, number][];
}

// Shared low-poly geometries for mobile-efficient NPC rendering (tiny memory + fast GPU)
const GEO_TORSO = new THREE.BoxGeometry(0.62, 0.72, 0.36);
const GEO_BELLY = new THREE.SphereGeometry(0.38, 12, 10);
const GEO_HEAD = new THREE.SphereGeometry(0.28, 12, 10);
const GEO_ARM = new THREE.BoxGeometry(0.18, 0.56, 0.18);
const GEO_LEG = new THREE.BoxGeometry(0.22, 0.58, 0.22);
const GEO_EYE = new THREE.SphereGeometry(0.036, 6, 6);
const GEO_SHADOW = new THREE.PlaneGeometry(1.15, 1.15);
GEO_SHADOW.rotateX(-Math.PI / 2);

const MAT_DARK = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.6 });
const MAT_WHITE = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.78 });
const MAT_COLLAR_RED = new THREE.MeshStandardMaterial({ color: 0xb82424, roughness: 0.6 });
const MAT_GOLD = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.35, metalness: 0.65 });
const MAT_PINK = new THREE.MeshStandardMaterial({ color: 0xe679a4, roughness: 0.72 });

function buildNpcMesh(spec: NpcSpec, shadowTex: THREE.CanvasTexture): NpcBot {
  const root = new THREE.Group();
  root.name = spec.name;
  const s = spec.scale ?? 1.0;

  const bodyMat = new THREE.MeshStandardMaterial({ color: spec.bodyColor, roughness: 0.76 });
  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinColor, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pantsColor, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentColor ?? spec.bodyColor,
    roughness: 0.72,
  });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    GEO_SHADOW,
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  shadow.position.y = 0.02;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.86 * s;
  bodyPivot.scale.setScalar(s);
  root.add(bodyPivot);

  if (spec.kind === 'bob') {
    // Tough bulldog neighbor Bob — broad muscular chest, heavy snout, spiked collar!
    const torso = new THREE.Mesh(GEO_BELLY, bodyMat);
    torso.scale.set(1.45, 1.32, 1.15);
    torso.castShadow = true;
    bodyPivot.add(torso);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 14), MAT_COLLAR_RED);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.42, 0.02);
    bodyPivot.add(collar);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 5), MAT_GOLD);
      spike.position.set(Math.cos(a) * 0.36, 0.42, Math.sin(a) * 0.36);
      spike.rotation.z = -Math.cos(a) * (Math.PI / 2);
      spike.rotation.x = Math.sin(a) * (Math.PI / 2);
      bodyPivot.add(spike);
    }
  } else {
    const torso = new THREE.Mesh(GEO_TORSO, bodyMat);
    torso.castShadow = true;
    bodyPivot.add(torso);
    if (spec.kind === 'shopkeeper' || spec.kind === 'baker') {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.06), MAT_WHITE);
      apron.position.set(0, -0.08, 0.19);
      bodyPivot.add(apron);
    } else if (spec.kind === 'olivia') {
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.48, 12), accentMat);
      skirt.position.y = -0.3;
      bodyPivot.add(skirt);
    } else if (spec.kind === 'police') {
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.04), MAT_GOLD);
      badge.position.set(-0.15, 0.14, 0.19);
      bodyPivot.add(badge);
    }
  }

  // Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, spec.kind === 'bob' ? 0.68 : 0.56, 0.02);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(GEO_HEAD, skinMat);
  if (spec.kind === 'bob') head.scale.set(1.28, 1.05, 1.15);
  else if (spec.kind === 'olivia') head.scale.set(1.06, 0.96, 0.98);
  head.castShadow = true;
  headPivot.add(head);

  // Eyes
  const eyeL = new THREE.Mesh(GEO_EYE, MAT_DARK);
  eyeL.position.set(-0.1, 0.05, spec.kind === 'bob' ? 0.28 : 0.24);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.1;
  headPivot.add(eyeL, eyeR);

  // Character-specific head details
  if (spec.kind === 'bob') {
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: 0xc29e7e, roughness: 0.85 }));
    snout.position.set(0, -0.07, 0.26);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), MAT_DARK);
    nose.position.set(0, 0.0, 0.39);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.06), MAT_DARK);
    brow.position.set(0, 0.17, 0.27);
    // Floppy bulldog ears
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.14), bodyMat);
      ear.position.set(side * 0.34, 0.06, -0.02);
      ear.rotation.z = side * 0.25;
      headPivot.add(ear);
    }
    headPivot.add(snout, nose, brow);
  } else if (spec.kind === 'olivia') {
    // Cat ears + cute pink bow!
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 8), skinMat);
      ear.position.set(side * 0.18, 0.24, -0.02);
      ear.rotation.z = -side * 0.32;
      headPivot.add(ear);
    }
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), MAT_PINK);
    bow.position.set(0.18, 0.26, 0.08);
    bow.rotation.z = -0.35;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), MAT_PINK);
    nose.position.set(0, -0.02, 0.27);
    headPivot.add(bow, nose);
  } else if (spec.kind === 'police') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.16, 12), bodyMat);
    cap.position.set(0, 0.22, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.2), MAT_DARK);
    visor.position.set(0, 0.15, 0.22);
    headPivot.add(cap, visor);
  } else if (spec.kind === 'baker') {
    const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 10), MAT_WHITE);
    hatBase.position.y = 0.24;
    const hatPuff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), MAT_WHITE);
    hatPuff.position.y = 0.42;
    headPivot.add(hatBase, hatPuff);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), accentMat);
    hair.position.set(0, 0.04, -0.02);
    headPivot.add(hair);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * (spec.kind === 'bob' ? 0.52 : 0.4), 0.22, 0);
    const m = new THREE.Mesh(GEO_ARM, bodyMat);
    m.position.y = -0.24;
    if (spec.kind === 'bob') m.scale.set(1.3, 1.05, 1.3);
    m.castShadow = true;
    g.add(m);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.17, -0.34, 0);
    const m = new THREE.Mesh(GEO_LEG, pantsMat);
    m.position.y = -0.26;
    if (spec.kind === 'bob') m.scale.set(1.25, 0.92, 1.25);
    m.castShadow = true;
    g.add(m);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  const wps = spec.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  root.position.copy(wps[0]);

  return {
    id: spec.id,
    name: spec.name,
    kind: spec.kind,
    root,
    bodyPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headPivot,
    waypoints: wps,
    currentWp: wps.length > 1 ? 1 : 0,
    speed: spec.speed,
    waitTimer: 0,
    yaw: 0,
    phase: Math.random() * Math.PI * 2,
  };
}

export function createCityNpcBots(scene: THREE.Scene, shadowTex: THREE.CanvasTexture): NpcBot[] {
  const specs: NpcSpec[] = [
    // Iconic Main Neighbors
    {
      id: 'npc_bob',
      name: 'Bob',
      kind: 'bob',
      bodyColor: 0x7c5333,
      skinColor: 0x8f6340,
      pantsColor: 0x5c3c24,
      scale: 1.26,
      speed: 2.3,
      waypoints: [
        [39.5, 0.04, 0],
        [43.5, 0.04, 0],
        [39.5, 0.04, 10],
        [39.5, 0.04, -10],
      ],
    },
    {
      id: 'npc_olivia',
      name: 'Olivia',
      kind: 'olivia',
      bodyColor: 0xf4f4f0,
      skinColor: 0xf7f5f0,
      pantsColor: 0x3b8ea5,
      accentColor: 0x3b8ea5,
      scale: 1.0,
      speed: 2.8,
      waypoints: [
        [-2, 0.04, 30.5],
        [-2, 0.04, 37.5],
        [10, 0.04, 30.5],
        [-14, 0.04, 30.5],
      ],
    },
    // Store Staff
    {
      id: 'npc_shopkeeper',
      name: 'AZ Mart Clerk',
      kind: 'shopkeeper',
      bodyColor: 0x26734d,
      skinColor: 0xe6be9e,
      pantsColor: 0x2c343d,
      accentColor: 0x2f241c,
      speed: 1.2,
      waypoints: [
        [-21, 0.08, 41.2],
        [-18.8, 0.08, 41.2],
        [-23.2, 0.08, 41.2],
      ],
    },
    {
      id: 'npc_baker',
      name: 'Sweet Baker',
      kind: 'baker',
      bodyColor: 0xd98a5f,
      skinColor: 0xefd0b6,
      pantsColor: 0x3a322d,
      speed: 1.2,
      waypoints: [
        [22, 0.08, -56.5],
        [20, 0.08, -56.5],
        [24, 0.08, -56.5],
      ],
    },
    // Patrol Police Officer
    {
      id: 'npc_police',
      name: 'Officer Patel',
      kind: 'police',
      bodyColor: 0x1e4079,
      skinColor: 0xd9a77e,
      pantsColor: 0x162b50,
      speed: 3.1,
      waypoints: [
        [-28, 0.04, 29.5],
        [28, 0.04, 29.5],
        [98, 0.04, 29.5],
        [98, 0.04, -39.5],
        [28, 0.04, -39.5],
        [-28, 0.04, -39.5],
      ],
    },
    // City Citizens strolling Downtown, Park, Suburbs & School Plaza
    {
      id: 'npc_cit_1',
      name: 'Ali',
      kind: 'citizen',
      bodyColor: 0xc94c4c,
      skinColor: 0xe3b896,
      pantsColor: 0x2c3e50,
      accentColor: 0x231b16,
      speed: 2.6,
      waypoints: [
        [-10, 0.04, 18.8],
        [14, 0.04, 18.8],
        [28, 0.04, 18.8],
        [28, 0.04, 0],
      ],
    },
    {
      id: 'npc_cit_2',
      name: 'Sara',
      kind: 'citizen',
      bodyColor: 0x805ad5,
      skinColor: 0xf1cba8,
      pantsColor: 0x2d3748,
      accentColor: 0x3b2618,
      speed: 2.4,
      waypoints: [
        [-70, 0.04, -68],
        [-52, 0.04, -68],
        [-52, 0.04, -84],
        [-70, 0.04, -84],
      ],
    },
    {
      id: 'npc_cit_3',
      name: 'Omar',
      kind: 'citizen',
      bodyColor: 0xd69e2e,
      skinColor: 0xcf9b72,
      pantsColor: 0x1a202c,
      accentColor: 0x1d1a18,
      speed: 2.9,
      waypoints: [
        [54, 0.04, -62],
        [86, 0.04, -62],
        [86, 0.04, -88],
        [54, 0.04, -88],
      ],
    },
    {
      id: 'npc_cit_4',
      name: 'Zara',
      kind: 'citizen',
      bodyColor: 0x319795,
      skinColor: 0xe6bf9f,
      pantsColor: 0x2b3a4a,
      accentColor: 0x452b1c,
      speed: 2.5,
      waypoints: [
        [52, 0.04, 52],
        [88, 0.04, 52],
        [88, 0.04, 82],
        [52, 0.04, 82],
      ],
    },
    {
      id: 'npc_cit_5',
      name: 'Hamza',
      kind: 'citizen',
      bodyColor: 0x2b6cb0,
      skinColor: 0xd9a77e,
      pantsColor: 0x28313b,
      accentColor: 0x1e1916,
      speed: 3.0,
      waypoints: [
        [-88, 0.04, 50],
        [-48, 0.04, 50],
        [-48, 0.04, 84],
        [-88, 0.04, 84],
      ],
    },
    {
      id: 'npc_cit_6',
      name: 'Amina',
      kind: 'citizen',
      bodyColor: 0xdd6b20,
      skinColor: 0xebd0b6,
      pantsColor: 0x323b45,
      accentColor: 0x2e1f14,
      speed: 2.7,
      waypoints: [
        [99, 0.04, 88],
        [99, 0.04, 24],
        [99, 0.04, -40],
        [99, 0.04, -95],
      ],
    },
    {
      id: 'npc_cit_7',
      name: 'Bilal',
      kind: 'citizen',
      bodyColor: 0x38a169,
      skinColor: 0xc9966e,
      pantsColor: 0x1f262e,
      accentColor: 0x1c1714,
      speed: 2.8,
      waypoints: [
        [-99, 0.04, -90],
        [-99, 0.04, -20],
        [-99, 0.04, 50],
        [-99, 0.04, 88],
      ],
    },
    {
      id: 'npc_cit_8',
      name: 'Hina',
      kind: 'citizen',
      bodyColor: 0xb83280,
      skinColor: 0xedd1b8,
      pantsColor: 0x2b2d42,
      accentColor: 0x302018,
      speed: 2.3,
      waypoints: [
        [0, 0.04, -36],
        [24, 0.04, -36],
        [-24, 0.04, -36],
      ],
    },
  ];

  return specs.map((s) => {
    const bot = buildNpcMesh(s, shadowTex);
    scene.add(bot.root);
    return bot;
  });
}

const _dir = new THREE.Vector3();

export function updateNpcBots(
  bots: NpcBot[],
  dt: number,
  time: number,
  playerPos: THREE.Vector3
): void {
  for (const b of bots) {
    const dxP = b.root.position.x - playerPos.x;
    const dzP = b.root.position.z - playerPos.z;
    const distSq = dxP * dxP + dzP * dzP;

    // Smart mobile distance culling: hide far bots completely
    if (distSq > 95 * 95) {
      b.root.visible = false;
      continue;
    }
    b.root.visible = true;

    const target = b.waypoints[b.currentWp];
    if (b.waitTimer > 0) {
      b.waitTimer -= dt;
      if (distSq < 46 * 46) {
        b.leftLeg.rotation.x = THREE.MathUtils.lerp(b.leftLeg.rotation.x, 0, Math.min(1, dt * 8));
        b.rightLeg.rotation.x = THREE.MathUtils.lerp(b.rightLeg.rotation.x, 0, Math.min(1, dt * 8));
        b.leftArm.rotation.x = THREE.MathUtils.lerp(b.leftArm.rotation.x, 0, Math.min(1, dt * 8));
        b.rightArm.rotation.x = THREE.MathUtils.lerp(b.rightArm.rotation.x, 0, Math.min(1, dt * 8));
        b.headPivot.rotation.y = Math.sin(time * 1.4 + b.phase) * 0.25;
      }
      continue;
    }

    _dir.subVectors(target, b.root.position);
    _dir.y = 0;
    const dist = _dir.length();
    if (dist < 0.7) {
      b.currentWp = (b.currentWp + 1) % b.waypoints.length;
      b.waitTimer = b.kind === 'shopkeeper' || b.kind === 'baker' ? 2.5 : 0.8 + Math.random() * 1.6;
    } else {
      _dir.multiplyScalar(1 / dist);
      b.root.position.x += _dir.x * b.speed * dt;
      b.root.position.z += _dir.z * b.speed * dt;
      b.root.position.y = target.y;
      const targetYaw = Math.atan2(_dir.x, _dir.z);
      let diff = ((targetYaw - b.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      b.yaw += diff * Math.min(1, dt * 7);
      b.root.rotation.y = b.yaw;

      // Full limb animation only within 46m for buttery mobile FPS
      if (distSq < 46 * 46) {
        const sw = Math.sin(time * (b.speed * 3.2) + b.phase) * 0.55;
        b.leftLeg.rotation.x = sw;
        b.rightLeg.rotation.x = -sw;
        b.leftArm.rotation.x = -sw * 0.7;
        b.rightArm.rotation.x = sw * 0.7;
        b.headPivot.rotation.y = Math.sin(time * 1.2 + b.phase) * 0.08;
      }
    }
  }
}
