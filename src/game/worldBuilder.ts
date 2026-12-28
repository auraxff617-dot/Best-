import * as THREE from 'three';
import {
  AreaZone,
  BoxCollider,
  HideSpot,
  Interactable,
  StairRamp,
} from './types';
import { ProceduralTextureSet } from './textures';
import { WeatherSystem } from './weather';

export interface BuiltWorld {
  colliders: BoxCollider[];
  stairs: StairRamp[];
  interactables: Interactable[];
  zones: AreaZone[];
  hideSpots: HideSpot[];
  elevatorGroup: THREE.Group;
  elevatorCollider: BoxCollider;
  elevatorY: number;
  targetElevatorFloor: number;
  elevatorFloorYs: number[];
  waterSurfaceMesh: THREE.Mesh;
  floatingCosmicObjects: THREE.Object3D[];
  portalRings: THREE.Mesh[];
  poolBounds: { minX: number; maxX: number; minZ: number; maxZ: number; surfaceY: number };
  foodSpawnPoints: THREE.Vector3[];
  patrolPoints: THREE.Vector3[];
  carGroup: THREE.Group;
  carCollider: BoxCollider;
  carFrontWheelPivots: THREE.Group[];
  carWheelMeshes: THREE.Mesh[];
  carHeadlights: THREE.SpotLight[];
  carHeadlightMats: THREE.MeshStandardMaterial[];
  carTailLightMats: THREE.MeshStandardMaterial[];
  carInteractable: Interactable;
  setDoorState: (id: string, open: boolean, instant?: boolean) => void;
  setLightState: (id: string, on: boolean) => void;
  setCupboardState: (id: string, open: boolean, instant?: boolean) => void;
  setElevatorFloor: (floor: number, instant?: boolean) => void;
  update: (dt: number, time: number) => void;
}

