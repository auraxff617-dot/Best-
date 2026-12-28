import * as THREE from 'three';
import {
  ActiveTrap,
  CockroachId,
  HideSpot,
  Interactable,
  RoachAIState,
} from './types';
import { RoachRig } from './characters';

export interface RoachAgent {
  id: CockroachId;
  rig: RoachRig;
  pos: THREE.Vector3;
  spawnPos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  state: RoachAIState;
  stateTimer: number;
  hp: number;
  maxHp: number;
  speedBase: number;
  targetPos: THREE.Vector3;
  targetHideSpot: HideSpot | null;
  carryingProp: Interactable | null;
  attackCooldown: number;
  prankCooldown: number;
  stunTimer: number;
  invulnTimer: number;
  personality: {
    aggression: number;
    prankBias: number;
    foodBias: number;
    escapeDist: number;
    speed: number;
  };
}

export interface AICallbacks {
  onRoachAttackOggy: (agent: RoachAgent) => void;
  onSpawnTrap: (pos: THREE.Vector3, kind: 'banana' | 'pie' | 'spring', owner: CockroachId) => void;
  onPopup: (pos: THREE.Vector3, text: string, color: string) => void;
  onGiggle: () => void;
  onOpenDoorIfClosed: (pos: THREE.Vector3) => void;
  sampleFloorY: (x: number, y: number, z: number) => number;
  resolveHorizontalCollision: (pos: THREE.Vector3, radius: number, height: number, vel?: THREE.Vector3) => void;
  onRoachRespawn?: (agent: RoachAgent) => void;
}

export function createRoachAgents(rigs: RoachRig[]): RoachAgent[] {
  const spawns: Record<CockroachId, THREE.Vector3> = {
    joey: new THREE.Vector3(-4.8, 0.05, -4.6), // Kitchen table mischief
    deedee: new THREE.Vector3(-6.2, 0.05, 4.2), // Living room scouting
    marky: new THREE.Vector3(3.2, 0.05, 5.5), // Near foyer/stairs
  };

  const personalities: Record<CockroachId, RoachAgent['personality']> = {
    joey: { aggression: 0.65, prankBias: 0.72, foodBias: 0.45, escapeDist: 5.5, speed: 6.2 },
    deedee: { aggression: 0.35, prankBias: 0.4, foodBias: 0.92, escapeDist: 4.8, speed: 5.2 },
    marky: { aggression: 0.5, prankBias: 0.55, foodBias: 0.5, escapeDist: 7.0, speed: 6.0 },
  };

  return rigs.map((rig) => {
    const pos = spawns[rig.id].clone();
    rig.root.position.copy(pos);
    const p = personalities[rig.id];
    return {
      id: rig.id,
      rig,
      pos,
      spawnPos: pos.clone(),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      state: 'patrol',
      stateTimer: 2 + Math.random() * 2,
      hp: 100,
      maxHp: 100,
      speedBase: p.speed,
      targetPos: pos.clone(),
      targetHideSpot: null,
      carryingProp: null,
      attackCooldown: 2,
      prankCooldown: 8 + Math.random() * 6,
      stunTimer: 0,
      invulnTimer: 0,
      personality: p,
    };
  });
}

export function createTrapMesh(kind: 'banana' | 'pie' | 'spring'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'banana') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffe01a, roughness: 0.4 });
    for (let i = 0; i < 3; i++) {
      const peel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.56), mat);
      peel.rotation.y = (i / 3) * Math.PI * 2;
      peel.rotation.x = 0.2;
      peel.position.set(Math.sin((i / 3) * Math.PI * 2) * 0.22, 0.06, Math.cos((i / 3) * Math.PI * 2) * 0.22);
      g.add(peel);
    }
  } else if (kind === 'pie') {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.36, 0.1, 14),
      new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.7, roughness: 0.3 })
    );
    pan.position.y = 0.05;
    const cream = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.85 })
    );
    cream.position.y = 0.08;
    g.add(pan, cream);
  } else {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.46, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    base.position.y = 0.06;
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.05, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x3da84a, emissive: 0x1a5c24, emissiveIntensity: 0.15, roughness: 0.38, metalness: 0.55 })
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.18;
    g.add(base, coil);
  }
  return g;
}

const _dir = new THREE.Vector3();

