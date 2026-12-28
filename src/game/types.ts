import type * as THREE from 'three';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type WeatherMode = 'clear' | 'rain' | 'cycle';
export type TimeMode = 'cycle' | 'morning' | 'noon' | 'sunset' | 'night';
export type GameMode = 'menu' | 'playing' | 'paused';
export type MenuPanel = 'none' | 'settings' | 'graphics' | 'sound' | 'about';

export type PlayableCharacter = 'oggy' | 'jack';

export interface MissionItem {
  id: string;
  title: string;
  progress: number;
  goal: number;
  done: boolean;
}

export type CockroachId = 'joey' | 'deedee' | 'marky';

export type RoachAIState =
  | 'patrol'
  | 'investigate'
  | 'steal'
  | 'hide'
  | 'escape'
  | 'prank'
  | 'attack'
  | 'stunned'
  | 'caught';

export interface GameSettings {
  cameraSensitivity: number; // 0.3 to 2.5
  cameraDistance: number; // 2.2 to 7.5 (default close 3.6m over-the-shoulder)
  shoulderOffset: boolean;
  invertY: boolean;
  showTouchControls: 'auto' | 'always' | 'hidden';
  graphicsQuality: GraphicsQuality;
  shadowsEnabled: boolean;
  bloomEnabled: boolean;
  fov: number; // 55 to 85
  masterVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  ambientVolume: number; // 0 to 1
  muted: boolean;
  weatherMode: WeatherMode;
  timeMode: TimeMode;
  showMinimap: boolean;
}

export interface Vec3Data {
  x: number;
  y: number;
  z: number;
}

export interface SavedGameState {
  version: number;
  timestamp: number;
  playerPos: Vec3Data;
  playerYaw: number;
  camYaw: number;
  camPitch: number;
  health: number;
  energy: number;
  score: number;
  knockouts: number;
  pranksSurvived: number;
  discoveredAreas: string[];
  openDoors: string[];
  lightsOff: string[];
  openCupboards: string[];
  elevatorFloor: number; // 0=basement, 1=ground, 2=upper, 3=roof
  timeOfDay: number; // 0..24
  isRaining: boolean;
  currentArea: string;
  activeCharacter?: PlayableCharacter;
  jackUnlocked?: boolean;
  hasDrivenCar?: boolean;
  hasSlept?: boolean;
  carPos?: Vec3Data;
  carYaw?: number;
}

export interface RoachHudInfo {
  id: CockroachId;
  name: string;
  color: string;
  state: RoachAIState;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
  y: number;
  distance: number;
  carryingItem?: string;
}

export interface MinimapData {
  playerX: number;
  playerZ: number;
  playerY: number;
  playerYaw: number;
  camYaw: number;
  roaches: Array<{ id: CockroachId; x: number; z: number; y: number; color: string; stunned: boolean }>;
  traps: Array<{ x: number; z: number }>;
}

export interface ScreenPopup {
  id: number;
  text: string;
  color: string;
  screenX: number; // 0..100 %
  screenY: number; // 0..100 %
  scale: number;
  opacity: number;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  score: number;
  knockouts: number;
  comboCount: number;
  currentArea: string;
  currentFloor: string;
  discoveredCount: number;
  totalAreas: number;
  timeOfDay: number;
  isRaining: boolean;
  attackCooldown: number; // 0..1 remaining
  dodgeCooldown: number; // 0..1 remaining
  interactPrompt: string | null;
  carryingLabel: string | null;
  isSwimming: boolean;
  isRunning: boolean;
  isStunned: boolean;
  toast: { text: string; accent: string; sub?: string } | null;
  roaches: RoachHudInfo[];
  minimap: MinimapData;
  popups: ScreenPopup[];
  elevatorLevel: number;
  webglLost: boolean;
  activeCharacter: PlayableCharacter;
  jackUnlocked: boolean;
  isDriving: boolean;
  isSleeping: boolean;
  carSpeed: number;
  missions: MissionItem[];
}

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  active: boolean;
  isFloor?: boolean;
  isStair?: boolean;
  isWater?: boolean;
  oneWayTop?: boolean;
}

export interface StairRamp {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z'; // direction of ascent
  dir: 1 | -1; // 1 means y rises as coord increases
}

export type InteractableKind =
  | 'door'
  | 'secret_door'
  | 'cupboard'
  | 'light'
  | 'elevator'
  | 'prop'
  | 'portal'
  | 'trampoline'
  | 'food'
  | 'bed'
  | 'car';

export interface Interactable {
  id: string;
  kind: InteractableKind;
  label: string;
  position: THREE.Vector3;
  radius: number;
  mesh?: THREE.Object3D;
  state?: boolean; // open/on
  colliderId?: string;
  targetPos?: THREE.Vector3;
  floorTarget?: number;
  lightRefs?: THREE.Light[];
  emissiveMats?: THREE.MeshStandardMaterial[];
  basePos?: THREE.Vector3;
  baseRotY?: number;
  currentAnim?: number; // 0..1
  pickedBy?: 'player' | CockroachId | null;
  velocity?: THREE.Vector3;
  isHeld?: boolean;
  healAmount?: number;
  hideSpotId?: string;
  areaTag?: string;
}

export interface AreaZone {
  id: string;
  name: string;
  floorLabel: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  secret?: boolean;
}

export interface HideSpot {
  id: string;
  pos: THREE.Vector3;
  exitPos: THREE.Vector3;
  label: string;
  occupiedBy?: CockroachId | null;
}

export interface ActiveTrap {
  id: number;
  mesh: THREE.Group;
  kind: 'banana' | 'pie' | 'spring';
  pos: THREE.Vector3;
  life: number;
  owner: CockroachId;
}

export const TOTAL_DISCOVERABLE_AREAS = 26;

export const DEFAULT_SETTINGS: GameSettings = {
  cameraSensitivity: 1.0,
  cameraDistance: 3.6,
  shoulderOffset: true,
  invertY: false,
  showTouchControls: 'auto',
  graphicsQuality: 'high',
  shadowsEnabled: true,
  bloomEnabled: false,
  fov: 64,
  masterVolume: 0.8,
  sfxVolume: 0.85,
  ambientVolume: 0.45,
  muted: false,
  weatherMode: 'cycle',
  timeMode: 'cycle',
  showMinimap: true,
};

export const INITIAL_PLAYER_SPAWN: Vec3Data = { x: 0, y: 0.02, z: 2.2 };