export function buildOpenWorld(
  scene: THREE.Scene,
  tex: ProceduralTextureSet,
  weather: WeatherSystem
): BuiltWorld {
  const colliders: BoxCollider[] = [];
  const stairs: StairRamp[] = [];
  const interactables: Interactable[] = [];
  const zones: AreaZone[] = [];
  const hideSpots: HideSpot[] = [];
  const floatingCosmicObjects: THREE.Object3D[] = [];
  const portalRings: THREE.Mesh[] = [];
  const elevatorFloorYs = [-4.6, 0, 4.6, 9.2];

  const doorMap = new Map<string, Interactable>();
  const lightMap = new Map<string, Interactable>();
  const cupboardMap = new Map<string, Interactable>();

  const addCol = (
    id: string,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    opts?: { isFloor?: boolean; isStair?: boolean; isWater?: boolean; active?: boolean }
  ): BoxCollider => {
    const col: BoxCollider = {
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY: cy - h / 2,
      maxY: cy + h / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      active: opts?.active ?? true,
      isFloor: opts?.isFloor,
      isStair: opts?.isStair,
      isWater: opts?.isWater,
    };
    colliders.push(col);
    return col;
  };

  // Shared natural PBR materials library (matte calibrated — zero plastic glare)
  const matWood = new THREE.MeshStandardMaterial({
    map: tex.woodFloor,
    bumpMap: tex.woodBump,
    bumpScale: 0.032,
    roughness: 0.72,
    metalness: 0.0,
  });
  const matKitchen = new THREE.MeshStandardMaterial({
    map: tex.kitchenTile,
    bumpMap: tex.tileBump,
    bumpScale: 0.035,
    roughness: 0.42,
    metalness: 0.02,
  });
  const matBath = new THREE.MeshStandardMaterial({
    map: tex.bathroomTile,
    bumpMap: tex.tileBump,
    bumpScale: 0.028,
    roughness: 0.36,
    metalness: 0.02,
  });
  tex.grass.repeat.set(62, 62);
  const matGrass = new THREE.MeshStandardMaterial({
    map: tex.grass,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.028,
    roughness: 0.96,
    metalness: 0.0,
  });
  const matRoad = new THREE.MeshStandardMaterial({
    map: tex.road,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.035,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matSidewalk = new THREE.MeshStandardMaterial({
    map: tex.sidewalk,
    bumpMap: tex.tileBump,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.0,
  });
  const matWallCream = new THREE.MeshStandardMaterial({
    map: tex.wallpaperCream,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matWallMint = new THREE.MeshStandardMaterial({
    map: tex.wallpaperMint,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matWallBlue = new THREE.MeshStandardMaterial({
    map: tex.wallpaperBlue,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matExterior = new THREE.MeshStandardMaterial({
    map: tex.exteriorStucco,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.0,
  });
  const matBrick = new THREE.MeshStandardMaterial({
    map: tex.brick,
    bumpMap: tex.brickBump,
    bumpScale: 0.06,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matRoof = new THREE.MeshStandardMaterial({
    map: tex.roofTile,
    bumpMap: tex.brickBump,
    bumpScale: 0.048,
    roughness: 0.82,
    metalness: 0.0,
  });
  const matGarage = new THREE.MeshStandardMaterial({
    map: tex.garageFloor,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.022,
    roughness: 0.62,
    metalness: 0.06,
  });
  const matTunnel = new THREE.MeshStandardMaterial({
    map: tex.tunnelBrick,
    bumpMap: tex.brickBump,
    bumpScale: 0.065,
    roughness: 0.94,
    metalness: 0.0,
  });
  const matInfinite = new THREE.MeshStandardMaterial({
    map: tex.infiniteFloor,
    roughness: 0.44,
    metalness: 0.28,
  });
  const matRug = new THREE.MeshStandardMaterial({
    map: tex.rugPattern,
    bumpMap: tex.fabricBump,
    bumpScale: 0.022,
    roughness: 0.97,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const matTrim = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.82 });
  const matDarkWood = new THREE.MeshStandardMaterial({
    color: 0x563822,
    bumpMap: tex.woodBump,
    bumpScale: 0.018,
    roughness: 0.74,
  });
  const matMidWood = new THREE.MeshStandardMaterial({
    color: 0x8a5c36,
    bumpMap: tex.woodBump,
    bumpScale: 0.02,
    roughness: 0.76,
  });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x6c7780, roughness: 0.36, metalness: 0.82 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xd0d8de, roughness: 0.16, metalness: 0.9 });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0x9ec8dc,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.08,
    depthWrite: false,
  });
  // Restrained tasteful accents for secret Space Wing & signage (no blinding bloom glare)
  const matNeonGreen = new THREE.MeshStandardMaterial({
    color: 0x38b84a,
    emissive: 0x269935,
    emissiveIntensity: 0.32,
    roughness: 0.38,
  });
  const matNeonCyan = new THREE.MeshStandardMaterial({
    color: 0x28b5a8,
    emissive: 0x1a8f85,
    emissiveIntensity: 0.28,
    roughness: 0.38,
  });
  const matNeonPurple = new THREE.MeshStandardMaterial({
    color: 0x8a3d85,
    emissive: 0x6f3296,
    emissiveIntensity: 0.26,
    roughness: 0.4,
  });
  const matWindowGlow = new THREE.MeshStandardMaterial({
    color: 0x89aac0,
    emissive: 0xf4c26b,
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.25,
  });
  weather.registerNightEmissive(matWindowGlow);

  // Helper to place a solid box + collider
  const addBox = (
    id: string,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    opts?: { castShadow?: boolean; receiveShadow?: boolean; collide?: boolean; isFloor?: boolean }
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = opts?.castShadow ?? false;
    mesh.receiveShadow = opts?.receiveShadow ?? true;
    scene.add(mesh);
    if (opts?.collide !== false) {
      addCol(id, cx, cy, cz, w, h, d, { isFloor: opts?.isFloor });
    }
    return mesh;
  };

  // Helper to create a hinged door with collider
  const addDoor = (
    id: string,
    label: string,
    hingeX: number,
    yBase: number,
    hingeZ: number,
    width: number,
    height: number,
    axis: 'x' | 'z',
    colorHex: number,
    swingDir = 1
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, yBase, hingeZ);
    const thickness = 0.14;
    const panelW = axis === 'x' ? width : thickness;
    const panelD = axis === 'z' ? width : thickness;
    const offsetX = axis === 'x' ? (width / 2) * swingDir : 0;
    const offsetZ = axis === 'z' ? (width / 2) * swingDir : 0;

    const panelMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(panelW, height, panelD), panelMat);
    panel.position.set(offsetX, height / 2, offsetZ);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);

    // Handle knob
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), matChrome);
    knob.position.set(
      axis === 'x' ? width * 0.82 * swingDir : 0.12,
      height * 0.45,
      axis === 'z' ? width * 0.82 * swingDir : 0.12
    );
    pivot.add(knob);
    const knob2 = knob.clone();
    if (axis === 'x') knob2.position.z = -0.12;
    else knob2.position.x = -0.12;
    pivot.add(knob2);

    scene.add(pivot);

    const col = addCol(
      `col_${id}`,
      hingeX + offsetX,
      yBase + height / 2,
      hingeZ + offsetZ,
      panelW,
      height,
      panelD
    );

    const obj: Interactable = {
      id,
      kind: 'door',
      label,
      position: new THREE.Vector3(hingeX + offsetX, yBase + 1.1, hingeZ + offsetZ),
      radius: 2.6,
      mesh: pivot,
      state: false,
      colliderId: col.id,
      baseRotY: 0,
      currentAnim: 0,
    };
    interactables.push(obj);
    doorMap.set(id, obj);
  };

  // Helper to create a functional wall light switch + realistic warm room ceiling lamp
  const addRoomLight = (
    id: string,
    label: string,
    lightX: number,
    lightY: number,
    lightZ: number,
    swX: number,
    swY: number,
    swZ: number,
    color = 0xffebd0,
    intensity = 9,
    swRotY = 0
  ) => {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: color,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.16, 12), matTrim);
    fixture.position.set(lightX, lightY + 0.18, lightZ);
    scene.add(fixture);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bulbMat);
    bulb.position.set(lightX, lightY + 0.03, lightZ);
    scene.add(bulb);

    const pLight = new THREE.PointLight(color, intensity, 15, 2.0);
    pLight.position.set(lightX, lightY - 0.15, lightZ);
    scene.add(pLight);

    // Realistic wall switch plate (no glowing neon green!)
    const swGroup = new THREE.Group();
    swGroup.position.set(swX, swY, swZ);
    swGroup.rotation.y = swRotY;
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.06), matTrim);
    const toggle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.12, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x3b4440, roughness: 0.55 })
    );
    swGroup.add(sw, toggle);
    scene.add(swGroup);

    const item: Interactable = {
      id,
      kind: 'light',
      label,
      position: new THREE.Vector3(swX, swY, swZ),
      radius: 2.3,
      state: true,
      lightRefs: [pLight],
      emissiveMats: [bulbMat],
    };
    interactables.push(item);
    lightMap.set(id, item);
  };

  // Helper to create an openable cupboard / fridge with hiding spot
  const addCupboard = (
    id: string,
    label: string,
    x: number,
    yBase: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colorHex: number,
    facingDir: 'z+' | 'z-' | 'x+' | 'x-'
  ) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const doorPivot = new THREE.Group();
    if (facingDir === 'z+') {
      doorPivot.position.set(-w / 2, h / 2, d / 2 + 0.02);
    } else if (facingDir === 'z-') {
      doorPivot.position.set(w / 2, h / 2, -d / 2 - 0.02);
    } else if (facingDir === 'x+') {
      doorPivot.position.set(w / 2 + 0.02, h / 2, d / 2);
    } else {
      doorPivot.position.set(-w / 2 - 0.02, h / 2, -d / 2);
    }

    const doorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex).offsetHSL(0, 0, 0.06),
      roughness: 0.32,
    });
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(
        facingDir.startsWith('z') ? w * 0.96 : 0.08,
        h * 0.92,
        facingDir.startsWith('x') ? d * 0.96 : 0.08
      ),
      doorMat
    );
    if (facingDir === 'z+') doorMesh.position.x = w * 0.48;
    else if (facingDir === 'z-') doorMesh.position.x = -w * 0.48;
    else if (facingDir === 'x+') doorMesh.position.z = -d * 0.48;
    else doorMesh.position.z = d * 0.48;
    doorPivot.add(doorMesh);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.06), matChrome);
    if (facingDir === 'z+') handle.position.set(w * 0.84, 0, 0.08);
    else if (facingDir === 'z-') handle.position.set(-w * 0.84, 0, -0.08);
    else if (facingDir === 'x+') handle.position.set(0.08, 0, -d * 0.84);
    else handle.position.set(-0.08, 0, d * 0.84);
    doorPivot.add(handle);

    g.add(doorPivot);
    scene.add(g);

    addCol(`col_${id}`, x, yBase + h / 2, z, w, h, d);

    const frontOffset = new THREE.Vector3(
      facingDir === 'x+' ? w / 2 + 1.0 : facingDir === 'x-' ? -w / 2 - 1.0 : 0,
      0.8,
      facingDir === 'z+' ? d / 2 + 1.0 : facingDir === 'z-' ? -d / 2 - 1.0 : 0
    );

    const item: Interactable = {
      id,
      kind: 'cupboard',
      label,
      position: new THREE.Vector3(x + frontOffset.x * 0.5, yBase + 1.0, z + frontOffset.z * 0.5),
      radius: 2.5,
      mesh: doorPivot,
      state: false,
      currentAnim: 0,
      hideSpotId: `hide_${id}`,
    };
    interactables.push(item);
    cupboardMap.set(id, item);

    hideSpots.push({
      id: `hide_${id}`,
      pos: new THREE.Vector3(x, yBase + 0.05, z).addScaledVector(frontOffset, 0.72),
      exitPos: new THREE.Vector3(x, yBase + 0.05, z).addScaledVector(frontOffset, 1.35),
      label,
    });
  };

  // Helper to create pickupable/throwable food or household prop
  const addProp = (
    id: string,
    label: string,
    x: number,
    y: number,
    z: number,
    kind: 'food' | 'prop',
    shape: 'cake' | 'cheese' | 'pizza' | 'apple' | 'ball' | 'cushion' | 'toolbox',
    healAmount = 0
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    if (shape === 'cake') {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.24, 16),
        new THREE.MeshStandardMaterial({ color: 0xffc6d9, roughness: 0.5 })
      );
      base.position.y = 0.12;
      const icing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.33, 0.33, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
      );
      icing.position.y = 0.24;
      const cherry = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6192b, roughness: 0.2 })
      );
      cherry.position.y = 0.32;
      g.add(base, icing, cherry);
    } else if (shape === 'cheese') {
      const wedge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.22, 3),
        new THREE.MeshStandardMaterial({ color: 0xffd12a, roughness: 0.55 })
      );
      wedge.position.y = 0.11;
      g.add(wedge);
    } else if (shape === 'pizza') {
      const crust = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.7 })
      );
      crust.position.y = 0.03;
      const cheese = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.07, 16),
        new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.45 })
      );
      cheese.position.y = 0.04;
      g.add(crust, cheese);
    } else if (shape === 'apple') {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.3 })
      );
      body.position.y = 0.18;
      g.add(body);
    } else if (shape === 'ball') {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0x06d6a0, roughness: 0.28 })
      );
      b.position.y = 0.26;
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.025, 6, 18),
        new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.35 })
      );
      stripe.position.y = 0.26;
      g.add(b, stripe);
    } else if (shape === 'cushion') {
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.18, 0.46),
        new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.9 })
      );
      c.position.y = 0.09;
      g.add(c);
    } else {
      const tb = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.4, metalness: 0.4 })
      );
      tb.position.y = 0.14;
      g.add(tb);
    }

    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true;
    });
    scene.add(g);

    interactables.push({
      id,
      kind,
      label,
      position: new THREE.Vector3(x, y + 0.2, z),
      basePos: new THREE.Vector3(x, y, z),
      radius: 2.2,
      mesh: g,
      velocity: new THREE.Vector3(),
      healAmount,
      pickedBy: null,
      isHeld: false,
    });
  };

  // Helper to create glowing portal pad
  const addPortal = (
    id: string,
    label: string,
    x: number,
    y: number,
    z: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    color = 0x39ff14
  ) => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.3, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x0b120e, roughness: 0.3, metalness: 0.7 })
    );
    pad.position.set(x, y + 0.07, z);
    scene.add(pad);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.02, 0.085, 10, 28),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.42,
        roughness: 0.35,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y + 0.18, z);
    scene.add(ring);
    portalRings.push(ring);

    const swirl = new THREE.Mesh(
      new THREE.CircleGeometry(0.94, 20),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    swirl.rotation.x = -Math.PI / 2;
    swirl.position.set(x, y + 0.15, z);
    scene.add(swirl);

    interactables.push({
      id,
      kind: 'portal',
      label,
      position: new THREE.Vector3(x, y + 0.6, z),
      radius: 2.2,
      targetPos: new THREE.Vector3(targetX, targetY, targetZ),
    });
  };

  // =========================================================================
  // 1. VAST GROUND TERRAIN (NATURAL HORIZON, CLEAN Y=-0.04 BASE)
  // =========================================================================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(580, 580), matGrass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle decorative hills ringing the distant expanded horizon
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3f6336, roughness: 0.98 });
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 215 + (i % 3) * 20;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(32 + (i % 4) * 9, 12, 8),
      hillMat
    );
    hill.scale.set(1.9, 0.44, 1.3);
    hill.position.set(Math.cos(angle) * dist, -5, Math.sin(angle) * dist);
    scene.add(hill);
  }

  // =========================================================================
  // 2. SUBURBAN ROADS, SIDEWALKS & CROSSWALKS (ZERO INTERSECTION Z-FIGHTING)
  // =========================================================================
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0xd6b656,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const addRoadSegment = (cx: number, cz: number, w: number, d: number, dashAlongX: boolean) => {
    // Stagger E-W vs N-S asphalt top slightly by 0.006m so intersections never flicker
    const roadY = dashAlongX ? -0.01 : -0.016;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), matRoad);
    mesh.position.set(cx, roadY, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (dashAlongX) {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 2.1), matSidewalk);
      s1.position.set(cx, 0.03, cz - d / 2 - 1.05);
      s1.receiveShadow = true;
      const s2 = s1.clone();
      s2.position.z = cz + d / 2 + 1.05;
      scene.add(s1, s2);
      // Yellow dashed center stripes (skipped cleanly inside intersections!)
      for (let x = cx - w / 2 + 3; x < cx + w / 2 - 2; x += 6) {
        if (Math.abs(x + 34) < 5.5 || Math.abs(x - 34) < 5.5) continue;
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.24), dashMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(x, 0.025, cz);
        scene.add(dash);
      }
    } else {
      // Clip N-S sidewalks between the E-W streets (Z: -41 to +20) so no overlap flickering!
      const swLen = 61;
      const swCZ = -10.5;
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, swLen), matSidewalk);
      s1.position.set(cx - w / 2 - 1.05, 0.03, swCZ);
      s1.receiveShadow = true;
      const s2 = s1.clone();
      s2.position.x = cx + w / 2 + 1.05;
      scene.add(s1, s2);
      for (let z = cz - d / 2 + 3; z < cz + d / 2 - 2; z += 6) {
        if (Math.abs(z - 24) < 5.5 || Math.abs(z + 45) < 5.5) continue;
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3), dashMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(cx, 0.024, z);
        scene.add(dash);
      }
    }
  };

  addRoadSegment(0, 24, 80, 8, true); // Front main street
  addRoadSegment(0, -45, 80, 8, true); // North park avenue
  addRoadSegment(-34, -10.5, 8, 77, false); // West crossroad
  addRoadSegment(34, -10.5, 8, 77, false); // East crossroad

  // Driveway connecting front street to Garage (flush just below porch/curb)
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 12.8), matSidewalk);
  driveway.position.set(16, 0.024, 12.4);
  driveway.receiveShadow = true;
  scene.add(driveway);

  // Front walkway to porch (flush cleanly without overlapping street)
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 6.2), matSidewalk);
  walkway.position.set(0, 0.022, 16.0);
  walkway.receiveShadow = true;
  scene.add(walkway);

  // Street Lamps (auto turn on at dusk/night/rain — zero daytime glow)
  const streetLampPositions: [number, number][] = [
    [-12, 19.2],
    [12, 19.2],
    [-22, 28.8],
    [22, 28.8],
    [-29.2, -16],
    [29.2, -16],
    [-10, -40.2],
    [14, -40.2],
  ];
  streetLampPositions.forEach(([lx, lz], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 5.2, 8), matMetal);
    pole.position.set(lx, 2.6, lz);
    pole.castShadow = true;
    scene.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), matMetal);
    arm.position.set(lx + 0.4, 5.15, lz);
    scene.add(arm);
    const globeMat = new THREE.MeshStandardMaterial({
      color: 0xeae2d2,
      emissive: 0xffd180,
      emissiveIntensity: 0.0,
      roughness: 0.28,
    });
    weather.registerNightEmissive(globeMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), globeMat);
    globe.position.set(lx + 0.85, 5.02, lz);
    scene.add(globe);
    if (i < 4) {
      const pl = new THREE.PointLight(0xffdfb0, 0, 18, 2.0);
      pl.position.set(lx + 0.85, 4.7, lz);
      scene.add(pl);
      weather.registerNightLight(pl);
    }
    addCol(`lamp_${i}`, lx, 2.6, lz, 0.35, 5.2, 0.35);
  });

  // =========================================================================
  // 3. OGGY'S ENORMOUS HOUSE (GROUND FLOOR Y=0, UPPER Y=4.6, ROOF Y=9.2)
  // =========================================================================
  // Ground floor slabs (exact non-overlapping tiles — closes gap & eliminates flicker!)
  addBox('floor_living', -4, 0, 5, 16, 0.12, 10, matWood, { isFloor: true, collide: false });
  addBox('floor_kitchen', -5, 0, -5, 14, 0.12, 10, matKitchen, { isFloor: true, collide: false });
  addBox('floor_bath_g', 5, 0.002, -7, 6, 0.12, 6, matBath, { isFloor: true, collide: false });
  addBox('floor_foyer_s', 8, 0, 3, 8, 0.12, 14, matWood, { isFloor: true, collide: false });
  addBox('floor_foyer_mid', 3, 0, -2, 2, 0.12, 4, matWood, { isFloor: true, collide: false });
  addBox('floor_foyer_n', 10, 0, -5, 4, 0.12, 2, matWood, { isFloor: true, collide: false });
  addBox('floor_elev_g', 10, 0, -8, 4, 0.12, 4, matGarage, { isFloor: true, collide: false });
  addBox('floor_garage', 16, 0, 0, 8, 0.14, 12, matGarage, { isFloor: true, collide: false });

  // Porch slab
  addBox('porch_front', 0, 0.04, 11.5, 10, 0.18, 3, matSidewalk, { isFloor: true });
  // Porch roof & columns
  addBox('porch_roof', 0, 3.6, 11.6, 10.6, 0.3, 3.4, matRoof, { castShadow: true, collide: false });
  for (const px of [-4.6, -2.0, 2.0, 4.6]) {
    addBox(`porch_col_${px}`, px, 1.8, 12.6, 0.32, 3.6, 0.32, matTrim, { castShadow: true });
  }

  // Exterior House Walls (Ground & Upper combined to Y = 9.2)
  // Front wall Z = +10 (doorway at X: -1.4..+1.4, Y: 0..3.2; upper balcony door at X: -1.4..+1.4, Y: 4.6..7.8)
  addBox('wall_f_gl', -6.7, 2.3, 10, 10.6, 4.6, 0.38, matExterior, { castShadow: true });
  addBox('wall_f_gr', 6.7, 2.3, 10, 10.6, 4.6, 0.38, matExterior, { castShadow: true });
  addBox('wall_f_gt', 0, 3.9, 10, 2.8, 1.4, 0.38, matExterior, { castShadow: true });
  addDoor('door_front', 'Front Door', -1.4, 0, 10, 2.8, 3.2, 'x', 0x7c3f21, 1);

  // Upper front wall Z = +10
  addBox('wall_f_ul', -6.7, 6.9, 10, 10.6, 4.6, 0.38, matExterior, { castShadow: true });
  addBox('wall_f_ur', 6.7, 6.9, 10, 10.6, 4.6, 0.38, matExterior, { castShadow: true });
  addBox('wall_f_ut', 0, 8.5, 10, 2.8, 1.4, 0.38, matExterior, { castShadow: true });
  addDoor('door_balcony', 'Balcony Door', -1.4, 4.6, 10, 2.8, 3.2, 'x', 0x8d4f2f, 1);

  // Back wall Z = -10 (doorway at X: -1.4..+1.4, Y: 0..3.2)
  addBox('wall_b_gl', -6.7, 2.3, -10, 10.6, 4.6, 0.38, matExterior, { castShadow: true });
  addBox('wall_b_gr', 6.7, 2.3, -10, 10.6, 4.6, 0.38, matExterior, { castShadow: true });
  addBox('wall_b_gt', 0, 3.9, -10, 2.8, 1.4, 0.38, matExterior, { castShadow: true });
  addDoor('door_back', 'Garden Door', -1.4, 0, -10, 2.8, 3.2, 'x', 0x2d6a4f, 1);
  // Upper back wall solid
  addBox('wall_b_u', 0, 6.9, -10, 24, 4.6, 0.38, matExterior, { castShadow: true });

  // West wall X = -12 (Ground solid; Upper has SECRET BOOKSHELF opening at Z: -6..-3!)
  addBox('wall_w_g', -12, 2.3, 0, 0.38, 4.6, 20, matExterior, { castShadow: true });
  addBox('wall_w_us', -12, 6.9, 3.5, 0.38, 4.6, 13, matExterior, { castShadow: true });
  addBox('wall_w_un', -12, 6.9, -8, 0.38, 4.6, 4, matExterior, { castShadow: true });
  addBox('wall_w_ut', -12, 8.5, -4.5, 0.38, 1.4, 3, matExterior, { castShadow: true });

  // East wall X = +12 (Ground has Garage doorway at Z: -1.5..+1.5; Upper solid)
  addBox('wall_e_gs', 12, 2.3, 5.75, 0.38, 4.6, 8.5, matExterior, { castShadow: true });
  addBox('wall_e_gn', 12, 2.3, -5.75, 0.38, 4.6, 8.5, matExterior, { castShadow: true });
  addBox('wall_e_gt', 12, 3.9, 0, 0.38, 1.4, 3, matExterior, { castShadow: true });
  addDoor('door_garage_int', 'Garage Door', 12, 0, -1.5, 3, 3.2, 'z', 0x457b9d, 1);
  addBox('wall_e_u', 12, 6.9, 0, 0.38, 4.6, 20, matExterior, { castShadow: true });

  // Realistic framed windows with mullions (soft warm glow at night only)
  const addWindow = (x: number, y: number, z: number, w: number, h: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, h + 0.34, 0.16), matTrim);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), matWindowGlow);
    pane.position.z = 0.01;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.12, 0.28), matTrim);
    sill.position.set(0, -h / 2 - 0.12, 0.06);
    const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.22), matTrim);
    const mulH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.22), matTrim);
    wg.add(frame, pane, sill, mulV, mulH);
    scene.add(wg);
  };
  addWindow(-6.5, 2.2, 10.16, 2.6, 1.8);
  addWindow(6.5, 2.2, 10.16, 2.6, 1.8);
  addWindow(-6.5, 6.8, 10.16, 2.6, 1.8);
  addWindow(6.5, 6.8, 10.16, 2.6, 1.8);
  addWindow(-6.5, 2.2, -10.16, 2.8, 1.8);
  addWindow(-6.5, 6.8, -10.16, 2.8, 1.8);
  addWindow(4.5, 6.8, -10.16, 2.8, 1.8);

  // Ground Interior Partition Walls
  // Living <-> Kitchen wall (Z = 0, doorway X: -5..-1.5)
  addBox('part_lk_w', -8.5, 2.3, 0, 7, 4.6, 0.28, matWallCream);
  addBox('part_lk_e', 1.25, 2.3, 0, 5.5, 4.6, 0.28, matWallCream);
  // Bathroom wall (X = 2, Z: -10..-4 and Z = -4, X: 2..8 with doorway X: 3.5..5.5)
  addBox('part_bath_w', 2, 2.3, -7, 0.28, 4.6, 6, matWallCream);
  addBox('part_bath_sl', 2.75, 2.3, -4, 1.5, 4.6, 0.28, matWallCream);
  addBox('part_bath_sr', 6.75, 2.3, -4, 2.5, 4.6, 0.28, matWallCream);
  addDoor('door_bath_g', 'Bathroom Door', 3.5, 0, -4, 2.0, 2.8, 'x', 0x67b7dc, 1);

  // Garage Wing Exterior Walls
  addBox('gar_n', 16, 2.1, -6, 8, 4.2, 0.36, matExterior, { castShadow: true });
  addBox('gar_e', 20, 2.1, 0, 0.36, 4.2, 12, matExterior, { castShadow: true });
  addBox('gar_sl', 12.7, 2.1, 6, 1.4, 4.2, 0.36, matExterior, { castShadow: true });
  addBox('gar_sr', 19.3, 2.1, 6, 1.4, 4.2, 0.36, matExterior, { castShadow: true });
  addBox('gar_st', 16, 3.6, 6, 5.2, 1.2, 0.36, matExterior, { castShadow: true });
  addBox('gar_roof', 16, 4.3, 0, 8.6, 0.32, 12.6, matRoof, { castShadow: true, isFloor: true });

  // Functional roll-up garage door (slides up like a door)
  const garDoorPivot = new THREE.Group();
  garDoorPivot.position.set(16, 3.0, 6);
  const garPanel = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 3.0, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.4, metalness: 0.5 })
  );
  garPanel.position.y = -1.5;
  garDoorPivot.add(garPanel);
  scene.add(garDoorPivot);
  const garCol = addCol('col_gar_main', 16, 1.5, 6, 5.2, 3.0, 0.25);
  const garDoorItem: Interactable = {
    id: 'door_garage_main',
    kind: 'secret_door', // slides up!
    label: 'Garage Gate',
    position: new THREE.Vector3(16, 1.4, 6),
    radius: 3.6,
    mesh: garDoorPivot,
    state: false,
    colliderId: garCol.id,
    basePos: new THREE.Vector3(16, 3.0, 6),
    currentAnim: 0,
  };
  interactables.push(garDoorItem);
  doorMap.set('door_garage_main', garDoorItem);

  // Driveable Retro Red Convertible Car inside Garage! (Detailed chrome + interior + working headlights)
  const carGroup = new THREE.Group();
  carGroup.name = 'OggyRedCar';
  carGroup.position.set(16.2, 0, -0.5);

  const carBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xc91e24,
    metalness: 0.42,
    roughness: 0.24,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  });
  const carChromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9dde2,
    metalness: 0.88,
    roughness: 0.18,
  });
  const carTrimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    roughness: 0.72,
    metalness: 0.15,
  });
  const carSeatMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    bumpMap: tex.fabricBump,
    bumpScale: 0.015,
    roughness: 0.86,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.9, metalness: 0.04 });

  // Chassis, sculpted hood, trunk, doors
  const carLower = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.56, 4.46), carBodyMat);
  carLower.position.y = 0.56;
  carLower.castShadow = true;
  carLower.receiveShadow = true;
  const carHood = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 1.48), carBodyMat);
  carHood.position.set(0, 0.9, 1.38);
  carHood.castShadow = true;
  const carTrunk = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.2, 1.05), carBodyMat);
  carTrunk.position.set(0, 0.89, -1.62);
  carTrunk.castShadow = true;

  // Open convertible cabin walls + interior bench seats + dashboard + steering wheel
  const carSideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 1.8), carBodyMat);
  carSideL.position.set(-1.02, 0.96, -0.2);
  const carSideR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 1.8), carBodyMat);
  carSideR.position.set(1.02, 0.96, -0.2);
  const carFloorIn = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 1.8), carTrimDarkMat);
  carFloorIn.position.set(0, 0.72, -0.2);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.6, 0.26), carSeatMat);
  seatBack.position.set(0, 1.02, -0.95);
  seatBack.rotation.x = -0.14;
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.2, 0.92), carSeatMat);
  seatBase.position.set(0, 0.82, -0.46);
  const dashBoard = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.28, 0.36), carTrimDarkMat);
  dashBoard.position.set(0, 0.96, 0.52);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 16), carTrimDarkMat);
  steerWheel.position.set(-0.46, 1.14, 0.32);
  steerWheel.rotation.x = -0.45;

  // Windshield with chrome frame
  const carWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.56, 0.08), matGlass);
  carWindshield.position.set(0, 1.24, 0.66);
  carWindshield.rotation.x = -0.34;
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.1), carChromeMat);
  wsTop.position.set(0, 1.5, 0.56);
  const wsL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.1), carChromeMat);
  wsL.position.set(-0.94, 1.24, 0.66);
  wsL.rotation.x = -0.34;
  const wsR = wsL.clone();
  wsR.position.x = 0.94;

  // Front & rear chrome bumpers + grille + plate
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.2, 0.22), carChromeMat);
  bumperF.position.set(0, 0.44, 2.26);
  const bumperR = bumperF.clone();
  bumperR.position.z = -2.26;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.08), carChromeMat);
  grille.position.set(0, 0.64, 2.22);

  // Headlight lenses & real dual beams + rear tail lights
  const carHeadlightMats: THREE.MeshStandardMaterial[] = [];
  const carTailLightMats: THREE.MeshStandardMaterial[] = [];
  const carHeadlights: THREE.SpotLight[] = [];
  for (const sx of [-0.78, 0.78] as const) {
    const hlMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0d8,
      emissive: 0xffe8a6,
      emissiveIntensity: 0.0,
      roughness: 0.15,
      metalness: 0.1,
    });
    carHeadlightMats.push(hlMat);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 14), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.72, 2.24);
    carGroup.add(hl);

    const beam = new THREE.SpotLight(0xfff0c4, 0, 26, Math.PI * 0.24, 0.45, 1.3);
    beam.position.set(sx, 0.75, 2.3);
    beam.target.position.set(sx * 0.6, 0.1, 14);
    carGroup.add(beam);
    carGroup.add(beam.target);
    carHeadlights.push(beam);

    const tlMat = new THREE.MeshStandardMaterial({
      color: 0x8f1014,
      emissive: 0xff2222,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    });
    carTailLightMats.push(tlMat);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), tlMat);
    tl.position.set(sx, 0.72, -2.24);
    carGroup.add(tl);
  }

  carGroup.add(
    carLower,
    carHood,
    carTrunk,
    carSideL,
    carSideR,
    carFloorIn,
    seatBack,
    seatBase,
    dashBoard,
    steerWheel,
    carWindshield,
    wsTop,
    wsL,
    wsR,
    bumperF,
    bumperR,
    grille
  );

  // Wheels with separate steering pivots for front pair & alloy rims
  const carFrontWheelPivots: THREE.Group[] = [];
  const carWheelMeshes: THREE.Mesh[] = [];
  for (const [wx, wz, isFront] of [
    [-1.12, 1.38, true],
    [1.12, 1.38, true],
    [-1.12, -1.38, false],
    [1.12, -1.38, false],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.42, wz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 10), carChromeMat);
    rim.rotation.z = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.06, 0.42), carTrimDarkMat);
    wheel.add(rim, spoke);
    pivot.add(wheel);
    carGroup.add(pivot);
    carWheelMeshes.push(wheel);
    if (isFront) carFrontWheelPivots.push(pivot);
  }

  scene.add(carGroup);
  const carCollider = addCol('col_car', 16.2, 0.85, -0.5, 2.4, 1.6, 4.5);
  const carInteractable: Interactable = {
    id: 'car_red',
    kind: 'car',
    label: 'Drive Red Car',
    position: new THREE.Vector3(16.2, 1.0, -0.5),
    radius: 3.6,
    mesh: carGroup,
    colliderId: carCollider.id,
  };
  interactables.push(carInteractable);

  // Garage Workbench & Secret Underground Hatch Portal
  addBox('gar_bench', 19.1, 0.55, -3.5, 1.3, 1.1, 3.6, matMidWood);
  addPortal('portal_garage_bunker', 'Secret Hatch → Bunker', 15.5, 0.05, -4.4, 8, -4.5, -2, 0x39ff14);

  // =========================================================================
  // 4. GROUND FLOOR FURNITURE & INTERACTIVE OBJECTS
  // =========================================================================
  // Living Room (grounded woven rug sitting flush on oak floor!)
  const rug = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.02, 5.2), matRug);
  rug.position.set(-4.5, 0.07, 4.6);
  rug.receiveShadow = true;
  scene.add(rug);

  // Plush emerald sofa (woven fabric bump — zero plastic look!)
  const sofaMat = new THREE.MeshStandardMaterial({
    color: 0x2c6b4d,
    bumpMap: tex.fabricBump,
    bumpScale: 0.024,
    roughness: 0.96,
  });
  addBox('sofa_base', -4.5, 0.45, 7.2, 4.8, 0.9, 1.6, sofaMat, { castShadow: true });
  addBox('sofa_back', -4.5, 1.05, 7.85, 4.8, 0.9, 0.38, sofaMat, { castShadow: true });
  addBox('sofa_arml', -6.8, 0.78, 7.2, 0.38, 0.7, 1.6, sofaMat);
  addBox('sofa_armr', -2.2, 0.78, 7.2, 0.38, 0.7, 1.6, sofaMat);
  hideSpots.push({
    id: 'hide_sofa',
    pos: new THREE.Vector3(-4.5, 0.05, 8.7),
    exitPos: new THREE.Vector3(-1.4, 0.05, 7.2),
    label: 'Behind Sofa',
  });

  // Coffee Table
  addBox('coffee_table', -4.5, 0.35, 4.6, 2.8, 0.7, 1.4, matMidWood, { castShadow: true });
  // TV Stand & Big Screen TV
  addBox('tv_stand', -4.5, 0.4, 1.2, 3.6, 0.8, 0.9, matDarkWood);
  addBox('tv_screen', -4.5, 1.65, 1.05, 3.2, 1.75, 0.14, new THREE.MeshStandardMaterial({
    color: 0x101418,
    emissive: 0x162e26,
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.2,
  }));

  // Brick Fireplace on West Wall with warm animated flame (actual light source)
  addBox('fireplace', -11.1, 1.2, 5, 1.4, 2.4, 3.0, matBrick, { castShadow: true });
  const hearthDark = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.95, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.98 })
  );
  hearthDark.position.set(-10.38, 0.56, 5);
  scene.add(hearthDark);
  const fireOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.72, 8),
    new THREE.MeshBasicMaterial({ color: 0xe66a1c, transparent: true, opacity: 0.92 })
  );
  fireOuter.position.set(-10.22, 0.52, 5);
  const fireInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.46, 7),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  fireInner.position.set(-10.22, 0.44, 5);
  scene.add(fireOuter, fireInner);
  const fireLight = new THREE.PointLight(0xff8c3a, 5.5, 9, 2.0);
  fireLight.position.set(-9.9, 0.85, 5);
  scene.add(fireLight);

  // Room lights + properly oriented wall switches
  addRoomLight('light_living', 'Living Room Light', -4.5, 4.2, 5, 1.9, 1.4, 9.75, 0xffebd0, 9, 0);
  addRoomLight('light_kitchen', 'Kitchen Light', -5, 4.2, -5, -1.2, 1.4, -0.25, 0xf5f9f6, 9, 0);
  addRoomLight('light_bath_g', 'Bathroom Light', 5, 4.2, -7, 2.8, 1.4, -3.75, 0xe8f4f8, 8, 0);
  addRoomLight('light_garage', 'Garage Light', 16, 3.9, 0, 12.24, 1.4, 2.2, 0xf0f4f8, 9, Math.PI / 2);

  // Kitchen Furniture & Openable Fridge!
  addBox('kit_counter_w', -10.8, 0.55, -5.5, 1.8, 1.1, 7.6, matTrim);
  addBox('kit_counter_n', -6.2, 0.55, -9.0, 7.8, 1.1, 1.8, matTrim);
  addBox('kit_stove', -6.5, 0.6, -8.9, 1.8, 1.2, 1.6, matMetal);
  addCupboard('cup_fridge', 'Fridge', -1.8, 0.05, -8.8, 1.6, 2.55, 1.35, 0xd9f2f7, 'z+');
  addCupboard('cup_pantry', 'Kitchen Cupboard', -10.7, 0.05, -0.9, 1.2, 2.1, 1.2, 0xb57c49, 'x+');
  // Dining Table + Chairs
  addBox('dining_table', -5.6, 0.52, -4.6, 3.2, 1.04, 2.0, matMidWood, { castShadow: true });
  for (const [cx, cz] of [
    [-7.6, -4.6],
    [-3.6, -4.6],
  ]) {
    addBox(`chair_${cx}`, cx, 0.38, cz, 0.75, 0.76, 0.75, matDarkWood);
  }

  // Ground Bathroom
  addBox('bath_tub', 6.4, 0.42, -8.4, 2.6, 0.84, 1.6, matTrim);
  addBox('bath_water', 6.4, 0.72, -8.4, 2.1, 0.1, 1.2, new THREE.MeshStandardMaterial({
    color: 0x48cae4,
    roughness: 0.1,
    transparent: true,
    opacity: 0.75,
  }), { collide: false });
  addBox('bath_sink', 3.1, 0.55, -8.9, 1.2, 1.1, 0.9, matTrim);
  addCupboard('cup_bath_g', 'Bathroom Cabinet', 3.2, 0.05, -6.2, 1.0, 1.8, 0.8, 0xf2f7f8, 'x+');

  // Pickupable Food & Props around Ground Floor
  addProp('food_cake', 'Birthday Cake', -5.6, 1.05, -4.6, 'food', 'cake', 35);
  addProp('food_cheese', 'Swiss Cheese', -6.8, 1.05, -4.4, 'food', 'cheese', 25);
  addProp('food_pizza', 'Pizza Slice Box', -10.5, 1.12, -5.0, 'food', 'pizza', 30);
  addProp('food_apple', 'Fresh Apple', -4.8, 1.05, -4.8, 'food', 'apple', 20);
  addProp('prop_cushion', 'Sofa Cushion', -4.5, 0.72, 4.6, 'prop', 'cushion');
  addProp('prop_ball', 'Bouncy Ball', -1.8, 0.08, 6.2, 'prop', 'ball');
  addProp('prop_toolbox', 'Toolbox', 18.8, 1.12, -3.5, 'prop', 'toolbox');

  // =========================================================================
  // 5. STAIRCASE 1 (GROUND -> UPPER) & UPPER FLOOR (Y = 4.6)
  // =========================================================================
  // Staircase runs X: 8.2..11.2, rising as Z goes from +5.8 -> -3.8
  const makeStaircase = (
    id: string,
    xCenter: number,
    width: number,
    zStart: number,
    zEnd: number,
    yStart: number,
    yEnd: number,
    steps = 16
  ) => {
    const dir: 1 | -1 = zEnd > zStart ? 1 : -1;
    const minZ = Math.min(zStart, zEnd);
    const maxZ = Math.max(zStart, zEnd);
    const stepLen = (maxZ - minZ) / steps;
    const stepH = (yEnd - yStart) / steps;

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const cz = zStart + (zEnd - zStart) * t;
      const topY = yStart + (i + 1) * stepH;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(width, stepH, stepLen + 0.06),
        matMidWood
      );
      m.position.set(xCenter, topY - stepH / 2, cz);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    }

    // Railings
    const railLen = Math.hypot(maxZ - minZ, yEnd - yStart);
    const angle = Math.atan2(yEnd - yStart, maxZ - minZ) * (dir === 1 ? -1 : 1);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, railLen), matDarkWood);
    rail.position.set(xCenter - width / 2, (yStart + yEnd) / 2 + 0.9, (zStart + zEnd) / 2);
    rail.rotation.x = angle;
    scene.add(rail);

    stairs.push({
      id,
      minX: xCenter - width / 2,
      maxX: xCenter + width / 2,
      minZ,
      maxZ,
      yStart,
      yEnd,
      axis: 'z',
      dir,
    });
  };

  makeStaircase('stair_1_2', 9.7, 2.8, 5.8, -4.1, 0, 4.6, 16);

  // Upper Floor Slabs (exact non-overlapping cutouts for Staircase 1 & Elevator!)
  addBox('ufloor_west', -4, 4.48, 0, 16, 0.24, 20, matWood, { isFloor: true, receiveShadow: true });
  addBox('ufloor_hall_s', 8, 4.48, 7.9, 8, 0.24, 4.2, matWood, { isFloor: true }); // landing south of stair 1 (X:4..12)
  addBox('ufloor_hall_n', 6, 4.48, -7.8, 4, 0.24, 4.4, matWood, { isFloor: true }); // north hall beside elevator (Z:-10..-5.6)
  addBox('ufloor_hall_mid', 6, 4.48, 0.1, 4, 0.24, 11.4, matWood, { isFloor: true }); // Z:-5.6..5.8
  addBox('ufloor_stair_land', 9.9, 4.48, -5.2, 3.8, 0.24, 2.2, matWood, { isFloor: true }); // bridge from stair top to elevator!

  // Upper Front Balcony (accessible through Balcony Door!)
  addBox('balcony_floor', 0, 4.48, 11.6, 12, 0.24, 3.2, matSidewalk, { isFloor: true, castShadow: true });
  addBox('balcony_rail_f', 0, 5.1, 13.05, 12, 1.0, 0.22, matTrim);
  addBox('balcony_rail_l', -5.9, 5.1, 11.6, 0.22, 1.0, 3.0, matTrim);
  addBox('balcony_rail_r', 5.9, 5.1, 11.6, 0.22, 1.0, 3.0, matTrim);

  // Upper Interior Walls (Master Bedroom vs Guest Playroom vs Hall)
  addBox('upart_bed_ns_w', -4, 6.9, 0, 16, 4.6, 0.28, matWallMint);
  addBox('upart_hall_s', 4, 6.9, 7, 0.28, 4.6, 6, matWallMint);
  addBox('upart_hall_m', 4, 6.9, -0.5, 0.28, 4.6, 5, matWallBlue);
  addBox('upart_hall_n', 4, 6.9, -7.5, 0.28, 4.6, 5, matWallBlue);
  addDoor('door_master', 'Master Bedroom', 4, 4.6, 2, 2.0, 2.8, 'z', 0x4a7c9e, 1);
  addDoor('door_playroom', 'Playroom Door', 4, 4.6, -5, 2.0, 2.8, 'z', 0x6c428f, 1);

  // Master Bedroom Furniture (woven mattress fabric)
  addBox('bed_master_base', -7.2, 5.0, 5.2, 3.8, 0.8, 4.4, matDarkWood, { castShadow: true });
  addBox('bed_master_matt', -7.2, 5.55, 5.2, 3.6, 0.4, 4.2, new THREE.MeshStandardMaterial({
    color: 0x3b6fa0,
    bumpMap: tex.fabricBump,
    bumpScale: 0.02,
    roughness: 0.94,
  }));
  addBox('bed_master_pillow', -7.2, 5.85, 6.8, 2.8, 0.26, 0.8, new THREE.MeshStandardMaterial({
    color: 0xe8e4dc,
    bumpMap: tex.fabricBump,
    bumpScale: 0.015,
    roughness: 0.95,
  }));
  hideSpots.push({
    id: 'hide_master_bed',
    pos: new THREE.Vector3(-7.2, 4.65, 5.2),
    exitPos: new THREE.Vector3(-4.4, 4.65, 5.2),
    label: 'Under Master Bed',
  });
  interactables.push({
    id: 'bed_master_sleep',
    kind: 'bed',
    label: 'Sleep Until Morning',
    position: new THREE.Vector3(-5.2, 5.2, 5.2),
    radius: 3.0,
  });
  addCupboard('cup_wardrobe', 'Oggy Wardrobe', -10.8, 4.62, 1.8, 1.6, 2.8, 2.4, 0x734926, 'x+');
  addRoomLight('light_master', 'Bedroom Light', -4, 8.75, 5, 3.82, 6.0, 4.2, 0xffebd0, 9, Math.PI / 2);

  // Playroom / Guest Bedroom Furniture
  addBox('bed_guest', -7.2, 5.0, -7.6, 3.2, 0.8, 2.2, new THREE.MeshStandardMaterial({
    color: 0xc45e5e,
    bumpMap: tex.fabricBump,
    bumpScale: 0.02,
    roughness: 0.94,
  }));
  hideSpots.push({
    id: 'hide_guest_bed',
    pos: new THREE.Vector3(-7.2, 4.65, -7.6),
    exitPos: new THREE.Vector3(-4.8, 4.65, -6.0),
    label: 'Under Guest Bed',
  });
  interactables.push({
    id: 'bed_guest_sleep',
    kind: 'bed',
    label: 'Sleep Until Morning',
    position: new THREE.Vector3(-5.4, 5.2, -7.2),
    radius: 2.8,
  });
  addBox('desk_guest', -2, 5.15, -8.8, 3.2, 1.1, 1.4, matMidWood);
  addCupboard('cup_toybox', 'Toy Cupboard', -1.8, 4.62, -1.6, 1.6, 1.6, 1.1, 0x38948b, 'z-');
  addRoomLight('light_playroom', 'Playroom Light', -4, 8.75, -5, 3.82, 6.0, -2.6, 0xecf3f9, 9, Math.PI / 2);
  addProp('prop_play_ball', 'Bouncy Ball', -5.2, 4.65, -3.5, 'prop', 'ball');

  // MAGICAL SECRET BOOKSHELF DOOR (slides open to Infinite Space Corridor!)
  const shelfPivot = new THREE.Group();
  shelfPivot.position.set(-11.7, 4.6, -4.5);
  const shelfBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 3.2, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.7 })
  );
  shelfBody.position.y = 1.6;
  shelfPivot.add(shelfBody);
  const bookColors = [0xe63946, 0x457b9d, 0x39ff14, 0xffbe0b, 0x8338ec];
  for (let r = 0; r < 3; r++) {
    for (let b = 0; b < 5; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.56, 0.44),
        new THREE.MeshStandardMaterial({ color: bookColors[(r + b) % bookColors.length], roughness: 0.6 })
      );
      book.position.set(0.28, 0.8 + r * 0.85, -1.0 + b * 0.5);
      shelfPivot.add(book);
    }
  }
  scene.add(shelfPivot);
  const shelfCol = addCol('col_secret_shelf', -11.7, 6.2, -4.5, 0.65, 3.2, 3.0);
  const shelfItem: Interactable = {
    id: 'secret_bookshelf',
    kind: 'secret_door',
    label: 'Secret Bookshelf',
    position: new THREE.Vector3(-10.8, 5.8, -4.5),
    radius: 3.0,
    mesh: shelfPivot,
    state: false,
    colliderId: shelfCol.id,
    basePos: new THREE.Vector3(-11.7, 4.6, -4.5),
    currentAnim: 0,
  };
  interactables.push(shelfItem);
  doorMap.set('secret_bookshelf', shelfItem);

  // =========================================================================
  // 6. STAIRCASE 2 (UPPER -> ROOFTOP) & ROOFTOP TERRACE (Y = 9.2)
  // =========================================================================
  makeStaircase('stair_2_3', 6.0, 2.4, -5.2, 4.4, 4.6, 9.2, 16);

  // Rooftop slabs (closes previous 0.5m sky crack cleanly!)
  addBox('roof_west', -4.2, 9.08, 0, 15.6, 0.28, 20, matRoof, { isFloor: true, castShadow: true });
  addBox('roof_east', 9.9, 9.08, 1.8, 4.2, 0.28, 16.4, matRoof, { isFloor: true, castShadow: true });
  addBox('roof_south', 5.7, 9.08, 7.2, 4.2, 0.28, 5.6, matRoof, { isFloor: true, castShadow: true });
  addBox('roof_north', 5.7, 9.08, -7.8, 4.2, 0.28, 4.4, matRoof, { isFloor: true, castShadow: true });

  // Rooftop Safety Parapet Walls
  addBox('parapet_f', 0, 9.7, 9.85, 24, 1.0, 0.35, matTrim);
  addBox('parapet_b', 0, 9.7, -9.85, 24, 1.0, 0.35, matTrim);
  addBox('parapet_w', -11.85, 9.7, 0, 0.35, 1.0, 20, matTrim);
  addBox('parapet_e', 11.85, 9.7, 0, 0.35, 1.0, 20, matTrim);

  // Rooftop Details: Glass Skylight, AC Unit, Satellite Dish, Portal
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 5.2), matGlass);
  skylight.position.set(-4.5, 9.4, 3);
  scene.add(skylight);
  addBox('ac_unit', -8.8, 9.75, -5.5, 1.8, 1.1, 1.6, matMetal, { castShadow: true });
  const dishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.8, 8), matMetal);
  dishPole.position.set(9.8, 10.1, 7.4);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, 1.1),
    matTrim
  );
  dish.rotation.x = Math.PI * 0.72;
  dish.position.set(9.8, 11.1, 7.4);
  scene.add(dishPole, dish);
  addPortal('portal_roof_infinite', 'Space Portal → Giant Room', -4.5, 9.24, -5.5, -48, 4.75, -4, 0x00f5d4);

  // =========================================================================
  // 7. FUNCTIONAL 4-FLOOR ELEVATOR (Basement -4.6, Ground 0, Upper 4.6, Roof 9.2)
  // =========================================================================
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(10, 0, -8);

  const elevFloorMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 3.2), matMetal);
  elevFloorMesh.position.y = -0.05;
  elevFloorMesh.receiveShadow = true;
  elevatorGroup.add(elevFloorMesh);

  // Sleek neon-framed elevator cage
  const cageMat = new THREE.MeshStandardMaterial({ color: 0x16221b, roughness: 0.35, metalness: 0.75 });
  for (const [px, pz] of [
    [-1.48, -1.48],
    [1.48, -1.48],
    [-1.48, 1.48],
    [1.48, 1.48],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 0.16), cageMat);
    post.position.set(px, 1.55, pz);
    elevatorGroup.add(post);
  }
  const elevRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 3.2), cageMat);
  elevRoof.position.y = 3.1;
  elevatorGroup.add(elevRoof);
  const elevGlow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.1), matNeonGreen);
  elevGlow.position.set(0, 3.0, 1.48);
  elevatorGroup.add(elevGlow);
  scene.add(elevatorGroup);

  const elevatorCollider = addCol('col_elevator_floor', 10, -0.05, -8, 3.2, 0.24, 3.2, { isFloor: true });

  // Call/Ride buttons on every floor
  elevatorFloorYs.forEach((fy, idx) => {
    const nextFloor = (idx + 1) % 4;
    const floorNames = ['Basement', 'Ground', 'Upper', 'Rooftop'];
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.12), matNeonGreen);
    btn.position.set(8.25, fy + 1.35, -6.4);
    scene.add(btn);
    interactables.push({
      id: `elevator_btn_${idx}`,
      kind: 'elevator',
      label: `Elevator → ${floorNames[nextFloor]}`,
      position: new THREE.Vector3(9.4, fy + 1.2, -7.2),
      radius: 2.8,
      floorTarget: nextFloor,
    });
  });

  // =========================================================================
  // 8. INFINITE SPACE HOUSE WING (WEST OF UPPER FLOOR, Y = 4.6)
  // =========================================================================
  // Endless neon-lit corridor (X: -40 to -12, Z: -6.5 to -2.5)
  addBox('inf_cor_floor', -26, 4.48, -4.5, 28, 0.24, 4.4, matInfinite, { isFloor: true });
  addBox('inf_cor_wall_n', -26, 6.9, -6.7, 28, 4.8, 0.3, new THREE.MeshStandardMaterial({ color: 0x0b1611, roughness: 0.4 }));
  addBox('inf_cor_wall_s', -26, 6.9, -2.3, 28, 4.8, 0.3, new THREE.MeshStandardMaterial({ color: 0x0b1611, roughness: 0.4 }));
  addBox('inf_cor_ceil', -26, 9.2, -4.5, 28, 0.24, 4.6, new THREE.MeshStandardMaterial({ color: 0x07100c, roughness: 0.5 }));
  for (let ax = -14; ax >= -38; ax -= 4) {
    const archMat = ax % 8 === 0 ? matNeonGreen : matNeonCyan;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 0.18), archMat);
    postL.position.set(ax, 6.8, -6.4);
    const postR = postL.clone();
    postR.position.z = -2.6;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 4.0), archMat);
    top.position.set(ax, 8.95, -4.5);
    scene.add(postL, postR, top);
  }
  const infCorLight = new THREE.PointLight(0x88d4a2, 8, 22, 2.0);
  infCorLight.position.set(-26, 8.2, -4.5);
  scene.add(infCorLight);

  // GIANT ROOM (Oggy feels tiny!) X: -60 to -40, Z: -14 to +6, Y = 4.6
  addBox('giant_floor', -50, 4.48, -4, 20, 0.24, 20, matInfinite, { isFloor: true });
  addBox('giant_ceil', -50, 16.7, -4, 20, 0.3, 20, new THREE.MeshStandardMaterial({ color: 0x0f0e1c, roughness: 0.9 }), { collide: false });
  addBox('giant_wall_w', -60, 10.6, -4, 0.4, 12.2, 20, new THREE.MeshStandardMaterial({ color: 0x161229, roughness: 0.85 }));
  addBox('giant_wall_n', -50, 10.6, -14, 20, 12.2, 0.4, new THREE.MeshStandardMaterial({ color: 0x161229, roughness: 0.85 }));
  addBox('giant_wall_es', -40, 10.6, 1.8, 0.4, 12.2, 8.4, new THREE.MeshStandardMaterial({ color: 0x161229, roughness: 0.85 }));
  addBox('giant_wall_en', -40, 10.6, -10.3, 0.4, 12.2, 7.6, new THREE.MeshStandardMaterial({ color: 0x161229, roughness: 0.85 }));
  // Colossal Giant Chair
  addBox('giant_seat', -54, 8.2, -8, 5.2, 0.7, 5.2, matMidWood);
  addBox('giant_back', -56.2, 12.5, -8, 0.7, 8.2, 5.2, matMidWood);
  for (const [lx, lz] of [
    [-56.1, -10.1],
    [-51.9, -10.1],
    [-56.1, -5.9],
    [-51.9, -5.9],
  ]) {
    addBox(`gleg_${lx}_${lz}`, lx, 6.4, lz, 0.7, 3.6, 0.7, matDarkWood);
  }
  // Colossal Teacup
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 1.6, 3.2, 20),
    new THREE.MeshStandardMaterial({ color: 0xe6ddd8, roughness: 0.32 })
  );
  cup.position.set(-46, 6.2, -10);
  scene.add(cup);
  addCol('col_giant_cup', -46, 6.2, -10, 3.8, 3.2, 3.8);
  const giantLight = new THREE.PointLight(0xd4f0e4, 11, 28, 1.8);
  giantLight.position.set(-50, 13, -4);
  scene.add(giantLight);

  // Cosmic Zero-G Mirror Chamber (X: -60 to -40, Z: +6 to +22, Y = 4.6)
  addBox('cosmic_floor', -50, 4.48, 14, 20, 0.24, 16, matInfinite, { isFloor: true });
  addBox('cosmic_wall_w', -60, 10.6, 14, 0.4, 12.2, 16, new THREE.MeshStandardMaterial({ color: 0x0b0f1f, roughness: 0.55, metalness: 0.25 }));
  addBox('cosmic_wall_e', -40, 10.6, 14, 0.4, 12.2, 16, new THREE.MeshStandardMaterial({ color: 0x0b0f1f, roughness: 0.55, metalness: 0.25 }));
  addBox('cosmic_wall_s', -50, 10.6, 22, 20, 12.2, 0.4, new THREE.MeshStandardMaterial({ color: 0x0b0f1f, roughness: 0.55, metalness: 0.25 }));

  // Floating rotating cosmic sculptures (store baseY so they never drift away!)
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(
      i % 2 === 0 ? new THREE.OctahedronGeometry(0.95, 0) : new THREE.TorusKnotGeometry(0.65, 0.18, 36, 8),
      i % 3 === 0 ? matNeonGreen : i % 3 === 1 ? matNeonCyan : matNeonPurple
    );
    const by = 7.8 + Math.floor(i / 3) * 2.4;
    orb.position.set(-55 + (i % 3) * 5, by, 11 + Math.floor(i / 3) * 6);
    orb.userData.baseY = by;
    scene.add(orb);
    floatingCosmicObjects.push(orb);
  }
  addPortal('portal_cosmic_home', 'Portal → Living Room', -50, 4.62, 18.5, -2.5, 0.2, 4.6, 0x805ad5);

  // Bouncy Trampoline in Cosmic Chamber
  const cosmicTramp = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.24, 20),
    new THREE.MeshStandardMaterial({ color: 0x2f855a, emissive: 0x1d5c3c, emissiveIntensity: 0.18, roughness: 0.72 })
  );
  cosmicTramp.position.set(-50, 4.74, 11);
  scene.add(cosmicTramp);
  interactables.push({
    id: 'tramp_cosmic',
    kind: 'trampoline',
    label: 'Zero-G Bounce Pad',
    position: new THREE.Vector3(-50, 4.9, 11),
    radius: 1.8,
  });

  // =========================================================================
  // 9. UNDERGROUND TUNNELS & SECRET BUNKER (Y = -4.6, FULLY ENCLOSED)
  // =========================================================================
  // Secret Bunker Room (X: +2 to +14, Z: -12 to +2)
  addBox('bunker_floor', 8, -4.72, -5, 12, 0.24, 14, matTunnel, { isFloor: true });
  addBox('bunker_ceil', 8, -1.0, -5, 12, 0.2, 14, matTunnel, { collide: false });
  addBox('bunker_wall_e', 14, -2.8, -5, 0.4, 3.8, 14, matTunnel);
  addBox('bunker_wall_n', 8, -2.8, -12, 12, 3.8, 0.4, matTunnel);
  addBox('bunker_wall_s', 8, -2.8, 2, 12, 3.8, 0.4, matTunnel);
  addBox('bunker_wall_ws', 2, -2.8, -1.5, 0.4, 3.8, 7, matTunnel);
  addBox('bunker_wall_wn', 2, -2.8, -10.5, 0.4, 3.8, 3, matTunnel);
  const bunkerLight = new THREE.PointLight(0xa3d9b1, 9, 18, 2.0);
  bunkerLight.position.set(7.5, -1.8, -4);
  scene.add(bunkerLight);

  // Bunker consoles & golden cheese trophy
  addBox('bunker_console', 12.6, -3.9, -4, 1.4, 1.5, 4.2, matMetal);
  const screenStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 3.2), matNeonGreen);
  screenStrip.position.set(11.88, -3.6, -4);
  scene.add(screenStrip);
  addProp('food_bunker_cheese', 'Golden Cheese', 6.5, -4.55, -2.2, 'food', 'cheese', 50);

  // Brick Sewer Tunnel West & North (now with solid tunnel ceilings so no sky/rain leaks in!)
  addBox('tun_w_floor', -13, -4.72, -7, 30, 0.24, 4.2, matTunnel, { isFloor: true });
  addBox('tun_w_ceil', -13, -1.0, -7, 30, 0.24, 4.6, matTunnel, { collide: false });
  addBox('tun_w_n', -13, -2.8, -9.1, 30, 3.8, 0.3, matTunnel);
  addBox('tun_w_s', -13, -2.8, -4.9, 30, 3.8, 0.3, matTunnel);
  addBox('tun_n_floor', -26, -4.72, -21.5, 4.4, 0.24, 25, matTunnel, { isFloor: true });
  addBox('tun_n_ceil', -26, -1.0, -21.5, 4.8, 0.24, 25, matTunnel, { collide: false });
  addBox('tun_n_w', -28.2, -2.8, -21.5, 0.3, 3.8, 25, matTunnel);
  addBox('tun_n_e', -23.8, -2.8, -21.5, 0.3, 3.8, 25, matTunnel);
  addBox('tun_n_end', -26, -2.8, -34, 4.4, 3.8, 0.3, matTunnel);
  const tunLight1 = new THREE.PointLight(0xb2d8b8, 9, 22, 2.0);
  tunLight1.position.set(-18, -2.0, -7);
  scene.add(tunLight1);
  addPortal('portal_tunnel_park', 'Ladder → Town Park', -26, -4.58, -31.8, -26, 0.2, -33.5, 0x38b84a);
  addPortal('portal_park_tunnel', 'Manhole → Secret Tunnel', -26, 0.04, -35.8, -26, -4.4, -29.5, 0x38b84a);

  // =========================================================================
  // 10. BACKYARD GARDEN & SWIMMING POOL (Z: -30 to -10)
  // =========================================================================
  const poolBounds = { minX: -8, maxX: 8, minZ: -24, maxZ: -15, surfaceY: -0.05 };

  // Pool deck tiling around pool
  const deckMat = matSidewalk;
  addBox('deck_s', 0, 0.04, -12.5, 22, 0.14, 5, deckMat, { isFloor: true });
  addBox('deck_n', 0, 0.04, -25.8, 22, 0.14, 3.6, deckMat, { isFloor: true });
  addBox('deck_w', -9.5, 0.04, -19.5, 3, 0.14, 9, deckMat, { isFloor: true });
  addBox('deck_e', 9.5, 0.04, -19.5, 3, 0.14, 9, deckMat, { isFloor: true });

  // Pool basin floor & inner tile walls (no gaps under pool coping!)
  const poolTileMat = new THREE.MeshStandardMaterial({
    color: 0x0b6e99,
    bumpMap: tex.tileBump,
    bumpScale: 0.02,
    roughness: 0.48,
  });
  addBox('pool_basin', 0, -1.05, -19.5, 16, 0.16, 9, poolTileMat, { isFloor: true });
  addBox('pool_wall_s', 0, -0.49, -15.05, 16, 1.12, 0.14, poolTileMat, { collide: false });
  addBox('pool_wall_n', 0, -0.49, -23.95, 16, 1.12, 0.14, poolTileMat, { collide: false });
  addBox('pool_wall_w', -7.95, -0.49, -19.5, 0.14, 1.12, 9, poolTileMat, { collide: false });
  addBox('pool_wall_e', 7.95, -0.49, -19.5, 0.14, 1.12, 9, poolTileMat, { collide: false });

  // Translucent shimmering pool water surface (depthWrite false prevents sorting flicker!)
  const waterMat = new THREE.MeshPhysicalMaterial({
    map: tex.poolWater,
    color: 0x1e9ec0,
    transparent: true,
    opacity: 0.66,
    roughness: 0.1,
    metalness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const waterSurfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), waterMat);
  waterSurfaceMesh.rotation.x = -Math.PI / 2;
  waterSurfaceMesh.position.set(0, poolBounds.surfaceY, -19.5);
  waterSurfaceMesh.renderOrder = 2;
  scene.add(waterSurfaceMesh);

  // Lounge chairs (natural sage fabric pads — no neon green!) & umbrella
  const patioPadMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e52,
    bumpMap: tex.fabricBump,
    bumpScale: 0.018,
    roughness: 0.94,
  });
  for (const lx of [-5, 0, 5]) {
    addBox(`lounge_${lx}`, lx, 0.25, -26.2, 1.3, 0.5, 2.4, matTrim);
    addBox(`lounge_pad_${lx}`, lx, 0.52, -26.2, 1.1, 0.12, 2.2, patioPadMat);
  }
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), matMetal);
  umbPole.position.set(2.5, 1.3, -26.2);
  const umbTop = new THREE.Mesh(
    new THREE.ConeGeometry(1.9, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: 0xb84347, bumpMap: tex.fabricBump, bumpScale: 0.015, roughness: 0.9 })
  );
  umbTop.position.set(2.5, 2.65, -26.2);
  scene.add(umbPole, umbTop);

  // Garden Trampoline (realistic woven dark mat with muted green safety rim)
  const trampFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 0.55, 20),
    new THREE.MeshStandardMaterial({ color: 0x22382c, roughness: 0.72, metalness: 0.25 })
  );
  trampFrame.position.set(14, 0.28, -20);
  const trampMatMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e242b, bumpMap: tex.fabricBump, bumpScale: 0.02, roughness: 0.92 })
  );
  trampMatMesh.position.set(14, 0.56, -20);
  scene.add(trampFrame, trampMatMesh);
  interactables.push({
    id: 'tramp_garden',
    kind: 'trampoline',
    label: 'Garden Trampoline',
    position: new THREE.Vector3(14, 0.6, -20),
    radius: 2.2,
  });

  // Backyard Garden Fence (with rear gate opening at X: -3..+3)
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0xc2aa8c,
    bumpMap: tex.woodBump,
    bumpScale: 0.024,
    roughness: 0.9,
  });
  addBox('fence_w', -19.5, 0.9, -20, 0.35, 1.8, 20, fenceMat);
  addBox('fence_e', 19.5, 0.9, -20, 0.35, 1.8, 20, fenceMat);
  addBox('fence_nl', -11.5, 0.9, -30, 16, 1.8, 0.35, fenceMat);
  addBox('fence_nr', 11.5, 0.9, -30, 16, 1.8, 0.35, fenceMat);

  // =========================================================================
  // 11. TOWN PARK & PLAYGROUND (NORTH OF GARDEN, Z: -40 to -30)
  // =========================================================================
  // Stone Fountain
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.65, 20), matSidewalk);
  fBase.position.set(0, 0.32, -35.5);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.55, 18), waterMat);
  fWater.position.set(0, 0.38, -35.5);
  fWater.renderOrder = 2;
  const fSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 2.1, 12), matSidewalk);
  fSpire.position.set(0, 1.2, -35.5);
  scene.add(fBase, fWater, fSpire);
  addCol('col_fountain', 0, 0.6, -35.5, 5.4, 1.2, 5.4);

  // Park Benches
  for (const bx of [-6.5, 6.5]) {
    addBox(`bench_${bx}`, bx, 0.42, -35.5, 2.2, 0.84, 0.7, matMidWood, { castShadow: true });
  }

  // Playground Slide & Swing Set
  const slideG = new THREE.Group();
  slideG.position.set(-14, 0, -35.5);
  const slidePlat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 2.0), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 }));
  slidePlat.position.set(0, 1.2, 0);
  const slideChute = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 4.2), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 }));
  slideChute.rotation.x = 0.56;
  slideChute.position.set(0, 1.25, 2.5);
  slideG.add(slidePlat, slideChute);
  scene.add(slideG);
  addCol('col_slide', -14, 1.2, -35.5, 2.1, 2.4, 2.1);

  const swingFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
  swingFrame.position.set(14, 3.0, -35.5);
  scene.add(swingFrame);
  for (const sx of [12.1, 15.9]) {
    const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.3, 8), matMetal);
    leg1.position.set(sx, 1.5, -34.8);
    leg1.rotation.x = -0.22;
    const leg2 = leg1.clone();
    leg2.position.z = -36.2;
    leg2.rotation.x = 0.22;
    scene.add(leg1, leg2);
  }

  // =========================================================================
  // 12. FULLY ENTERABLE NEIGHBORING HOUSES & SHOPS (AZ MART + SWEET BAKERY)
  // =========================================================================
  const addPainting = (x: number, y: number, z: number, rotY: number, bgHex: number, accentHex: number) => {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    pg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 0.09), matDarkWood);
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 0.98),
      new THREE.MeshStandardMaterial({ color: bgHex, roughness: 0.72 })
    );
    canvas.position.z = 0.052;
    const motif = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 16),
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.58 })
    );
    motif.position.set(0.18, 0.08, 0.06);
    pg.add(frame, canvas, motif);
    scene.add(pg);
  };

  const addPottedPlant = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.24, 0.52, 12),
      new THREE.MeshStandardMaterial({ color: 0x9e513e, bumpMap: tex.stuccoBump, bumpScale: 0.015, roughness: 0.92 })
    );
    pot.position.y = 0.26;
    const soil = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1b, roughness: 0.98 })
    );
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.525;
    g.add(pot, soil);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x357a48, roughness: 0.78 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), leafMat);
      leaf.scale.set(0.65, 1.5, 0.4);
      leaf.position.set(Math.cos(a) * 0.18, 0.82, Math.sin(a) * 0.18);
      leaf.rotation.z = -Math.cos(a) * 0.45;
      leaf.rotation.x = Math.sin(a) * 0.45;
      g.add(leaf);
    }
    scene.add(g);
  };

  const addShopDoor = (
    id: string,
    label: string,
    hingeX: number,
    yBase: number,
    hingeZ: number,
    width: number,
    height: number,
    frameColor: number,
    swingDir = 1
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, yBase, hingeZ);
    const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.48, metalness: 0.2 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.26, height - 0.28, 0.06), matGlass);
    glass.position.set((width / 2) * swingDir, height / 2, 0);
    glass.renderOrder = 2;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, 0.12), frameMat);
    topBar.position.set((width / 2) * swingDir, height - 0.08, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, 0.12), frameMat);
    botBar.position.set((width / 2) * swingDir, 0.12, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, height, 0.12), frameMat);
    sideL.position.set(0.07 * swingDir, height / 2, 0);
    const sideR = sideL.clone();
    sideR.position.x = (width - 0.07) * swingDir;
    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, 0.07, 0.22), matChrome);
    pushBar.position.set((width / 2) * swingDir, 1.05, 0);
    pivot.add(glass, topBar, botBar, sideL, sideR, pushBar);
    scene.add(pivot);

    const col = addCol(
      `col_${id}`,
      hingeX + (width / 2) * swingDir,
      yBase + height / 2,
      hingeZ,
      width,
      height,
      0.16
    );
    const obj: Interactable = {
      id,
      kind: 'door',
      label,
      position: new THREE.Vector3(hingeX + (width / 2) * swingDir, yBase + 1.1, hingeZ),
      radius: 2.8,
      mesh: pivot,
      state: false,
      colliderId: col.id,
      baseRotY: 0,
      currentAnim: 0,
    };
    interactables.push(obj);
    doorMap.set(id, obj);
  };

  const addHouseBed = (id: string, cx: number, cz: number, blanketColor: number, rotZ = false) => {
    const bw = rotZ ? 2.2 : 3.2;
    const bd = rotZ ? 3.2 : 2.2;
    addBox(`${id}_frame`, cx, 0.36, cz, bw, 0.62, bd, matDarkWood, { castShadow: true });
    addBox(
      `${id}_matt`,
      cx,
      0.74,
      cz,
      bw - 0.18,
      0.24,
      bd - 0.18,
      new THREE.MeshStandardMaterial({
        color: blanketColor,
        bumpMap: tex.fabricBump,
        bumpScale: 0.02,
        roughness: 0.94,
      })
    );
    addBox(
      `${id}_pillow`,
      rotZ ? cx : cx - bw * 0.3,
      0.92,
      rotZ ? cz - bd * 0.3 : cz,
      rotZ ? bw * 0.72 : 0.62,
      0.16,
      rotZ ? 0.62 : bd * 0.72,
      new THREE.MeshStandardMaterial({ color: 0xeae6de, bumpMap: tex.fabricBump, bumpScale: 0.015, roughness: 0.95 })
    );
    hideSpots.push({
      id: `hide_${id}`,
      pos: new THREE.Vector3(cx, 0.08, cz),
      exitPos: new THREE.Vector3(cx + (rotZ ? 1.8 : 0), 0.08, cz + (rotZ ? 0 : 1.8)),
      label: `Under Bed`,
    });
    interactables.push({
      id: `${id}_sleep`,
      kind: 'bed',
      label: 'Sleep Until Morning',
      position: new THREE.Vector3(cx, 0.8, cz),
      radius: 2.9,
    });
  };

  const addSimpleRug = (cx: number, cz: number, w: number, d: number, colorHex: number) => {
    const rMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.022, d),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        bumpMap: tex.fabricBump,
        bumpScale: 0.024,
        roughness: 0.97,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    rMesh.position.set(cx, 0.098, cz);
    rMesh.receiveShadow = true;
    scene.add(rMesh);
  };

  const buildEnterableHouse = (
    id: string,
    label: string,
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    wallMat: THREE.Material,
    roofColor: number,
    doorFacing: 'x+' | 'x-' | 'z+' | 'z-',
    doorColor: number
  ) => {
    const wt = 0.34;
    const doorW = 2.8;
    const doorH = 3.2;

    // Raised floor slab cleanly above ground (-0.04) and sidewalks (0.07)
    addBox(`${id}_floor`, cx, 0.025, cz, w - 0.1, 0.12, d - 0.1, matWood, { isFloor: true, collide: false });
    // Solid ceiling slab prevents sky/rain leaks & blocks upward camera clipping
    addBox(`${id}_ceil`, cx, h - 0.12, cz, w - 0.1, 0.24, d - 0.1, matTrim, { isFloor: true });

    // Build 4 exterior walls with doorway opening on the street-facing side
    const buildSplitWallZ = (wz: number, tag: string) => {
      const sideW = (w - doorW) / 2;
      addBox(`${id}_${tag}_l`, cx - doorW / 2 - sideW / 2, h / 2, wz, sideW, h, wt, wallMat, { castShadow: true });
      addBox(`${id}_${tag}_r`, cx + doorW / 2 + sideW / 2, h / 2, wz, sideW, h, wt, wallMat, { castShadow: true });
      addBox(`${id}_${tag}_t`, cx, doorH + (h - doorH) / 2, wz, doorW, h - doorH, wt, wallMat, { castShadow: true });
      // Trim casing
      addBox(`${id}_${tag}_jl`, cx - doorW / 2, doorH / 2, wz, 0.14, doorH, wt + 0.08, matTrim, { collide: false });
      addBox(`${id}_${tag}_jr`, cx + doorW / 2, doorH / 2, wz, 0.14, doorH, wt + 0.08, matTrim, { collide: false });
      addBox(`${id}_${tag}_jt`, cx, doorH + 0.07, wz, doorW + 0.28, 0.14, wt + 0.08, matTrim, { collide: false });
    };
    const buildSplitWallX = (wx: number, tag: string) => {
      const sideD = (d - doorW) / 2;
      addBox(`${id}_${tag}_n`, wx, h / 2, cz - doorW / 2 - sideD / 2, wt, h, sideD, wallMat, { castShadow: true });
      addBox(`${id}_${tag}_s`, wx, h / 2, cz + doorW / 2 + sideD / 2, wt, h, sideD, wallMat, { castShadow: true });
      addBox(`${id}_${tag}_t`, wx, doorH + (h - doorH) / 2, cz, wt, h - doorH, doorW, wallMat, { castShadow: true });
      // Trim casing
      addBox(`${id}_${tag}_jn`, wx, doorH / 2, cz - doorW / 2, wt + 0.08, doorH, 0.14, matTrim, { collide: false });
      addBox(`${id}_${tag}_js`, wx, doorH / 2, cz + doorW / 2, wt + 0.08, doorH, 0.14, matTrim, { collide: false });
      addBox(`${id}_${tag}_jt`, wx, doorH + 0.07, cz, wt + 0.08, 0.14, doorW + 0.28, matTrim, { collide: false });
    };

    const northZ = cz - d / 2 + wt / 2;
    const southZ = cz + d / 2 - wt / 2;
    const westX = cx - w / 2 + wt / 2;
    const eastX = cx + w / 2 - wt / 2;

    if (doorFacing === 'z-') {
      buildSplitWallZ(northZ, 'wn');
      addDoor(`door_${id}`, `${label} Door`, cx - doorW / 2, 0.085, northZ, doorW, doorH, 'x', doorColor, 1);
      addWindow(cx - w * 0.31, 2.35, cz - d / 2 - 0.04, 1.8, 1.4, Math.PI);
      addWindow(cx + w * 0.31, 2.35, cz - d / 2 - 0.04, 1.8, 1.4, Math.PI);
    } else {
      addBox(`${id}_wn`, cx, h / 2, northZ, w, h, wt, wallMat, { castShadow: true });
    }

    if (doorFacing === 'z+') {
      buildSplitWallZ(southZ, 'ws');
      addDoor(`door_${id}`, `${label} Door`, cx - doorW / 2, 0.085, southZ, doorW, doorH, 'x', doorColor, 1);
      addWindow(cx - w * 0.31, 2.35, cz + d / 2 + 0.04, 1.8, 1.4, 0);
      addWindow(cx + w * 0.31, 2.35, cz + d / 2 + 0.04, 1.8, 1.4, 0);
    } else {
      addBox(`${id}_ws`, cx, h / 2, southZ, w, h, wt, wallMat, { castShadow: true });
    }

    if (doorFacing === 'x-') {
      buildSplitWallX(westX, 'ww');
      addDoor(`door_${id}`, `${label} Door`, westX, 0.085, cz - doorW / 2, doorW, doorH, 'z', doorColor, 1);
      addWindow(cx - w / 2 - 0.04, 2.35, cz - d * 0.3, 1.8, 1.4, -Math.PI / 2);
      addWindow(cx - w / 2 - 0.04, 2.35, cz + d * 0.3, 1.8, 1.4, -Math.PI / 2);
    } else {
      addBox(`${id}_ww`, westX, h / 2, cz, wt, h, d - wt * 2, wallMat, { castShadow: true });
    }

    if (doorFacing === 'x+') {
      buildSplitWallX(eastX, 'we');
      addDoor(`door_${id}`, `${label} Door`, eastX, 0.085, cz - doorW / 2, doorW, doorH, 'z', doorColor, 1);
      addWindow(cx + w / 2 + 0.04, 2.35, cz - d * 0.3, 1.8, 1.4, Math.PI / 2);
      addWindow(cx + w / 2 + 0.04, 2.35, cz + d * 0.3, 1.8, 1.4, Math.PI / 2);
    } else {
      addBox(`${id}_we`, eastX, h / 2, cz, wt, h, d - wt * 2, wallMat, { castShadow: true });
    }

    // Overhanging hip roof with realistic matte shingles
    const roofEave = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.85, 0.24, d + 0.85),
      matDarkWood
    );
    roofEave.position.set(cx, h + 0.08, cz);
    roofEave.castShadow = true;
    scene.add(roofEave);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.78, 3.4, 4),
      new THREE.MeshStandardMaterial({
        color: roofColor,
        bumpMap: tex.brickBump,
        bumpScale: 0.032,
        roughness: 0.86,
      })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(cx, h + 1.82, cz);
    roof.castShadow = true;
    scene.add(roof);

    // Ceiling lamp + wall switch right inside the doorway
    const swPos =
      doorFacing === 'z-'
        ? [cx + 1.9, 1.4, northZ + 0.24, Math.PI]
        : doorFacing === 'z+'
        ? [cx + 1.9, 1.4, southZ - 0.24, 0]
        : doorFacing === 'x-'
        ? [westX + 0.24, 1.4, cz + 1.9, Math.PI / 2]
        : [eastX - 0.24, 1.4, cz + 1.9, -Math.PI / 2];
    addRoomLight(
      `light_${id}`,
      `${label} Light`,
      cx,
      h - 0.44,
      cz,
      swPos[0],
      swPos[1],
      swPos[2],
      0xffebd0,
      8.5,
      swPos[3]
    );
  };

  // --- 12A. Bob's House (Brick, East of road X=34, door faces West toward road!) ---
  buildEnterableHouse('house_bob', "Bob's House", 48, 0, 12, 5.2, 11, matBrick, 0x4b5563, 'x-', 0x5c3620);
  addBox('walk_bob', 41.0, 0.025, 0, 2.2, 0.08, 3.2, matSidewalk, { collide: false });
  addSimpleRug(46.8, 1.0, 4.4, 3.4, 0x3b4d42);
  addBox('bob_sofa', 47.2, 0.48, 3.8, 3.8, 0.85, 1.3, new THREE.MeshStandardMaterial({ color: 0x35495e, bumpMap: tex.fabricBump, bumpScale: 0.022, roughness: 0.95 }), { castShadow: true });
  addBox('bob_coffee', 47.2, 0.34, 1.6, 2.2, 0.62, 1.1, matMidWood);
  addBox('bob_tv_stand', 47.2, 0.4, -4.2, 3.0, 0.78, 0.8, matDarkWood);
  addBox('bob_tv', 47.2, 1.45, -4.3, 2.4, 1.3, 0.12, new THREE.MeshStandardMaterial({ color: 0x101418, roughness: 0.18, metalness: 0.25 }));
  addBox('bob_table', 51.4, 0.5, -2.6, 2.4, 0.96, 1.5, matMidWood);
  addBox('bob_chair1', 51.4, 0.36, -1.2, 0.7, 0.72, 0.7, matDarkWood);
  addHouseBed('bob_bed', 51.6, 2.8, 0x4a6b53, true);
  addPainting(53.55, 2.5, 0, -Math.PI / 2, 0x263848, 0xc79248);
  addPottedPlant(43.2, 0.085, 4.2);

  // --- 12B. Olivia's House (Dusty Rose, South of street Z=24, door faces North!) ---
  const matOlivia = new THREE.MeshStandardMaterial({ map: tex.exteriorStucco, color: 0xedd4df, bumpMap: tex.stuccoBump, bumpScale: 0.032, roughness: 0.91 });
  buildEnterableHouse('house_olivia', "Olivia's House", -2, 41, 13, 5.0, 10, matOlivia, 0x6f4264, 'z-', 0x85496d);
  addBox('walk_olivia', -2, 0.025, 33.0, 3.2, 0.08, 6.2, matSidewalk, { collide: false });
  addSimpleRug(-2, 40.6, 4.8, 3.4, 0x8a6476);
  addBox('oli_sofa', -5.4, 0.46, 40.8, 1.3, 0.84, 3.4, new THREE.MeshStandardMaterial({ color: 0x6c8c7c, bumpMap: tex.fabricBump, bumpScale: 0.022, roughness: 0.95 }), { castShadow: true });
  addBox('oli_table', -2.6, 0.38, 40.8, 1.8, 0.68, 1.4, matMidWood);
  addProp('food_olivia_cake', 'Tea Cake', -2.6, 0.74, 40.8, 'food', 'cake', 25);
  addBox('oli_desk', 2.6, 0.5, 38.4, 1.8, 0.96, 1.0, matMidWood);
  addHouseBed('oli_bed', 1.8, 43.4, 0x8a6aa8, false);
  addPainting(-2, 2.4, 45.55, Math.PI, 0x422d44, 0xe8b5cc);
  addPottedPlant(-7.2, 0.085, 37.6);

  // --- 12C. Sunny Villa (Warm Ochre, South of street Z=24, door faces North!) ---
  const matYellow = new THREE.MeshStandardMaterial({ map: tex.exteriorStucco, color: 0xedd98c, bumpMap: tex.stuccoBump, bumpScale: 0.032, roughness: 0.9 });
  buildEnterableHouse('house_yellow', 'Sunny Villa', 21, 41, 11, 5.8, 10, matYellow, 0xa65329, 'z-', 0x8f562e);
  addBox('walk_yellow', 21, 0.025, 33.0, 3.2, 0.08, 6.2, matSidewalk, { collide: false });
  addSimpleRug(19.6, 40.2, 4.2, 3.2, 0x99583d);
  addBox('yel_sofa', 17.8, 0.46, 40.4, 1.3, 0.84, 3.2, new THREE.MeshStandardMaterial({ color: 0x7d5840, bumpMap: tex.fabricBump, bumpScale: 0.022, roughness: 0.95 }));
  addBox('yel_table', 20.6, 0.48, 39.8, 2.2, 0.92, 1.3, matMidWood);
  addBox('yel_counter', 24.8, 0.55, 39.2, 1.3, 1.1, 3.4, matTrim);
  addCupboard('cup_yellow_fridge', 'Fridge', 24.8, 0.085, 42.0, 1.3, 2.3, 1.2, 0xe0eceb, 'x-');
  addHouseBed('yel_bed', 19.0, 44.0, 0xc28a3e, false);
  addPainting(21, 2.6, 45.55, Math.PI, 0x4f3520, 0xe6b963);
  addPottedPlant(25.0, 0.085, 37.2);

  // --- 12D. West Cottage (Slate Blue, West of road X=-34, door faces East toward road!) ---
  const matWest = new THREE.MeshStandardMaterial({ map: tex.exteriorStucco, color: 0xb8cddf, bumpMap: tex.stuccoBump, bumpScale: 0.032, roughness: 0.9 });
  buildEnterableHouse('house_west', 'West Cottage', -47, 4, 11, 5.4, 12, matWest, 0x2f4868, 'x+', 0x385778);
  addBox('walk_west', -40.7, 0.025, 4, 2.0, 0.08, 3.2, matSidewalk, { collide: false });
  addSimpleRug(-46.8, 4.0, 4.2, 4.0, 0x3c526e);
  addBox('west_sofa', -48.6, 0.46, 7.6, 3.4, 0.84, 1.3, new THREE.MeshStandardMaterial({ color: 0x49617a, bumpMap: tex.fabricBump, bumpScale: 0.022, roughness: 0.95 }));
  addBox('west_coffee', -48.6, 0.34, 5.4, 2.0, 0.62, 1.1, matMidWood);
  addBox('west_desk', -51.0, 0.5, 0.4, 1.2, 0.96, 2.4, matMidWood);
  addHouseBed('west_bed', -46.8, 0.2, 0x3b658c, false);
  addPainting(-52.05, 2.5, 4.0, Math.PI / 2, 0x243447, 0x7aa4cc);
  addPottedPlant(-43.0, 0.085, 8.6);

  // --- 12E. AZ MART Mini-Market (Fully Enterable Store at -21, 40, facing North!) ---
  const martWallMat = new THREE.MeshStandardMaterial({ color: 0x212a26, bumpMap: tex.stuccoBump, bumpScale: 0.022, roughness: 0.86 });
  const martIntWall = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, bumpMap: tex.stuccoBump, bumpScale: 0.015, roughness: 0.9 });
  addBox('azmart_floor', -21, 0.025, 40, 10.9, 0.12, 9.9, matKitchen, { isFloor: true, collide: false });
  addBox('azmart_ceil', -21, 5.08, 40, 11.0, 0.24, 10.0, martIntWall, { isFloor: true });
  addBox('azmart_apron', -21, 0.025, 32.5, 11.4, 0.08, 5.2, matSidewalk, { collide: false });

  // Outer walls + storefront with real see-through display windows & glass door!
  addBox('azmart_wb', -21, 2.6, 44.83, 11, 5.2, 0.34, martWallMat, { castShadow: true });
  addBox('azmart_ww', -26.33, 2.6, 40, 0.34, 5.2, 9.32, martWallMat, { castShadow: true });
  addBox('azmart_we', -15.67, 2.6, 40, 0.34, 5.2, 9.32, martWallMat, { castShadow: true });
  // North storefront (Z = 35.17): pillars, header, low bulkheads, clear glass windows, doorway X:-22.5..-19.5
  addBox('azmart_fl', -26.1, 2.6, 35.17, 0.8, 5.2, 0.34, martWallMat, { castShadow: true });
  addBox('azmart_fr', -15.9, 2.6, 35.17, 0.8, 5.2, 0.34, martWallMat, { castShadow: true });
  addBox('azmart_ml', -22.7, 2.6, 35.17, 0.4, 5.2, 0.34, martWallMat, { castShadow: true });
  addBox('azmart_mr', -19.3, 2.6, 35.17, 0.4, 5.2, 0.34, martWallMat, { castShadow: true });
  addBox('azmart_top', -21, 4.2, 35.17, 11, 2.0, 0.34, martWallMat, { castShadow: true });
  addBox('azmart_bulkl', -24.3, 0.45, 35.17, 2.8, 0.9, 0.34, martWallMat);
  addBox('azmart_bulkr', -17.7, 0.45, 35.17, 2.8, 0.9, 0.34, martWallMat);
  const martWinL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.3, 0.08), matGlass);
  martWinL.position.set(-24.3, 2.05, 35.17);
  martWinL.renderOrder = 2;
  const martWinR = martWinL.clone();
  martWinR.position.x = -17.7;
  scene.add(martWinL, martWinR);
  addShopDoor('door_azmart', 'AZ Mart Door', -22.5, 0.085, 35.17, 3.0, 3.2, 0x1e4d32, 1);

  // Realistic matte painted fascia sign & awning
  const martSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 1.4, 0.22),
    new THREE.MeshStandardMaterial({ map: tex.azMartSign, roughness: 0.65, metalness: 0.08 })
  );
  martSignMesh.position.set(-21, 4.65, 34.86);
  martSignMesh.rotation.y = Math.PI;
  scene.add(martSignMesh);
  const martAwning = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.22, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x1b3324, roughness: 0.85 })
  );
  martAwning.position.set(-21, 3.35, 34.15);
  martAwning.rotation.x = -0.22;
  scene.add(martAwning);
  addRoomLight('light_azmart', 'AZ Mart Lights', -21, 4.72, 39.8, -19.0, 1.4, 35.42, 0xf2f7f5, 10, Math.PI);

  // Stocked Grocery Aisles, Checkout Counter, Cash Register & Cooler Fridge
  addBox('mart_counter', -24.0, 0.56, 37.6, 2.6, 1.0, 1.1, matDarkWood);
  addBox('mart_reg', -24.4, 1.24, 37.6, 0.62, 0.36, 0.5, matMetal);
  const shelfColors = [0xc0392b, 0x2e86ab, 0xd4a017, 0x3b8c52, 0xd96b27, 0x6f4e7c];
  for (const [ax, az] of [
    [-18.2, 39.2],
    [-18.2, 41.8],
    [-22.2, 41.8],
  ]) {
    // Open tiered grocery gondola (center spine + 3 real shelves + stocked items)
    addCol(`col_mart_shelf_${ax}_${az}`, ax, 0.96, az, 3.4, 1.85, 0.72);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(3.38, 1.85, 0.08), matMetal);
    spine.position.set(ax, 0.96, az);
    spine.castShadow = true;
    spine.receiveShadow = true;
    scene.add(spine);
    for (const sy of [0.22, 0.88, 1.54]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.72), matMetal);
      shelf.position.set(ax, sy, az);
      shelf.receiveShadow = true;
      scene.add(shelf);
    }
    // Stocked merchandise boxes sitting cleanly ON the open shelves (both sides)
    for (let s = 0; s < 5; s++) {
      for (const tierY of [0.43, 1.09, 1.74]) {
        for (const sideZ of [-0.2, 0.2]) {
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.34, 0.22),
            new THREE.MeshStandardMaterial({
              color: shelfColors[(s + Math.round(tierY * 3) + Math.round(az) + (sideZ > 0 ? 1 : 0)) % shelfColors.length],
              roughness: 0.72,
            })
          );
          box.position.set(ax - 1.24 + s * 0.62, tierY, az + sideZ);
          scene.add(box);
        }
      }
    }
  }
  addCupboard('cup_azmart_cooler', 'Drinks Cooler', -21.0, 0.085, 43.9, 3.2, 2.5, 1.1, 0xc9e2ea, 'z-');
  addProp('food_azmart_apple', 'Fresh Apple', -23.1, 1.08, 37.6, 'food', 'apple', 20);
  addProp('food_azmart_cheese', 'Store Cheese', -23.6, 1.08, 37.2, 'food', 'cheese', 25);

  // --- 12F. Sweet Bakery Café (Fully Enterable Store at 22, -56, facing South!) ---
  const bakeryWallMat = new THREE.MeshStandardMaterial({ map: tex.exteriorStucco, color: 0xf4e4cc, bumpMap: tex.stuccoBump, bumpScale: 0.028, roughness: 0.88 });
  addBox('bakery_floor', 22, 0.025, -56, 10.9, 0.12, 8.9, matKitchen, { isFloor: true, collide: false });
  addBox('bakery_ceil', 22, 4.88, -56, 11.0, 0.24, 9.0, matTrim, { isFloor: true });
  addBox('bakery_apron', 22, 0.025, -50.2, 11.4, 0.08, 2.8, matSidewalk, { collide: false });

  addBox('bakery_wb', 22, 2.5, -60.33, 11, 5.0, 0.34, bakeryWallMat, { castShadow: true });
  addBox('bakery_ww', 16.67, 2.5, -56, 0.34, 5.0, 8.32, bakeryWallMat, { castShadow: true });
  addBox('bakery_we', 27.33, 2.5, -56, 0.34, 5.0, 8.32, bakeryWallMat, { castShadow: true });
  // South storefront (Z = -51.67): doorway X: 20.5..23.5 + display windows
  addBox('bakery_fl', 16.9, 2.5, -51.67, 0.8, 5.0, 0.34, bakeryWallMat, { castShadow: true });
  addBox('bakery_fr', 27.1, 2.5, -51.67, 0.8, 5.0, 0.34, bakeryWallMat, { castShadow: true });
  addBox('bakery_ml', 20.3, 2.5, -51.67, 0.4, 5.0, 0.34, bakeryWallMat, { castShadow: true });
  addBox('bakery_mr', 23.7, 2.5, -51.67, 0.4, 5.0, 0.34, bakeryWallMat, { castShadow: true });
  addBox('bakery_top', 22, 4.1, -51.67, 11, 1.8, 0.34, bakeryWallMat, { castShadow: true });
  addBox('bakery_bulkl', 18.7, 0.45, -51.67, 2.8, 0.9, 0.34, bakeryWallMat);
  addBox('bakery_bulkr', 25.3, 0.45, -51.67, 2.8, 0.9, 0.34, bakeryWallMat);
  const bakWinL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.3, 0.08), matGlass);
  bakWinL.position.set(18.7, 2.05, -51.67);
  bakWinL.renderOrder = 2;
  const bakWinR = bakWinL.clone();
  bakWinR.position.x = 25.3;
  scene.add(bakWinL, bakWinR);
  addShopDoor('door_bakery', 'Sweet Bakery Door', 20.5, 0.085, -51.67, 3.0, 3.2, 0x6e3124, 1);

  // Realistic painted Sweet Bakery signboard & awning
  const bakSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 1.35, 0.22),
    new THREE.MeshStandardMaterial({ map: tex.bakerySign, roughness: 0.68 })
  );
  bakSignMesh.position.set(22, 4.55, -51.36);
  scene.add(bakSignMesh);
  const bakeryAwning = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.22, 2.0),
    new THREE.MeshStandardMaterial({ color: 0xa13333, roughness: 0.85 })
  );
  bakeryAwning.position.set(22, 3.32, -50.65);
  bakeryAwning.rotation.x = 0.22;
  scene.add(bakeryAwning);
  addRoomLight('light_bakery', 'Bakery Lights', 22, 4.55, -56, 20.0, 1.4, -51.92, 0xffe4c2, 9.5, 0);

  // Pastry Display Counter, Bread Rack, Espresso Machine & Café Tables
  addBox('bakery_counter', 19.6, 0.56, -56.4, 3.8, 1.0, 1.2, matMidWood, { castShadow: true });
  const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.58, 0.9), matGlass);
  pastryCase.position.set(19.6, 1.34, -56.4);
  pastryCase.renderOrder = 2;
  scene.add(pastryCase);
  addBox('bakery_rack', 21.0, 1.15, -59.5, 5.2, 2.2, 0.72, matDarkWood);
  // Warm golden bread loaves on rack
  for (let b = 0; b < 5; b++) {
    const loaf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 0.34, 4, 8),
      new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0xc88a3c : 0xa66b28, roughness: 0.88 })
    );
    loaf.rotation.z = Math.PI / 2;
    loaf.position.set(19.2 + b * 0.9, 1.35, -59.25);
    scene.add(loaf);
  }
  addBox('bakery_espresso', 18.0, 1.32, -56.6, 0.7, 0.58, 0.56, matChrome);
  // 2 cozy café tables + chairs
  for (const [tx, tz] of [
    [24.8, -54.4],
    [24.8, -57.8],
  ]) {
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 16), matMidWood);
    tTop.position.set(tx, 0.82, tz);
    const tPed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 0.8, 10), matDarkWood);
    tPed.position.set(tx, 0.42, tz);
    scene.add(tTop, tPed);
    addCol(`col_btable_${tz}`, tx, 0.45, tz, 1.4, 0.9, 1.4);
    addBox(`bchair_${tz}`, tx - 1.1, 0.36, tz, 0.56, 0.7, 0.56, matDarkWood);
  }
  addProp('food_bakery_cake', 'Bakery Cake', 20.1, 1.08, -56.4, 'food', 'cake', 40);
  addPottedPlant(26.2, 0.085, -52.8);

  // =========================================================================
  // 13. INSTANCED TREES & FOLIAGE (HIGH FPS, ZERO BLAND VOID)
  // =========================================================================
  const treeCoords: [number, number, number][] = [];
  // Neighborhood park & yard trees
  const fixedTrees: [number, number, number][] = [
    [-16, -15, 1.1],
    [16, -26, 1.0],
    [-22, -32, 1.2],
    [-12, -53, 1.15],
    [0, -55, 1.3],
    [10, -53, 1.05],
    [-15, 14, 0.95],
    [26, 14, 1.1],
    [-27, 4, 1.0],
    [-27, 15, 1.15],
    [12, 34, 0.95],
    [-12, 34, 1.05],
    [40, -18, 1.2],
    [42, 14, 1.1],
    [-42, -20, 1.25],
    [-44, 24, 1.05],
  ];
  treeCoords.push(...fixedTrees);

  // Outer lush ring of trees so horizon feels alive
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 64 + (i % 4) * 9;
    treeCoords.push([Math.cos(a) * r, Math.sin(a) * r, 0.9 + (i % 3) * 0.25]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 2.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c4829, roughness: 0.9 });
  const crownGeo = new THREE.DodecahedronGeometry(2.1, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 1.4 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = (idx * 1.7) % (Math.PI * 2);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 3.6 * sc, tz);
    dummy.scale.set(sc * 1.05, sc * 0.95, sc * 1.05);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx, dummy.matrix);

    const greenHue = 0.28 + ((idx * 19) % 10) * 0.008;
    cTmp.setHSL(greenHue, 0.48, 0.34 + ((idx * 7) % 6) * 0.025);
    crowns.setColorAt(idx, cTmp);

    if (idx < fixedTrees.length) {
      addCol(`tree_${idx}`, tx, 1.5, tz, 0.9 * sc, 3.0 * sc, 0.9 * sc);
    }
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  scene.add(trunks, crowns);

  // =========================================================================
  // 13B. ULTRA-DETAIL DRESSING: AO STRIPS, PLANTS, ART, APPLIANCES & SHRUBS
  // =========================================================================
  // Subtle ambient occlusion wall-floor grounding strips (flush with polygonOffset)
  const aoMat = new THREE.MeshBasicMaterial({
    map: tex.aoCorner,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const addAOStrip = (cx: number, y: number, cz: number, len: number, rotY: number) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.72), aoMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = rotY;
    strip.position.set(cx, y + 0.064, cz);
    scene.add(strip);
  };
  addAOStrip(-4, 0, 9.55, 16, 0);
  addAOStrip(-11.55, 0, 5, 10, Math.PI / 2);
  addAOStrip(-11.55, 0, -5, 10, Math.PI / 2);
  addAOStrip(-5, 0, -9.55, 14, Math.PI);

  // Framed Cartoon Wall Art Paintings
  addPainting(-11.78, 2.5, 2.2, Math.PI / 2, 0x223b56, 0xd9b355);
  addPainting(-7.6, 2.6, 9.78, Math.PI, 0x203c2c, 0x52a858);
  addPainting(-7.2, 6.8, 9.78, Math.PI, 0x4b2f52, 0xd693b2);

  // Potted Indoor Plants (lightweight on Android shadows)
  addPottedPlant(-10.8, 0.05, 8.8);
  addPottedPlant(2.8, 0.05, 8.9);
  addPottedPlant(-10.6, 4.65, 8.6);
  addPottedPlant(2.6, 4.65, -8.8);

  // Kitchen Counter Appliances (Microwave)
  const micro = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 0.52), matChrome);
  micro.position.set(-10.8, 1.34, -7.8);
  const microWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x0c1116, emissive: 0x183d30, emissiveIntensity: 0.12, roughness: 0.2 })
  );
  microWin.rotation.y = Math.PI / 2;
  microWin.position.set(-10.41, 1.34, -7.84);
  scene.add(micro, microWin);

  // Pool Coping Chrome Ladder
  const ladMat = matChrome;
  for (const lx of [-6.8, -6.1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), ladMat);
    rail.position.set(lx, 0.2, -15.25);
    scene.add(rail);
  }
  for (let r = 0; r < 3; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.08), ladMat);
    rung.position.set(-6.45, -0.55 + r * 0.34, -15.25);
    scene.add(rung);
  }

  // Instanced Garden Shrubs & Flowering Hedges
  const shrubCoords: [number, number, number][] = [
    [-8.5, 11.4, 0.8],
    [-6.5, 11.4, 0.7],
    [6.5, 11.4, 0.75],
    [8.6, 11.4, 0.85],
    [-14.5, -14.5, 0.9],
    [-15.5, -24.5, 1.0],
    [13.5, -12.5, 0.85],
    [16.5, -13.5, 0.75],
    [-8.5, -31.5, 0.95],
    [8.5, -31.5, 0.95],
    [-4.2, -39.2, 0.8],
    [4.2, -39.2, 0.8],
  ];
  const shrubGeo = new THREE.DodecahedronGeometry(0.72, 1);
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCoords.length);
  shrubInst.castShadow = true;
  shrubInst.receiveShadow = true;
  const sDummy = new THREE.Object3D();
  const sColor = new THREE.Color();
  shrubCoords.forEach(([sx, sz, sc], idx) => {
    sDummy.position.set(sx, 0.52 * sc, sz);
    sDummy.scale.set(sc * 1.2, sc * 0.82, sc * 1.1);
    sDummy.rotation.y = idx * 0.9;
    sDummy.updateMatrix();
    shrubInst.setMatrixAt(idx, sDummy.matrix);
    sColor.setHSL(0.3 + (idx % 4) * 0.015, 0.55, 0.28 + (idx % 3) * 0.04);
    shrubInst.setColorAt(idx, sColor);
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  scene.add(shrubInst);

  // =========================================================================
  // 13B. 5× CITY EXPANSION (HIGHWAY LOOP, DOWNTOWN, STADIUM, HOSPITAL, SUBURBS)
  // Built with InstancedMesh & shared materials for silky mobile FPS!
  // =========================================================================
  const addHighway = (cx: number, cz: number, w: number, d: number, alongX: boolean) => {
    const roadY = alongX ? -0.012 : -0.018;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), matRoad);
    m.position.set(cx, roadY, cz);
    m.receiveShadow = true;
    scene.add(m);
    if (alongX) {
      for (let x = cx - w / 2 + 6; x < cx + w / 2 - 4; x += 12) {
        if (Math.abs(x + 34) < 6 || Math.abs(x - 34) < 6 || Math.abs(x + 105) < 7 || Math.abs(x - 105) < 7) continue;
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.28), dashMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(x, 0.025, cz);
        scene.add(dash);
      }
    } else {
      for (let z = cz - d / 2 + 6; z < cz + d / 2 - 4; z += 12) {
        if (Math.abs(z - 24) < 6 || Math.abs(z + 45) < 6 || Math.abs(z - 95) < 7 || Math.abs(z + 105) < 7) continue;
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 4.6), dashMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(cx, 0.024, z);
        scene.add(dash);
      }
    }
  };

  // Extend inner streets seamlessly out to the Outer Ring Highway ([-155, 155])
  addHighway(-95, 24, 114, 8, true);
  addHighway(95, 24, 114, 8, true);
  addHighway(-95, -45, 114, 8, true);
  addHighway(95, -45, 114, 8, true);
  addHighway(-34, 62, 8, 68, false);
  addHighway(-34, -77, 8, 56, false);
  addHighway(34, 62, 8, 68, false);
  addHighway(34, -77, 8, 56, false);

  // Outer Ring Boulevard Loop (full scenic drive for Oggy's red car!)
  addHighway(0, 95, 224, 10, true);
  addHighway(0, -105, 224, 10, true);
  addHighway(-105, -5, 10, 210, false);
  addHighway(105, -5, 10, 210, false);

  // Outer Plaza Asphalt / Sidewalk pads
  const downtownPlaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.07, 46), matSidewalk);
  downtownPlaza.position.set(70, -0.01, -74);
  downtownPlaza.receiveShadow = true;
  scene.add(downtownPlaza);

  const hospitalPlaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.07, 52), matSidewalk);
  hospitalPlaza.position.set(70, -0.01, 60);
  hospitalPlaza.receiveShadow = true;
  scene.add(hospitalPlaza);

  // Shared materials for skyscrapers & suburbs
  const towerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b607a,
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 0.5,
  });
  const towerConcreteMat = new THREE.MeshStandardMaterial({ color: 0xbec5cc, roughness: 0.85 });
  const towerWarmMat = new THREE.MeshStandardMaterial({ color: 0x9b8e82, roughness: 0.82 });
  const windowBandMat = new THREE.MeshStandardMaterial({
    color: 0x1b2b38,
    emissive: 0xffd599,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.3,
  });
  weather.registerNightEmissive(windowBandMat);

  // 1) Downtown Skyscrapers (NE District: X 46..94, Z -92..-54)
  const addSkyscraper = (id: string, x: number, z: number, w: number, h: number, d: number, style: number) => {
    const bodyMat = style === 0 ? towerGlassMat : style === 1 ? towerConcreteMat : towerWarmMat;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    mesh.position.set(x, h / 2, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    addCol(id, x, h / 2, z, w, h, d);
    // Crisp horizontal window bands (zero draw clutter)
    const floors = Math.floor(h / 4.2);
    for (let f = 1; f < floors; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 1.35, d + 0.14), windowBandMat);
      band.position.set(x, f * 4.1, z);
      scene.add(band);
    }
    // Crown roof mechanical unit
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 1.8, d * 0.62), matMetal);
    crown.position.set(x, h + 0.9, z);
    scene.add(crown);
  };

  addSkyscraper('dt_t1', 54, -84, 12, 34, 12, 0);
  addSkyscraper('dt_t2', 72, -84, 14, 44, 13, 1);
  addSkyscraper('dt_t3', 89, -84, 11, 28, 12, 2);
  addSkyscraper('dt_t4', 54, -64, 11, 24, 11, 2);
  addSkyscraper('dt_t5', 89, -64, 12, 32, 11, 0);
  addSkyscraper('dt_t6', -132, -74, 14, 36, 14, 0);
  addSkyscraper('dt_t7', -132, -52, 12, 26, 12, 1);
  addSkyscraper('dt_t8', 132, -74, 14, 38, 14, 1);
  addSkyscraper('dt_t9', 132, -48, 12, 30, 12, 2);
  addSkyscraper('dt_t10', 132, 6, 13, 25, 13, 0);

  // Downtown Plaza Fountain (center of NE skyscrapers)
  const ftnBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.7, 16), matTrim);
  ftnBase.position.set(71, 0.35, -66);
  const ftnWater = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.52, 16), new THREE.MeshStandardMaterial({ color: 0x3b9ec4, roughness: 0.12, metalness: 0.1 }));
  ftnWater.position.set(71, 0.45, -66);
  const ftnSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 2.6, 10), matTrim);
  ftnSpire.position.set(71, 1.3, -66);
  scene.add(ftnBase, ftnWater, ftnSpire);
  addCol('dt_fountain', 71, 0.7, -66, 7.6, 1.4, 7.6);

  // 2) Grand Central Park & Football Pitch (NW Block: X -94..-44, Z -94..-54)
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(38, 24), new THREE.MeshStandardMaterial({ color: 0x3b8036, roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(-69, 0.015, -74);
  pitch.receiveShadow = true;
  scene.add(pitch);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf4f6f8 });
  const addLine = (x: number, z: number, w: number, d: number) => {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(x, 0.025, z);
    scene.add(ln);
  };
  addLine(-69, -62, 38, 0.25);
  addLine(-69, -86, 38, 0.25);
  addLine(-88, -74, 0.25, 24);
  addLine(-50, -74, 0.25, 24);
  addLine(-69, -74, 0.25, 24);
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.45, 24), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-69, 0.025, -74);
  scene.add(centerCircle);
  for (const gx of [-88, -50] as const) {
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 6), matTrim);
    postL.position.set(gx, 1.25, -77.2);
    const postR = postL.clone();
    postR.position.z = -70.8;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 6.6), matTrim);
    bar.position.set(gx, 2.5, -74);
    scene.add(postL, postR, bar);
  }

  // 3) City Hospital & Clocktower School (SE Block: X 46..94, Z 36..84)
  const hospBody = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 13), new THREE.MeshStandardMaterial({ color: 0xeaeef2, roughness: 0.8 }));
  hospBody.position.set(60, 6, 62);
  hospBody.receiveShadow = true;
  scene.add(hospBody);
  addCol('city_hospital', 60, 6, 62, 18, 12, 13);
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.45 });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 0.25), crossMat);
  crossV.position.set(60, 8.6, 55.4);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.25), crossMat);
  crossH.position.set(60, 8.6, 55.4);
  scene.add(crossV, crossH);

  const schoolBody = new THREE.Mesh(new THREE.BoxGeometry(17, 9, 13), matBrick);
  schoolBody.position.set(84, 4.5, 62);
  schoolBody.receiveShadow = true;
  const clockTower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 4.2), matBrick);
  clockTower.position.set(84, 8, 55);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 }));
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(84, 13.8, 52.85);
  scene.add(schoolBody, clockTower, clockFace);
  addCol('city_school', 84, 4.5, 62, 17, 9, 13);

  // 4) Expanded Suburban Neighborhood Houses (16 colorful houses along SW & Far-E & Outer South!)
  const suburbCoords: [number, number, number][] = [
    [-56, 50, 0xd8a88c], [-76, 50, 0x8eaec4], [-56, 74, 0xc7c293], [-76, 74, 0x99b898],
    [-128, 42, 0xc49a9a], [-128, 68, 0x9bb1cc], [-128, 8, 0xd4be92], [-128, -16, 0xa8c2a5],
    [130, 38, 0xc9b196], [130, 66, 0x95b2bd], [130, 88, 0xbf9f8f],
    [-64, 118, 0xa2b8c7], [-32, 118, 0xd1b392], [2, 118, 0x9fb59a], [36, 118, 0xc4a199], [72, 118, 0xb5b3c4],
  ];
  const subRoofGeo = new THREE.ConeGeometry(8.2, 4.2, 4);
  subRoofGeo.rotateY(Math.PI / 4);
  subRoofGeo.scale(1.0, 1.0, 0.86);
  const subBodyGeo = new THREE.BoxGeometry(11, 5.4, 9.2);
  suburbCoords.forEach(([sx, sz, tint], idx) => {
    const wall = new THREE.Mesh(subBodyGeo, new THREE.MeshStandardMaterial({ color: tint, roughness: 0.88 }));
    wall.position.set(sx, 2.7, sz);
    wall.receiveShadow = true;
    const roof = new THREE.Mesh(subRoofGeo, matRoof);
    roof.position.set(sx, 7.5, sz);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 0.2), matDarkWood);
    door.position.set(sx, 1.25, sz + (sz > 100 ? -4.65 : 4.65));
    scene.add(wall, roof, door);
    addCol(`suburb_h_${idx}`, sx, 2.7, sz, 11, 5.4, 9.2);
  });

  // 5) Instanced City Trees (140 trees across ALL boulevards & parks in just 2 draw calls!)
  const cityTreeCoords: [number, number, number][] = [];
  for (let x = -140; x <= 140; x += 22) {
    if (Math.abs(x) > 36) {
      cityTreeCoords.push([x, 34, 0.9 + ((Math.abs(x) % 5) * 0.08)]);
      cityTreeCoords.push([x, -36, 0.9 + ((Math.abs(x) % 4) * 0.1)]);
      cityTreeCoords.push([x, 104, 1.05]);
      cityTreeCoords.push([x, -114, 1.1]);
    }
  }
  for (let z = -98; z <= 92; z += 22) {
    if (Math.abs(z - 24) > 8 && Math.abs(z + 45) > 8) {
      cityTreeCoords.push([-115, z, 1.0 + ((Math.abs(z) % 3) * 0.1)]);
      cityTreeCoords.push([115, z, 1.0 + ((Math.abs(z) % 4) * 0.08)]);
    }
  }
  const cityTrunkGeo = new THREE.CylinderGeometry(0.28, 0.38, 3.2, 6);
  const cityTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.94 });
  const cityCrownGeo = new THREE.DodecahedronGeometry(2.25, 0);
  const cityCrownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const instTrunks = new THREE.InstancedMesh(cityTrunkGeo, cityTrunkMat, cityTreeCoords.length);
  const instCrowns = new THREE.InstancedMesh(cityCrownGeo, cityCrownMat, cityTreeCoords.length);
  const tDummy = new THREE.Object3D();
  const tColor = new THREE.Color();
  cityTreeCoords.forEach(([tx, tz, sc], idx) => {
    tDummy.position.set(tx, 1.55 * sc, tz);
    tDummy.scale.set(sc, sc, sc);
    tDummy.rotation.y = idx * 0.7;
    tDummy.updateMatrix();
    instTrunks.setMatrixAt(idx, tDummy.matrix);
    tDummy.position.set(tx, 4.1 * sc, tz);
    tDummy.scale.set(sc * 1.12, sc * 0.95, sc * 1.08);
    tDummy.updateMatrix();
    instCrowns.setMatrixAt(idx, tDummy.matrix);
    tColor.setHSL(0.29 + (idx % 4) * 0.018, 0.48, 0.28 + (idx % 3) * 0.045);
    instCrowns.setColorAt(idx, tColor);
  });
  instTrunks.instanceMatrix.needsUpdate = true;
  instCrowns.instanceMatrix.needsUpdate = true;
  if (instCrowns.instanceColor) instCrowns.instanceColor.needsUpdate = true;
  instTrunks.computeBoundingSphere();
  instCrowns.computeBoundingSphere();
  scene.add(instTrunks, instCrowns);

  // 6) Instanced Parked City Cars (22 sleek sedans along curbs & plazas in just 2 draw calls!)
  const parkCarCoords: [number, number, number, number][] = [
    [-22, 19.6, Math.PI / 2, 0x3b6fa0], [22, 28.4, Math.PI / 2, 0xd4a348],
    [46, 28.4, Math.PI / 2, 0x4b7f52], [68, 28.4, Math.PI / 2, 0x8f3a3a],
    [54, 48, 0, 0xecf0f1], [62, 48, 0, 0x2c3e50], [70, 48, 0, 0x3498db],
    [52, -52, Math.PI / 2, 0x5c6773], [68, -52, Math.PI / 2, 0xb85b3a],
    [-58, 28.4, Math.PI / 2, 0x4e79a7], [-80, 28.4, Math.PI / 2, 0x76b7b2],
    [-98, 42, 0, 0x6b4c7a], [-98, 66, 0, 0x3f6e4a],
    [98, 42, 0, 0xa83e47], [98, 12, 0, 0x3b5998], [98, -22, 0, 0xd4b252],
    [-56, -40.5, Math.PI / 2, 0x7a8b99], [-82, -40.5, Math.PI / 2, 0xc26d4a],
    [16, 90, Math.PI / 2, 0x2e6f5c], [52, 90, Math.PI / 2, 0x8c5a3c],
    [-36, 90, Math.PI / 2, 0x425b78], [-12, -100, Math.PI / 2, 0x7d4c68],
  ];
  const pCarBodyGeo = new THREE.BoxGeometry(2.1, 0.72, 4.1);
  const pCarCabGeo = new THREE.BoxGeometry(1.78, 0.56, 2.0);
  const pCarBodyInst = new THREE.InstancedMesh(pCarBodyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.35 }), parkCarCoords.length);
  const pCarCabInst = new THREE.InstancedMesh(pCarCabGeo, new THREE.MeshStandardMaterial({ color: 0x222930, roughness: 0.2, metalness: 0.4 }), parkCarCoords.length);
  const cDummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  parkCarCoords.forEach(([px, pz, yaw, col], idx) => {
    cDummy.position.set(px, 0.58, pz);
    cDummy.rotation.set(0, yaw, 0);
    cDummy.scale.set(1, 1, 1);
    cDummy.updateMatrix();
    pCarBodyInst.setMatrixAt(idx, cDummy.matrix);
    cColor.setHex(col);
    pCarBodyInst.setColorAt(idx, cColor);
    cDummy.position.set(px, 1.16, pz);
    cDummy.updateMatrix();
    pCarCabInst.setMatrixAt(idx, cDummy.matrix);
  });
  pCarBodyInst.instanceMatrix.needsUpdate = true;
  if (pCarBodyInst.instanceColor) pCarBodyInst.instanceColor.needsUpdate = true;
  pCarCabInst.instanceMatrix.needsUpdate = true;
  pCarBodyInst.computeBoundingSphere();
  pCarCabInst.computeBoundingSphere();
  scene.add(pCarBodyInst, pCarCabInst);

  // =========================================================================
  // 14. DISCOVERABLE ZONES (ZERO FORCED MISSIONS — PURE EXPLORATION!)
  // =========================================================================
  zones.push(
    { id: 'living_room', name: 'Grand Living Room', floorLabel: 'Ground Floor', minX: -12, maxX: 4, minY: -0.5, maxY: 4.4, minZ: 0, maxZ: 10 },
    { id: 'kitchen', name: 'Oggy Kitchen', floorLabel: 'Ground Floor', minX: -12, maxX: 2, minY: -0.5, maxY: 4.4, minZ: -10, maxZ: 0 },
    { id: 'bathroom_g', name: 'Ground Bathroom', floorLabel: 'Ground Floor', minX: 2, maxX: 8, minY: -0.5, maxY: 4.4, minZ: -10, maxZ: -4 },
    { id: 'foyer', name: 'Grand Hall & Elevator', floorLabel: 'Ground Floor', minX: 4, maxX: 12, minY: -0.5, maxY: 4.4, minZ: -10, maxZ: 10 },
    { id: 'garage', name: 'Retro Garage', floorLabel: 'Ground Floor', minX: 12, maxX: 20, minY: -0.5, maxY: 4.4, minZ: -6, maxZ: 6 },
    { id: 'master_bedroom', name: 'Master Bedroom', floorLabel: 'Upper Floor', minX: -12, maxX: 4, minY: 4.4, maxY: 9.0, minZ: 0, maxZ: 10 },
    { id: 'playroom', name: 'Playroom & Secret Shelf', floorLabel: 'Upper Floor', minX: -12, maxX: 4, minY: 4.4, maxY: 9.0, minZ: -10, maxZ: 0 },
    { id: 'balcony', name: 'Front Balcony', floorLabel: 'Upper Floor', minX: -6, maxX: 6, minY: 4.4, maxY: 9.0, minZ: 10, maxZ: 13.5 },
    { id: 'rooftop', name: 'Rooftop Terrace', floorLabel: 'Rooftop', minX: -12, maxX: 12, minY: 9.0, maxY: 16, minZ: -10, maxZ: 10 },
    { id: 'infinite_corridor', name: 'Infinite Corridor', floorLabel: 'Space Wing', minX: -40, maxX: -12, minY: 4.2, maxY: 10, minZ: -7, maxZ: -2, secret: true },
    { id: 'giant_room', name: 'Colossal Giant Room', floorLabel: 'Space Wing', minX: -60, maxX: -40, minY: 4.2, maxY: 17, minZ: -14, maxZ: 6, secret: true },
    { id: 'cosmic_chamber', name: 'Zero-G Mirror Chamber', floorLabel: 'Space Wing', minX: -60, maxX: -40, minY: 4.2, maxY: 18, minZ: 6, maxZ: 22, secret: true },
    { id: 'secret_bunker', name: 'Secret Underground Bunker', floorLabel: 'Basement', minX: 2, maxX: 14, minY: -5.5, maxY: -1.0, minZ: -12, maxZ: 2, secret: true },
    { id: 'sewer_tunnels', name: 'Underground Tunnels', floorLabel: 'Basement', minX: -29, maxX: 2, minY: -5.5, maxY: -1.0, minZ: -34, maxZ: -4, secret: true },
    { id: 'pool_garden', name: 'Garden & Swimming Pool', floorLabel: 'Outdoors', minX: -19, maxX: 19, minY: -1.5, maxY: 6, minZ: -30, maxZ: -10 },
    { id: 'house_bob', name: "Bob's House", floorLabel: 'Interior', minX: 42, maxX: 54, minY: -0.5, maxY: 5.2, minZ: -5.5, maxZ: 5.5 },
    { id: 'house_olivia', name: "Olivia's House", floorLabel: 'Interior', minX: -8.5, maxX: 4.5, minY: -0.5, maxY: 5.0, minZ: 36, maxZ: 46 },
    { id: 'house_yellow', name: 'Sunny Villa', floorLabel: 'Interior', minX: 15.5, maxX: 26.5, minY: -0.5, maxY: 5.8, minZ: 36, maxZ: 46 },
    { id: 'house_west', name: 'West Cottage', floorLabel: 'Interior', minX: -52.5, maxX: -41.5, minY: -0.5, maxY: 5.4, minZ: -2, maxZ: 10 },
    { id: 'shop_azmart', name: 'AZ Mart Store', floorLabel: 'Store Interior', minX: -26.5, maxX: -15.5, minY: -0.5, maxY: 5.2, minZ: 35, maxZ: 45 },
    { id: 'shop_bakery', name: 'Sweet Bakery', floorLabel: 'Store Interior', minX: 16.5, maxX: 27.5, minY: -0.5, maxY: 5.0, minZ: -60.5, maxZ: -51.5 },
    { id: 'downtown', name: 'Downtown Towers', floorLabel: 'City District', minX: 42, maxX: 105, minY: -1.5, maxY: 40, minZ: -105, maxZ: -46 },
    { id: 'central_park', name: 'Grand Park & Stadium', floorLabel: 'City District', minX: -100, maxX: -42, minY: -1.5, maxY: 12, minZ: -100, maxZ: -48 },
    { id: 'hospital_school', name: 'Hospital & School Plaza', floorLabel: 'City District', minX: 42, maxX: 102, minY: -1.5, maxY: 20, minZ: 30, maxZ: 92 },
    { id: 'outer_suburbs', name: 'Outer City Suburbs', floorLabel: 'City District', minX: -165, maxX: -42, minY: -1.5, maxY: 14, minZ: 30, maxZ: 155 },
    { id: 'park_shops', name: 'Town Park & AZ Mart', floorLabel: 'Neighborhood', minX: -165, maxX: 165, minY: -1.5, maxY: 14, minZ: -165, maxZ: 165 }
  );

  // Patrol & food points for intelligent cockroach AI
  const patrolPoints: THREE.Vector3[] = [
    new THREE.Vector3(-4.5, 0.05, 4.6), // Living room
    new THREE.Vector3(-5.2, 0.05, -4.6), // Kitchen table
    new THREE.Vector3(5.2, 0.05, -6.5), // Ground bath
    new THREE.Vector3(6.0, 0.05, 4.0), // Foyer
    new THREE.Vector3(15.5, 0.05, 2.5), // Garage
    new THREE.Vector3(-2.5, 0.05, 16), // Front yard
    new THREE.Vector3(0, 0.05, -26.5), // Pool deck
    new THREE.Vector3(4, 0.05, -35.5), // Park
    new THREE.Vector3(-5.2, 4.65, 3.2), // Master bedroom
    new THREE.Vector3(-4.8, 4.65, -4.5), // Playroom
    new THREE.Vector3(-26, 4.65, -4.5), // Infinite corridor!
    new THREE.Vector3(8, -4.55, -5), // Secret bunker
  ];

  const foodSpawnPoints: THREE.Vector3[] = [
    new THREE.Vector3(-5.6, 1.05, -4.6),
    new THREE.Vector3(-6.8, 1.05, -4.4),
    new THREE.Vector3(-10.5, 1.12, -5.0),
    new THREE.Vector3(-4.8, 1.05, -4.8),
  ];

  // Runtime state setters (used by gameplay & save/load)
  const colById = new Map<string, BoxCollider>();
  colliders.forEach((c) => colById.set(c.id, c));

  const world: BuiltWorld = {
    colliders,
    stairs,
    interactables,
    zones,
    hideSpots,
    elevatorGroup,
    elevatorCollider,
    elevatorY: 0,
    targetElevatorFloor: 1,
    elevatorFloorYs,
    waterSurfaceMesh,
    floatingCosmicObjects,
    portalRings,
    poolBounds,
    foodSpawnPoints,
    patrolPoints,
    carGroup,
    carCollider,
    carFrontWheelPivots,
    carWheelMeshes,
    carHeadlights,
    carHeadlightMats,
    carTailLightMats,
    carInteractable,

    setDoorState: (id: string, open: boolean, instant = false) => {
      const item = doorMap.get(id);
      if (!item) return;
      item.state = open;
      if (item.colliderId) {
        const c = colById.get(item.colliderId);
        if (c) c.active = !open;
      }
      if (instant) {
        item.currentAnim = open ? 1 : 0;
        if (item.mesh && item.kind === 'door') {
          item.mesh.rotation.y = item.currentAnim * (Math.PI * 0.52);
        } else if (item.mesh && item.kind === 'secret_door') {
          if (id === 'door_garage_main' && item.basePos) {
            item.mesh.position.y = item.basePos.y + item.currentAnim * 2.8;
          } else if (item.basePos) {
            item.mesh.position.z = item.basePos.z + item.currentAnim * 2.8;
          }
        }
      }
    },

    setLightState: (id: string, on: boolean) => {
      const item = lightMap.get(id);
      if (!item) return;
      item.state = on;
      item.lightRefs?.forEach((l) => (l.intensity = on ? 9 : 0));
      item.emissiveMats?.forEach((m) => (m.emissiveIntensity = on ? 0.85 : 0.02));
    },

    setCupboardState: (id: string, open: boolean, instant = false) => {
      const item = cupboardMap.get(id);
      if (!item) return;
      item.state = open;
      if (instant) {
        item.currentAnim = open ? 1 : 0;
        if (item.mesh) item.mesh.rotation.y = item.currentAnim * -1.45;
      }
    },

    setElevatorFloor: (floor: number, instant = false) => {
      const clamped = Math.max(0, Math.min(elevatorFloorYs.length - 1, floor));
      world.targetElevatorFloor = clamped;
      if (instant) {
        world.elevatorY = elevatorFloorYs[clamped];
        elevatorGroup.position.y = world.elevatorY;
        elevatorCollider.minY = world.elevatorY - 0.17;
        elevatorCollider.maxY = world.elevatorY + 0.07;
      }
    },

    update: (dt: number, time: number) => {
      // Animate swinging doors & sliding secret passages
      doorMap.forEach((item) => {
        const target = item.state ? 1 : 0;
        item.currentAnim = THREE.MathUtils.lerp(item.currentAnim ?? 0, target, Math.min(1, dt * 8));
        if (item.mesh) {
          if (item.kind === 'door') {
            item.mesh.rotation.y = (item.currentAnim ?? 0) * (Math.PI * 0.54);
          } else if (item.id === 'door_garage_main' && item.basePos) {
            item.mesh.position.y = item.basePos.y + (item.currentAnim ?? 0) * 2.85;
          } else if (item.basePos) {
            // Bookshelf slides aside cleanly
            item.mesh.position.z = item.basePos.z + (item.currentAnim ?? 0) * 2.95;
          }
        }
      });

      // Animate cupboard / fridge doors
      cupboardMap.forEach((item) => {
        const target = item.state ? 1 : 0;
        item.currentAnim = THREE.MathUtils.lerp(item.currentAnim ?? 0, target, Math.min(1, dt * 8));
        if (item.mesh) {
          item.mesh.rotation.y = (item.currentAnim ?? 0) * -1.42;
        }
      });

      // Smooth elevator travel
      const destY = elevatorFloorYs[world.targetElevatorFloor];
      if (Math.abs(world.elevatorY - destY) > 0.01) {
        const step = Math.sign(destY - world.elevatorY) * Math.min(Math.abs(destY - world.elevatorY), dt * 3.8);
        world.elevatorY += step;
        elevatorGroup.position.y = world.elevatorY;
        elevatorCollider.minY = world.elevatorY - 0.17;
        elevatorCollider.maxY = world.elevatorY + 0.07;
      }

      // Natural flickering fireplace flames
      fireOuter.scale.set(
        1 + Math.sin(time * 9.5) * 0.09,
        1 + Math.sin(time * 13.0) * 0.14,
        1 + Math.cos(time * 8.2) * 0.09
      );
      fireInner.scale.y = 1 + Math.cos(time * 15.0) * 0.16;
      fireLight.intensity = 5.2 + Math.sin(time * 11.2) * 0.65;

      // Animate shimmering pool water texture scroll
      tex.poolWater.offset.x = (time * 0.035) % 1;
      tex.poolWater.offset.y = (time * 0.022) % 1;

      // Cosmic floating monoliths (pinned to baseY so they never drift away!)
      floatingCosmicObjects.forEach((obj, i) => {
        obj.rotation.y += dt * (0.42 + i * 0.07);
        obj.rotation.x += dt * 0.22;
        const baseY = typeof obj.userData.baseY === 'number' ? obj.userData.baseY : obj.position.y;
        obj.position.y = baseY + Math.sin(time * 1.4 + i) * 0.36;
      });
      portalRings.forEach((r, i) => {
        r.rotation.z += dt * (1.1 + i * 0.1);
        const s = 1 + Math.sin(time * 2.8 + i) * 0.04;
        r.scale.set(s, s, 1);
      });
    },
  };

  return world;
}