export function updateRoachAI(
  agents: RoachAgent[],
  dt: number,
  time: number,
  playerPos: THREE.Vector3,
  patrolPoints: THREE.Vector3[],
  hideSpots: HideSpot[],
  props: Interactable[],
  activeTraps: ActiveTrap[],
  cb: AICallbacks
): void {
  for (const agent of agents) {
    if (agent.state === 'caught') {
      agent.rig.update(dt, time, 0, 'caught');
      continue;
    }

    agent.attackCooldown = Math.max(0, agent.attackCooldown - dt);
    agent.prankCooldown = Math.max(0, agent.prankCooldown - dt);
    agent.invulnTimer = Math.max(0, agent.invulnTimer - dt);

    // Safety rescue if knocked out of map bounds or NaN
    if (
      !Number.isFinite(agent.pos.x) ||
      !Number.isFinite(agent.pos.y) ||
      !Number.isFinite(agent.pos.z) ||
      agent.pos.y < -8
    ) {
      respawnRoach(agent, patrolPoints, cb);
      continue;
    }

    // Handle stunned physics & reliable knockout respawn
    if (agent.state === 'stunned') {
      agent.stunTimer -= dt;
      agent.pos.addScaledVector(agent.vel, dt);
      cb.resolveHorizontalCollision(agent.pos, 0.34, 1.0, agent.vel);
      agent.pos.x = THREE.MathUtils.clamp(agent.pos.x, -58, 56);
      agent.pos.z = THREE.MathUtils.clamp(agent.pos.z, -58, 48);
      agent.vel.x *= Math.pow(0.08, dt);
      agent.vel.z *= Math.pow(0.08, dt);
      agent.vel.y -= 22 * dt;

      const floorY = cb.sampleFloorY(agent.pos.x, agent.pos.y + 0.5, agent.pos.z);
      if (agent.pos.y <= floorY) {
        agent.pos.y = floorY;
        agent.vel.y = Math.abs(agent.vel.y) > 4 ? -agent.vel.y * 0.35 : 0;
      }

      if (agent.stunTimer <= 0) {
        if (agent.hp <= 0) {
          respawnRoach(agent, patrolPoints, cb);
          continue;
        }
        agent.state = 'escape';
        agent.stateTimer = 3.2;
        cb.onPopup(agent.pos, 'YIKES!', '#39ff14');
      }
      agent.rig.root.position.copy(agent.pos);
      agent.rig.root.rotation.y = agent.yaw;
      agent.rig.update(dt, time, 0, 'stunned');
      continue;
    }

    // Distance to Oggy (3D)
    const distToPlayer = agent.pos.distanceTo(playerPos);
    const sameFloor = Math.abs(agent.pos.y - playerPos.y) < 2.2;

    // Count nearby cooperative cockroaches for prank synergy!
    const nearBuddy = agents.find(
      (other) => other.id !== agent.id && other.state !== 'stunned' && other.state !== 'caught' && other.pos.distanceTo(agent.pos) < 5.5
    );

    // State transitions
    agent.stateTimer -= dt;

    if (sameFloor && distToPlayer < agent.personality.escapeDist && agent.state !== 'escape' && agent.state !== 'attack') {
      // Bold/cooperative roaches sometimes counter-attack instead of fleeing!
      if (
        agent.attackCooldown <= 0 &&
        distToPlayer < 4.2 &&
        (Math.random() < agent.personality.aggression * 0.45 || nearBuddy)
      ) {
        agent.state = 'attack';
        agent.stateTimer = 2.0;
        cb.onPopup(agent.pos, nearBuddy ? 'TAG TEAM!' : 'BONK!', '#ff6b6b');
      } else if (Math.random() < 0.35 && hideSpots.length > 0) {
        const bestSpot = pickNearestHideSpot(hideSpots, agent.pos);
        if (bestSpot) {
          agent.targetHideSpot = bestSpot;
          agent.targetPos.copy(bestSpot.pos);
          agent.state = 'hide';
          agent.stateTimer = 5.5;
        }
      } else {
        agent.state = 'escape';
        agent.stateTimer = 3.2;
        pickEscapePoint(agent, playerPos, patrolPoints);
        cb.onGiggle();
      }
    } else if (agent.stateTimer <= 0) {
      // Choose next autonomous mischievous action
      const roll = Math.random();
      if (agent.carryingProp) {
        // Drop stolen food in a sneaky hide spot!
        const dropSpot = hideSpots[Math.floor(Math.random() * hideSpots.length)];
        agent.targetPos.copy(dropSpot.exitPos);
        agent.state = 'escape';
        agent.stateTimer = 4.0;
      } else if (roll < agent.personality.prankBias * 0.38 && agent.prankCooldown <= 0 && activeTraps.length < 4) {
        // Cooperative prank / trap drop
        agent.state = 'prank';
        agent.stateTimer = 1.6;
        agent.targetPos.copy(agent.pos);
      } else if (roll < agent.personality.foodBias * 0.65) {
        // Look for nearby food to steal
        const food = props.find(
          (p) => p.kind === 'food' && !p.isHeld && !p.pickedBy && p.position.distanceTo(agent.pos) < 18
        );
        if (food) {
          agent.state = 'steal';
          agent.targetPos.copy(food.position);
          agent.stateTimer = 5.0;
        } else {
          pickPatrol(agent, patrolPoints);
        }
      } else if (roll < 0.8 && hideSpots.length > 0) {
        const hs = hideSpots[Math.floor(Math.random() * hideSpots.length)];
        agent.targetHideSpot = hs;
        agent.targetPos.copy(hs.pos);
        agent.state = 'hide';
        agent.stateTimer = 4.8;
      } else {
        pickPatrol(agent, patrolPoints);
      }
    }

    // State execution
    let moveSpeed = agent.speedBase * 0.58;
    let animMode: 'idle' | 'run' | 'hide' | 'prank' | 'attack' = 'run';

    if (agent.state === 'escape') {
      moveSpeed = agent.speedBase * 1.15;
      animMode = 'run';
      if (agent.pos.distanceTo(agent.targetPos) < 1.2) {
        // Release carried food when safe
        if (agent.carryingProp) {
          agent.carryingProp.pickedBy = null;
          agent.carryingProp.isHeld = false;
          agent.carryingProp.position.set(agent.pos.x, agent.pos.y + 0.15, agent.pos.z);
          agent.carryingProp.mesh?.position.copy(agent.carryingProp.position);
          agent.carryingProp = null;
        }
        if (distToPlayer < 7.5) pickEscapePoint(agent, playerPos, patrolPoints);
        else agent.stateTimer = 0;
      }
    } else if (agent.state === 'attack') {
      moveSpeed = agent.speedBase * 1.08;
      agent.targetPos.copy(playerPos);
      animMode = 'attack';
      if (distToPlayer < 1.6 && sameFloor && agent.attackCooldown <= 0) {
        agent.attackCooldown = 2.6;
        cb.onRoachAttackOggy(agent);
        agent.state = 'escape';
        agent.stateTimer = 2.8;
        pickEscapePoint(agent, playerPos, patrolPoints);
        cb.onGiggle();
      }
    } else if (agent.state === 'prank') {
      moveSpeed = 0;
      animMode = 'prank';
      if (agent.stateTimer < 0.7 && agent.prankCooldown <= 0) {
        agent.prankCooldown = nearBuddy ? 9 : 15;
        const kinds: Array<'banana' | 'pie' | 'spring'> = ['banana', 'pie', 'spring'];
        const chosen = agent.id === 'joey' ? 'spring' : agent.id === 'deedee' ? 'pie' : kinds[Math.floor(Math.random() * 3)];
        cb.onSpawnTrap(agent.pos.clone(), chosen, agent.id);
        cb.onPopup(agent.pos, 'HEHE!', '#39ff14');
        cb.onGiggle();
        agent.state = 'escape';
        agent.stateTimer = 2.4;
        pickEscapePoint(agent, playerPos, patrolPoints);
      }
    } else if (agent.state === 'hide') {
      const d = agent.pos.distanceTo(agent.targetPos);
      if (d < 0.9) {
        moveSpeed = 0;
        animMode = 'hide';
      } else {
        moveSpeed = agent.speedBase * 0.92;
        animMode = 'run';
      }
    } else if (agent.state === 'steal') {
      const food = props.find(
        (p) => p.kind === 'food' && !p.isHeld && !p.pickedBy && p.position.distanceTo(agent.targetPos) < 1.5
      );
      if (!food) {
        pickPatrol(agent, patrolPoints);
      } else if (agent.pos.distanceTo(food.position) < 1.2) {
        food.pickedBy = agent.id;
        food.isHeld = true;
        agent.carryingProp = food;
        cb.onPopup(agent.pos, 'YOINK!', '#ffe600');
        cb.onGiggle();
        agent.state = 'escape';
        agent.stateTimer = 4.0;
        pickEscapePoint(agent, playerPos, patrolPoints);
      }
    } else {
      // patrol / investigate
      if (agent.pos.distanceTo(agent.targetPos) < 1.0) {
        moveSpeed = 0;
        animMode = 'idle';
      }
    }

    // Move smoothly toward target (with vertical stair/floor stepping)
    if (moveSpeed > 0.01) {
      _dir.subVectors(agent.targetPos, agent.pos);
      const flatDist = Math.hypot(_dir.x, _dir.z);
      if (flatDist > 0.1) {
        _dir.x /= flatDist;
        _dir.z /= flatDist;
        agent.pos.x += _dir.x * moveSpeed * dt;
        agent.pos.z += _dir.z * moveSpeed * dt;
        const targetYaw = Math.atan2(_dir.x, _dir.z);
        agent.yaw = lerpAngle(agent.yaw, targetYaw, Math.min(1, dt * 10));

        // Open closed doors so roaches can cleverly escape between rooms!
        cb.onOpenDoorIfClosed(agent.pos);
        // Prevent cockroaches from passing through solid walls and furniture
        cb.resolveHorizontalCollision(agent.pos, 0.32, 1.0);
      }
      // Match floor height smoothly if traversing between floors
      const sampledY = cb.sampleFloorY(agent.pos.x, agent.pos.y + 0.5, agent.pos.z);
      agent.pos.y = THREE.MathUtils.lerp(agent.pos.y, sampledY, Math.min(1, dt * 8));
      // Keep inside playable suburban bounds
      agent.pos.x = THREE.MathUtils.clamp(agent.pos.x, -58, 56);
      agent.pos.z = THREE.MathUtils.clamp(agent.pos.z, -58, 48);
    }

    // Sync carried stolen food prop
    if (agent.carryingProp && agent.carryingProp.mesh) {
      agent.rig.carryAnchor.getWorldPosition(agent.carryingProp.position);
      agent.carryingProp.mesh.position.copy(agent.carryingProp.position);
    }

    agent.rig.root.position.copy(agent.pos);
    agent.rig.root.rotation.y = agent.yaw;
    agent.rig.update(dt, time, moveSpeed, animMode);
  }
}

function pickPatrol(agent: RoachAgent, patrolPoints: THREE.Vector3[]): void {
  // Prefer points on the same floor 70% of the time, else teleport/explore another zone!
  const sameFloorPts = patrolPoints.filter((p) => Math.abs(p.y - agent.pos.y) < 2.2);
  const pool = sameFloorPts.length > 0 && Math.random() < 0.72 ? sameFloorPts : patrolPoints;
  const target = pool[Math.floor(Math.random() * pool.length)];
  agent.targetPos.set(
    target.x + (Math.random() - 0.5) * 4,
    target.y,
    target.z + (Math.random() - 0.5) * 4
  );
  agent.state = 'patrol';
  agent.stateTimer = 4 + Math.random() * 4;
}

function pickEscapePoint(agent: RoachAgent, playerPos: THREE.Vector3, patrolPoints: THREE.Vector3[]): void {
  const away = new THREE.Vector3().subVectors(agent.pos, playerPos);
  away.y = 0;
  if (away.lengthSq() < 0.01) away.set(1, 0, 0);
  away.normalize();
  const candidate = agent.pos.clone().addScaledVector(away, 10 + Math.random() * 6);
  candidate.x = THREE.MathUtils.clamp(candidate.x, -56, 54);
  candidate.z = THREE.MathUtils.clamp(candidate.z, -56, 46);
  // Keep escape target on floor or shift to nearest patrol point
  if (candidate.y > 4 && candidate.x > 12) {
    const p = patrolPoints[Math.floor(Math.random() * patrolPoints.length)];
    agent.targetPos.copy(p);
  } else {
    agent.targetPos.copy(candidate);
  }
}

function pickNearestHideSpot(hideSpots: HideSpot[], pos: THREE.Vector3): HideSpot | null {
  let best: HideSpot | null = null;
  let bestD = Infinity;
  for (const h of hideSpots) {
    if (Math.abs(h.pos.y - pos.y) > 2.5) continue;
    const d = h.pos.distanceTo(pos);
    if (d < bestD) {
      bestD = d;
      best = h;
    }
  }
  return best ?? hideSpots[0] ?? null;
}

function respawnRoach(
  agent: RoachAgent,
  patrolPoints: THREE.Vector3[],
  cb: AICallbacks
): void {
  if (agent.carryingProp) {
    agent.carryingProp.pickedBy = null;
    agent.carryingProp.isHeld = false;
    agent.carryingProp = null;
  }
  agent.hp = agent.maxHp;
  agent.stunTimer = 0;
  agent.invulnTimer = 1.6;
  agent.attackCooldown = 1.5;
  agent.prankCooldown = 6 + Math.random() * 5;
  agent.vel.set(0, 0, 0);
  // Respawn cleanly at home spawn (or clear ground patrol point)
  agent.pos.copy(agent.spawnPos);
  agent.pos.y = cb.sampleFloorY(agent.pos.x, agent.pos.y + 0.5, agent.pos.z);
  agent.state = 'patrol';
  agent.stateTimer = 2.0;
  pickPatrol(agent, patrolPoints);
  agent.rig.root.position.copy(agent.pos);
  agent.rig.root.rotation.y = agent.yaw;
  agent.rig.shadow.visible = true;
  cb.onPopup(agent.pos, "I'M BACK!", '#39ff14');
  cb.onGiggle();
  cb.onRoachRespawn?.(agent);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
