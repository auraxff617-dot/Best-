import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ActiveTrap,
  GameMode,
  GameSettings,
  HudSnapshot,
  INITIAL_PLAYER_SPAWN,
  Interactable,
  MissionItem,
  PlayableCharacter,
  SavedGameState,
  ScreenPopup,
  TOTAL_DISCOVERABLE_AREAS,
} from './types';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  createCockroachCharacter,
  createOggyCharacter,
  OggyAnimState,
  OggyExpression,
  OggyRig,
} from './characters';
import { WeatherSystem } from './weather';
import { buildOpenWorld, BuiltWorld } from './worldBuilder';
import {
  createRoachAgents,
  createTrapMesh,
  RoachAgent,
  updateRoachAI,
} from './ai';
import { SoundEngine } from './audio';
import { loadSavedGame, saveGameState } from './storage';
import { createCityNpcBots, NpcBot, updateNpcBots } from './npcBots';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface WorldPopup {
  id: number;
  pos: THREE.Vector3;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class OggyGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private textures!: ProceduralTextureSet;
  private weather!: WeatherSystem;
  private world!: BuiltWorld;
  private oggy!: OggyRig;
  private oggyRig!: OggyRig;
  private jackRig!: OggyRig;
  private activeCharacter: PlayableCharacter = 'oggy';
  private jackUnlocked = false;
  private hasDrivenCar = false;
  private hasSlept = false;
  private roaches: RoachAgent[] = [];
  private npcBots: NpcBot[] = [];
  private sound = new SoundEngine();

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private webglLost = false;
  private lastTime = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private autosaveAccum = 0;

  private mode: GameMode = 'menu';
  private settings: GameSettings;

  // Player state
  private playerPos = new THREE.Vector3(
    INITIAL_PLAYER_SPAWN.x,
    INITIAL_PLAYER_SPAWN.y,
    INITIAL_PLAYER_SPAWN.z
  );
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI; // face outward or into living room
  private onGround = true;
  private coyoteTimer = 0;
  private isSwimming = false;
  private health = 100;
  private maxHealth = 100;
  private energy = 100;
  private maxEnergy = 100;
  private score = 0;
  private knockouts = 0;
  private pranksSurvived = 0;
  private regenDelay = 0;

  // Combat & Action state
  private attackCooldown = 0;
  private attackAnimTimer = 0;
  private attackState: OggyAnimState = 'punch1';
  private comboCount = 0;
  private comboResetTimer = 0;
  private dodgeCooldown = 0;
  private dodgeTimer = 0;
  private stunTimer = 0;
  private hurtTimer = 0;
  private invulnTimer = 0;
  private footstepTimer = 0;
  private bounceCooldown = 0;

  // Holding / Catching / Driving / Sleeping state
  private heldProp: Interactable | null = null;
  private caughtRoach: RoachAgent | null = null;
  private isDriving = false;
  private carPos = new THREE.Vector3(16.2, 0, -0.5);
  private carYaw = 0; // faces +Z toward garage door
  private carSpeed = 0;
  private carSteer = 0;
  private sleepTimer = 0;
  private carResetPos = new THREE.Vector3(16.2, 0, -0.5);

  // Close Over-The-Shoulder Camera state
  private camYaw = 0;
  private camPitch = 0.2;
  private camDist = 3.6;
  private smoothCamDist = 3.6;
  private smoothShoulder = 0.52;
  private camTargetY = 1.5;
  private currentCamPos = new THREE.Vector3(0.55, 2.5, 5.8);
  private camShake = 0;
  private menuOrbitAngle = 0.35;
  private lastRenderW = 1;
  private lastRenderH = 1;

  // Area discovery & toast
  private discoveredAreas = new Set<string>();
  private currentArea = 'Grand Living Room';
  private currentFloor = 'Ground Floor';
  private toast: { text: string; accent: string; sub?: string; timer: number } | null = null;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private runToggle = false;
  private runHold = false;
  private mouseLookActive = false;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Pooled cartoon particles & traps & popups
  private particles: Particle[] = [];
  private activeTraps: ActiveTrap[] = [];
  private trapIdCounter = 1;
  private popups: WorldPopup[] = [];
  private popupIdCounter = 1;

  // World open/off sets for Save/Load
  private openDoors = new Set<string>();
  private lightsOff = new Set<string>();
  private openCupboards = new Set<string>();

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    this.container = container;
    this.settings = { ...settings };
    this.onHudUpdate = onHudUpdate;
    this.sound.configure(settings.masterVolume, settings.sfxVolume, settings.ambientVolume, settings.muted);

    this.initScene();
    this.applyGraphicsSettings();
    this.bindEvents();

    // Load initial world state softly so menu orbit shows real 3D house
    this.currentArea = 'Oggy Villa';
    this.discoveredAreas.add('living_room');

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const initW = Math.max(1, this.container.clientWidth || window.innerWidth);
    const initH = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.lastRenderW = initW;
    this.lastRenderH = initH;
    this.renderer.setSize(initW, initH);

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8ecdf7);
    this.scene.fog = new THREE.FogExp2(0x8ecdf7, 0.0082);

    // Zero-dependency studio reflections via RoomEnvironment (dialed back for matte realism)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const w = initW;
    const h = initH;
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, w / h, 0.22, 380);

    // Balanced warm/cool natural daylight rig
    this.sunLight = new THREE.DirectionalLight(0xfff0d6, 1.55);
    this.sunLight.position.set(22, 34, 24);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = 2.5;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x9ec5e8, 0x4d5440, 0.48);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0xd4e4f7, 0.16);
    this.rimLight.position.set(-20, 16, -24);
    this.scene.add(this.rimLight);

    // Procedural textures & weather
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.weather = new WeatherSystem(
      this.scene,
      this.sunLight,
      this.hemiLight,
      this.rimLight,
      this.isSoftwareGl ? 220 : 650
    );

    // Build entire 3D open world & Infinite Space House
    this.world = buildOpenWorld(this.scene, this.textures, this.weather);

    // Build composite animated characters: Oggy & unlockable cousin Jack
    this.oggyRig = createOggyCharacter(this.textures.contactShadow, this.textures.furBump, 'oggy');
    this.jackRig = createOggyCharacter(this.textures.contactShadow, this.textures.furBump, 'jack');
    this.oggyRig.root.position.copy(this.playerPos);
    this.jackRig.root.position.copy(this.playerPos);
    this.jackRig.root.visible = false;
    this.scene.add(this.oggyRig.root);
    this.scene.add(this.jackRig.root);
    this.oggy = this.oggyRig;

    const roachRigs = [
      createCockroachCharacter('joey', this.textures.contactShadow, this.textures.chitinBump),
      createCockroachCharacter('deedee', this.textures.contactShadow, this.textures.chitinBump),
      createCockroachCharacter('marky', this.textures.contactShadow, this.textures.chitinBump),
    ];
    roachRigs.forEach((r) => this.scene.add(r.root));
    this.roaches = createRoachAgents(roachRigs);

    // Spawn Bob, Olivia, store staff, police officer & strolling city citizens (distance-culled for mobile FPS)
    this.npcBots = createCityNpcBots(this.scene, this.textures.contactShadow);

    // Pre-allocate pooled cartoon particle meshes
    const pGeo = new THREE.OctahedronGeometry(0.14, 0);
    for (let i = 0; i < 42; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(pGeo, pMat);
      m.visible = false;
      this.scene.add(m);
      this.particles.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.6 });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private ensureComposer(): void {
    if (this.composer || this.isSoftwareGl) return;
    const w = Math.max(1, this.lastRenderW);
    const h = Math.max(1, this.lastRenderH);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
      0.1, // ultra-subtle natural highlight bloom only when explicitly enabled
      0.28,
      1.45
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.composer.setSize(w, h);
  }

  public applySettings(newSettings?: GameSettings): void {
    if (newSettings) {
      this.settings = { ...newSettings };
    }
    this.sound.configure(
      this.settings.masterVolume,
      this.settings.sfxVolume,
      this.settings.ambientVolume,
      this.settings.muted
    );
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.applyGraphicsSettings();
  }

  private applyGraphicsSettings(): void {
    const q = this.settings.graphicsQuality;
    let dpr = 1;
    let shadowSize = 512;
    let shadows = this.settings.shadowsEnabled && !this.isSoftwareGl;

    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (this.isSoftwareGl) {
      dpr = 1;
      shadows = false;
    } else if (q === 'low') {
      dpr = Math.min(window.devicePixelRatio || 1, 1.0);
      shadows = false;
    } else if (q === 'medium') {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      shadowSize = 1024;
    } else if (q === 'high') {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      shadowSize = 1536;
    } else {
      dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.75 : 2.0);
      shadowSize = 2048;
    }

    this.camDist = THREE.MathUtils.clamp(this.settings.cameraDistance ?? 3.6, 2.2, 7.5);
    this.smoothCamDist = this.camDist;
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = shadows;
    this.sunLight.castShadow = shadows;
    const wantBloom =
      !this.isSoftwareGl &&
      this.settings.bloomEnabled &&
      (q === 'high' || q === 'ultra');
    if (wantBloom) {
      this.ensureComposer();
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = wantBloom;
    }
    if (this.sunLight.shadow.mapSize.width !== shadowSize) {
      this.sunLight.shadow.mapSize.width = shadowSize;
      this.sunLight.shadow.mapSize.height = shadowSize;
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
  }

  // =========================================================================
  // GAME LIFECYCLE CONTROLS (CALLED BY REACT UI)
  // =========================================================================
  public startNewGame(): void {
    this.sound.unlock();
    this.sound.playClick();
    this.playerPos.set(INITIAL_PLAYER_SPAWN.x, INITIAL_PLAYER_SPAWN.y, INITIAL_PLAYER_SPAWN.z);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.25;
    this.health = 100;
    this.energy = 100;
    this.score = 0;
    this.knockouts = 0;
    this.pranksSurvived = 0;
    this.discoveredAreas.clear();
    this.discoveredAreas.add('living_room');
    this.openDoors.clear();
    this.lightsOff.clear();
    this.openCupboards.clear();
    for (const it of this.world.interactables) {
      if (it.kind === 'door' || it.kind === 'secret_door') this.world.setDoorState(it.id, false, true);
      else if (it.kind === 'cupboard') this.world.setCupboardState(it.id, false, true);
      else if (it.kind === 'light') this.world.setLightState(it.id, true);
    }
    this.releaseHeldItems();
    for (const r of this.roaches) {
      r.hp = r.maxHp;
      r.stunTimer = 0;
      r.invulnTimer = 0;
      r.state = 'patrol';
      r.stateTimer = 2 + Math.random() * 2;
      r.pos.copy(r.spawnPos);
      r.vel.set(0, 0, 0);
      if (r.carryingProp) {
        r.carryingProp.pickedBy = null;
        r.carryingProp.isHeld = false;
        r.carryingProp = null;
      }
      r.rig.root.position.copy(r.pos);
      r.rig.shadow.visible = true;
    }
    this.world.setElevatorFloor(1, true);
    this.exitCar(true);
    this.resetCarToGarage();
    this.sleepTimer = 0;
    this.clearTraps();
    this.mode = 'playing';
    this.showToast('Oggy Infinite World', '#39ff14');
    this.saveNow(true);
    this.emitHud();
  }

  public continueGame(): void {
    this.sound.unlock();
    this.sound.playClick();
    const saved = loadSavedGame();
    if (!saved) {
      this.startNewGame();
      return;
    }
    this.playerPos.set(saved.playerPos.x, saved.playerPos.y, saved.playerPos.z);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = saved.playerYaw ?? 0;
    this.camYaw = saved.camYaw ?? 0;
    this.camPitch = THREE.MathUtils.clamp(saved.camPitch ?? 0.25, -0.35, 1.05);
    this.health = THREE.MathUtils.clamp(saved.health ?? 100, 15, this.maxHealth);
    this.energy = THREE.MathUtils.clamp(saved.energy ?? 100, 10, this.maxEnergy);
    this.score = saved.score ?? 0;
    this.knockouts = saved.knockouts ?? 0;
    this.pranksSurvived = saved.pranksSurvived ?? 0;
    this.discoveredAreas = new Set(saved.discoveredAreas ?? ['living_room']);
    this.openDoors = new Set(saved.openDoors ?? []);
    this.lightsOff = new Set(saved.lightsOff ?? []);
    this.openCupboards = new Set(saved.openCupboards ?? []);
    this.weather.timeOfDay = saved.timeOfDay ?? 10.5;
    this.weather.isRaining = Boolean(saved.isRaining);

    // Restore interactive world states
    this.openDoors.forEach((id) => this.world.setDoorState(id, true, true));
    this.lightsOff.forEach((id) => this.world.setLightState(id, false));
    this.openCupboards.forEach((id) => this.world.setCupboardState(id, true, true));
    this.world.setElevatorFloor(saved.elevatorFloor ?? 1, true);

    // Restore missions, Jack unlock, active character & car position
    this.hasDrivenCar = Boolean(saved.hasDrivenCar);
    this.hasSlept = Boolean(saved.hasSlept);
    this.jackUnlocked = Boolean(saved.jackUnlocked);
    this.checkMissionsAndUnlock(true);
    if (saved.activeCharacter === 'jack' && this.jackUnlocked) {
      this.selectCharacter('jack', true);
    } else {
      this.selectCharacter('oggy', true);
    }
    if (saved.carPos) {
      this.carPos.set(saved.carPos.x, 0, saved.carPos.z);
      this.carYaw = saved.carYaw ?? 0;
      this.syncCarTransformAndCollider();
    } else {
      this.resetCarToGarage();
    }
    this.exitCar(true);
    this.sleepTimer = 0;

    this.mode = 'playing';
    this.showToast('Game Restored', '#39ff14', saved.currentArea || 'Oggy Villa');
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.sound.playClick();
    this.mode = 'paused';
    this.joyX = 0;
    this.joyY = 0;
    this.keys.clear();
    this.saveNow(true);
    this.emitHud();
  }

  public resumeGame(): void {
    this.sound.unlock();
    this.sound.playClick();
    this.mode = 'playing';
    this.lastTime = performance.now();
    this.emitHud();
  }

  public returnToMenu(): void {
    this.sound.playClick();
    this.saveNow(true);
    this.mode = 'menu';
    this.joyX = 0;
    this.joyY = 0;
    this.keys.clear();
    this.emitHud();
  }

  public saveNow(silent = false): void {
    const state: SavedGameState = {
      version: 1,
      timestamp: Date.now(),
      playerPos: { x: this.playerPos.x, y: this.playerPos.y, z: this.playerPos.z },
      playerYaw: this.playerYaw,
      camYaw: this.camYaw,
      camPitch: this.camPitch,
      health: this.health,
      energy: this.energy,
      score: this.score,
      knockouts: this.knockouts,
      pranksSurvived: this.pranksSurvived,
      discoveredAreas: Array.from(this.discoveredAreas),
      openDoors: Array.from(this.openDoors),
      lightsOff: Array.from(this.lightsOff),
      openCupboards: Array.from(this.openCupboards),
      elevatorFloor: this.world.targetElevatorFloor,
      timeOfDay: this.weather.timeOfDay,
      isRaining: this.weather.isRaining,
      currentArea: this.currentArea,
      activeCharacter: this.activeCharacter,
      jackUnlocked: this.jackUnlocked,
      hasDrivenCar: this.hasDrivenCar,
      hasSlept: this.hasSlept,
      carPos: { x: this.carPos.x, y: 0, z: this.carPos.z },
      carYaw: this.carYaw,
    };
    const ok = saveGameState(state);
    if (!silent && ok) {
      this.sound.playSave();
      this.showToast('Game Saved', '#39ff14', `${this.currentArea} · ${this.discoveredAreas.size}/${TOTAL_DISCOVERABLE_AREAS} areas`);
    }
  }

  // Mobile Touch / HUD action hooks
  public setJoystick(x: number, y: number): void {
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public rotateCamera(dx: number, dy: number): void {
    const cdx = THREE.MathUtils.clamp(dx, -80, 80);
    const cdy = THREE.MathUtils.clamp(dy, -80, 80);
    const sens = this.settings.cameraSensitivity * 0.0055;
    this.camYaw -= cdx * sens;
    const inv = this.settings.invertY ? -1 : 1;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + cdy * sens * inv, -0.32, 1.08);
  }

  public triggerJump(): void {
    this.sound.unlock();
    if (this.mode !== 'playing' || this.stunTimer > 0 || this.sleepTimer > 0) return;
    if (this.isDriving) {
      // Handbrake while driving
      this.carSpeed *= 0.35;
      return;
    }
    if (this.isSwimming) {
      this.playerVel.y = 7.2;
      this.sound.playSplash();
      return;
    }
    if (this.onGround || this.coyoteTimer > 0) {
      this.playerVel.y = 9.8;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.sound.playJump();
      this.spawnBurst(this.playerPos, 0xffffff, 5, 2.5);
    }
  }

  public setRunHold(active: boolean): void {
    this.runHold = active;
  }

  public toggleRun(): void {
    this.runToggle = !this.runToggle;
  }

  public triggerAttack(): void {
    this.sound.unlock();
    if (this.mode !== 'playing' || this.stunTimer > 0 || this.attackCooldown > 0 || this.isDriving || this.sleepTimer > 0) return;

    // If holding a prop or caught roach, throw it with comic power!
    if (this.caughtRoach || this.heldProp) {
      this.throwHeldObject();
      return;
    }

    this.comboCount = this.comboResetTimer > 0 ? (this.comboCount % 3) + 1 : 1;
    this.comboResetTimer = 1.25;
    this.attackCooldown = 0.28;
    this.attackAnimTimer = 0.26;
    this.attackState = this.comboCount === 1 ? 'punch1' : this.comboCount === 2 ? 'punch2' : 'kick';
    this.sound.playPunch(this.comboCount);

    // Slight forward lunge toward facing direction
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);
    this.playerVel.x += fwdX * 3.8;
    this.playerVel.z += fwdZ * 3.8;

    // Jump slam bonus if airborne! Jack hits 20% harder than Oggy!
    const isJumpAttack = !this.onGround && !this.isSwimming;
    const hitRange = isJumpAttack ? 3.2 : 2.65;
    const powerMul = this.activeCharacter === 'jack' ? 1.2 : 1.0;
    const dmg = Math.round((isJumpAttack ? 45 : this.comboCount === 3 ? 40 : 28) * powerMul);

    let hitAny = false;
    for (const r of this.roaches) {
      if (r.state === 'caught') continue;
      const dist = r.pos.distanceTo(this.playerPos);
      if (dist <= hitRange && r.invulnTimer <= 0) {
        hitAny = true;
        r.hp -= dmg;
        r.invulnTimer = 0.22;
        const knockDir = new THREE.Vector3().subVectors(r.pos, this.playerPos);
        knockDir.y = 0;
        if (knockDir.lengthSq() < 0.01) knockDir.set(fwdX, 0, fwdZ);
        knockDir.normalize();
        r.vel.set(knockDir.x * 11, isJumpAttack ? 8 : 5.5, knockDir.z * 11);
        r.state = 'stunned';
        r.stunTimer = r.hp <= 0 ? 4.8 : 2.2;
        // Release stolen food if hit!
        if (r.carryingProp) {
          r.carryingProp.pickedBy = null;
          r.carryingProp.isHeld = false;
          r.carryingProp.position.set(r.pos.x, r.pos.y + 0.2, r.pos.z);
          r.carryingProp.mesh?.position.copy(r.carryingProp.position);
          r.carryingProp = null;
        }
        this.sound.playBonk();
        this.camShake = 0.16;
        this.spawnBurst(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xffe600, 10, 6);
        this.addPopup(
          r.pos.clone().add(new THREE.Vector3(0, 1.3, 0)),
          r.hp <= 0 ? 'K.O.!!' : this.comboCount === 3 ? 'POW!' : isJumpAttack ? 'WHAM!' : 'BONK!',
          r.hp <= 0 ? '#39ff14' : '#ffe600'
        );
        this.score += r.hp <= 0 ? 150 : 40;
        if (r.hp <= 0) {
          this.knockouts++;
          this.showToast(`${r.rig.name} Knocked Out!`, '#39ff14');
          this.checkMissionsAndUnlock();
        }
      }
    }

    if (!hitAny) {
      // Comic dust puff
      _tmpVec.set(this.playerPos.x + fwdX * 1.1, this.playerPos.y + 1.0, this.playerPos.z + fwdZ * 1.1);
      this.spawnBurst(_tmpVec, 0xd8f3dc, 3, 2.2);
    }
  }

  public triggerDodge(): void {
    this.sound.unlock();
    if (this.mode !== 'playing' || this.dodgeCooldown > 0 || this.energy < 18) return;
    this.energy = Math.max(0, this.energy - 18);
    this.dodgeCooldown = 0.9;
    this.dodgeTimer = 0.28;
    this.invulnTimer = 0.45;
    this.sound.playDodge();
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);
    this.playerVel.x = fwdX * 14.5;
    this.playerVel.z = fwdZ * 14.5;
    this.spawnBurst(this.playerPos, 0x39ff14, 6, 3.2);
  }

  public triggerInteract(): void {
    this.sound.unlock();
    if (this.mode !== 'playing' || this.stunTimer > 0 || this.sleepTimer > 0) return;

    // Exit car cleanly beside driver door
    if (this.isDriving) {
      this.exitCar(false);
      return;
    }

    // If holding something, throw or eat it!
    if (this.caughtRoach) {
      this.throwHeldObject();
      return;
    }
    if (this.heldProp) {
      if (this.heldProp.kind === 'food' && this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + (this.heldProp.healAmount || 25));
        this.energy = this.maxEnergy;
        this.sound.playHeal();
        this.addPopup(this.playerPos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+HP YUM!', '#39ff14');
        this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x39ff14, 8, 3.5);
        // Respawn food cleanly back on kitchen table after eating
        if (this.heldProp.basePos) {
          this.heldProp.position.copy(this.heldProp.basePos);
          this.heldProp.mesh?.position.copy(this.heldProp.basePos);
        }
        this.heldProp.isHeld = false;
        this.heldProp.pickedBy = null;
        this.heldProp = null;
        return;
      }
      this.throwHeldObject();
      return;
    }

    // Priority 1: Catch a stunned cockroach!
    const stunnedNear = this.roaches.find(
      (r) => r.state === 'stunned' && r.pos.distanceTo(this.playerPos) < 2.6
    );
    if (stunnedNear) {
      this.caughtRoach = stunnedNear;
      stunnedNear.state = 'caught';
      this.sound.playPickup();
      this.addPopup(stunnedNear.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 'GOTCHA!', '#39ff14');
      return;
    }

    // Priority 2: Closest world interactable
    const target = this.findNearestInteractable();
    if (!target) return;

    if (target.kind === 'door' || target.kind === 'secret_door') {
      const next = !target.state;
      this.world.setDoorState(target.id, next);
      if (next) this.openDoors.add(target.id);
      else this.openDoors.delete(target.id);
      this.sound.playDoor(next);
      if (target.id === 'secret_bookshelf' && next) {
        this.sound.playPortal();
        this.showToast('Secret Passage Opened!', '#39ff14', 'Enter the Infinite Space Corridor');
        this.score += 100;
      }
    } else if (target.kind === 'cupboard') {
      const next = !target.state;
      this.world.setCupboardState(target.id, next);
      if (next) this.openCupboards.add(target.id);
      else this.openCupboards.delete(target.id);
      this.sound.playDoor(next);
      // Surprise cockroach scare if hiding right there!
      const hiding = this.roaches.find((r) => r.targetHideSpot?.id === target.hideSpotId && r.state === 'hide');
      if (hiding && next) {
        hiding.state = 'stunned';
        hiding.stunTimer = 2.0;
        this.sound.playBonk();
        this.addPopup(hiding.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 'SURPRISE!', '#ffbe0b');
        this.score += 60;
      }
    } else if (target.kind === 'light') {
      const next = !target.state;
      this.world.setLightState(target.id, next);
      if (!next) this.lightsOff.add(target.id);
      else this.lightsOff.delete(target.id);
      this.sound.playLightSwitch();
    } else if (target.kind === 'elevator' && target.floorTarget !== undefined) {
      this.world.setElevatorFloor(target.floorTarget);
      this.sound.playElevator();
      const names = ['Basement', 'Ground Floor', 'Upper Floor', 'Rooftop'];
      this.showToast(`Elevator → ${names[target.floorTarget]}`, '#39ff14');
    } else if (target.kind === 'portal' && target.targetPos) {
      this.playerPos.copy(target.targetPos);
      this.playerVel.set(0, 0, 0);
      this.sound.playPortal();
      this.spawnBurst(this.playerPos, 0x39ff14, 14, 6);
      this.showToast(target.label, '#00f5d4');
    } else if (target.kind === 'prop' || target.kind === 'food') {
      target.isHeld = true;
      target.pickedBy = 'player';
      this.heldProp = target;
      this.sound.playPickup();
    } else if (target.kind === 'trampoline') {
      this.playerVel.y = 16.5;
      this.onGround = false;
      this.sound.playBounce();
      this.addPopup(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'BOING!', '#39ff14');
    } else if (target.kind === 'bed') {
      this.sleepUntilMorning();
    } else if (target.kind === 'car') {
      this.enterCar();
    }
  }

  public selectCharacter(char: PlayableCharacter, silent = false): void {
    if (char === 'jack' && !this.jackUnlocked) {
      if (!silent) {
        this.showToast('Jack is Locked', '#ffbe0b', 'Finish all 3 missions to unlock Jack!');
      }
      return;
    }
    this.activeCharacter = char;
    const targetRig = char === 'jack' ? this.jackRig : this.oggyRig;
    const otherRig = char === 'jack' ? this.oggyRig : this.jackRig;
    otherRig.root.visible = false;
    targetRig.root.visible = !this.isDriving;
    targetRig.root.position.copy(this.playerPos);
    targetRig.root.rotation.y = this.playerYaw;
    this.oggy = targetRig;
    if (!silent) {
      this.sound.unlock();
      this.sound.playDiscovery();
      this.showToast(
        char === 'jack' ? 'Playing as Jack!' : 'Playing as Oggy!',
        '#39ff14',
        char === 'jack' ? '+20% Punch Power Bonus' : 'Classic agile hero'
      );
      this.saveNow(true);
      this.emitHud();
    }
  }

  private getMissionsList(): MissionItem[] {
    return [
      {
        id: 'explorer',
        title: 'Explore 3 Areas',
        progress: Math.min(3, this.discoveredAreas.size),
        goal: 3,
        done: this.discoveredAreas.size >= 3,
      },
      {
        id: 'defender',
        title: 'Knock Out 3 Roaches',
        progress: Math.min(3, this.knockouts),
        goal: 3,
        done: this.knockouts >= 3,
      },
      {
        id: 'driver',
        title: "Drive Oggy's Red Car",
        progress: this.hasDrivenCar ? 1 : 0,
        goal: 1,
        done: this.hasDrivenCar,
      },
    ];
  }

  private checkMissionsAndUnlock(silent = false): void {
    if (this.jackUnlocked) return;
    const allDone = this.getMissionsList().every((m) => m.done);
    if (allDone) {
      this.jackUnlocked = true;
      if (!silent) {
        this.sound.playDiscovery();
        this.showToast('JACK UNLOCKED!', '#39ff14', 'Switch to Jack in Pause or Main Menu');
        this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x39ff14, 18, 6.5);
        this.saveNow(true);
      }
    }
  }

  private sleepUntilMorning(): void {
    this.sleepTimer = 1.65;
    this.hasSlept = true;
    this.health = this.maxHealth;
    this.energy = this.maxEnergy;
    this.stunTimer = 0;
    this.hurtTimer = 0;
    this.weather.timeOfDay = 7.5;
    this.playerVel.set(0, 0, 0);
    this.sound.playHeal();
    this.showToast('Good Morning!', '#39ff14', 'Fully rested — Health & Energy restored');
    this.saveNow(true);
    this.emitHud();
  }

  private enterCar(): void {
    this.releaseHeldItems();
    this.isDriving = true;
    this.hasDrivenCar = true;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.oggy.root.visible = false;
    this.world.carCollider.active = false;
    this.camYaw = this.carYaw + Math.PI;
    this.sound.playDoor(true);
    this.showToast('Driving Red Car', '#39ff14');
    this.checkMissionsAndUnlock();
    this.saveNow(true);
    this.emitHud();
  }

  private exitCar(silent: boolean): void {
    if (!this.isDriving) return;
    this.isDriving = false;
    this.carSpeed = 0;
    this.carSteer = 0;
    // Place character safely outside driver-side door (left of car facing direction)
    const sideX = Math.cos(this.carYaw) * 2.05;
    const sideZ = -Math.sin(this.carYaw) * 2.05;
    this.playerPos.set(this.carPos.x + sideX, this.sampleFloorY(this.carPos.x + sideX, 0.8, this.carPos.z + sideZ), this.carPos.z + sideZ);
    this.resolveHorizontalCollision(this.playerPos, 0.45, 1.65, undefined, this.playerPos.x, this.playerPos.z, 0);
    this.playerVel.set(0, 0, 0);
    this.oggy.root.visible = true;
    this.oggy.root.position.copy(this.playerPos);
    this.syncCarTransformAndCollider();
    this.world.carCollider.active = true;
    if (!silent) {
      this.sound.playDoor(false);
      this.saveNow(true);
      this.emitHud();
    }
  }

  private resetCarToGarage(): void {
    this.carPos.copy(this.carResetPos);
    this.carYaw = 0;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.syncCarTransformAndCollider();
    this.world.carCollider.active = true;
  }

  private syncCarTransformAndCollider(): void {
    this.world.carGroup.position.set(this.carPos.x, 0, this.carPos.z);
    this.world.carGroup.rotation.y = this.carYaw;
    this.world.carInteractable.position.set(this.carPos.x, 1.0, this.carPos.z);
    const cosA = Math.abs(Math.cos(this.carYaw));
    const sinA = Math.abs(Math.sin(this.carYaw));
    const halfX = 1.2 * cosA + 2.25 * sinA;
    const halfZ = 2.25 * cosA + 1.2 * sinA;
    const cc = this.world.carCollider;
    cc.minX = this.carPos.x - halfX;
    cc.maxX = this.carPos.x + halfX;
    cc.minY = 0.05;
    cc.maxY = 1.65;
    cc.minZ = this.carPos.z - halfZ;
    cc.maxZ = this.carPos.z + halfZ;
  }

  private throwHeldObject(): void {
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);
    this.attackAnimTimer = 0.24;
    this.attackState = 'throw';
    this.sound.playPunch(2);

    if (this.caughtRoach) {
      const r = this.caughtRoach;
      this.caughtRoach = null;
      r.pos.set(this.playerPos.x + fwdX * 1.1, this.playerPos.y + 1.2, this.playerPos.z + fwdZ * 1.1);
      r.vel.set(fwdX * 15, 7.5, fwdZ * 15);
      r.state = 'stunned';
      r.stunTimer = 3.2;
      this.score += 120;
      this.addPopup(r.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'YEET!!', '#39ff14');
      this.spawnBurst(r.pos, 0x39ff14, 10, 5);
      return;
    }

    if (this.heldProp) {
      const p = this.heldProp;
      this.heldProp = null;
      p.isHeld = false;
      p.pickedBy = null;
      p.position.set(this.playerPos.x + fwdX * 1.0, this.playerPos.y + 1.2, this.playerPos.z + fwdZ * 1.0);
      if (!p.velocity) p.velocity = new THREE.Vector3();
      p.velocity.set(fwdX * 14, 6.2, fwdZ * 14);
    }
  }

  private releaseHeldItems(): void {
    if (this.caughtRoach) {
      this.caughtRoach.state = 'escape';
      this.caughtRoach = null;
    }
    if (this.heldProp) {
      this.heldProp.isHeld = false;
      this.heldProp.pickedBy = null;
      this.heldProp = null;
    }
  }

  public teleportQuick(target: 'living' | 'pool' | 'infinite' | 'rooftop' | 'bunker' | 'park'): void {
    this.sound.unlock();
    const map: Record<typeof target, [number, number, number, string]> = {
      living: [0, 0.1, 2.5, 'Grand Living Room'],
      pool: [0, 0.1, -13.2, 'Garden & Swimming Pool'],
      infinite: [-20, 4.7, -4.5, 'Infinite Space Corridor'],
      rooftop: [0, 9.3, 4.0, 'Rooftop Terrace'],
      bunker: [7.5, -4.5, -4.5, 'Secret Underground Bunker'],
      park: [0, 0.1, -31.5, 'Town Park & Playground'],
    };
    const [x, y, z, label] = map[target];
    if (this.isDriving) this.exitCar(true);
    this.playerPos.set(x, y, z);
    this.playerVel.set(0, 0, 0);
    this.sound.playPortal();
    this.showToast(`Warped → ${label}`, '#39ff14');
    if (this.mode === 'paused') this.resumeGame();
  }

  // =========================================================================
  // MAIN SIMULATION LOOP (SOFTWARE-WEBGL SAFE PACING!)
  // =========================================================================
  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;

    if (!this.webglLost) {
      this.world.update(dt, this.elapsedTime);

      if (this.mode === 'menu') {
        this.updateMenuCamera(dt);
        this.weather.update(dt, this.playerPos, this.settings.timeMode, this.settings.weatherMode, false);
        this.oggy.update(dt, this.elapsedTime, 'idle', 'happy', 0, false);
        this.roaches.forEach((r) => r.rig.update(dt, this.elapsedTime, 0, 'idle'));
        updateNpcBots(this.npcBots, dt, this.elapsedTime, this.camera.position);
      } else if (this.mode === 'playing') {
        this.updatePlaying(dt);
      }

      this.updateParticlesAndPopups(dt);
      if (this.composer && this.bloomPass?.enabled) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08 && this.mode === 'playing') {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateMenuCamera(dt: number): void {
    this.menuOrbitAngle += dt * 0.14;
    const r = 27;
    this.camera.position.set(
      Math.sin(this.menuOrbitAngle) * r + 2,
      11.5 + Math.sin(this.menuOrbitAngle * 0.7) * 1.4,
      Math.cos(this.menuOrbitAngle) * r + 4
    );
    this.camera.lookAt(0, 4.2, 0);
  }

  private updatePlaying(dt: number): void {
    // Timers
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.bounceCooldown = Math.max(0, this.bounceCooldown - dt);
    this.regenDelay = Math.max(0, this.regenDelay - dt);
    this.sleepTimer = Math.max(0, this.sleepTimer - dt);

    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }

    // Gradual HP recovery out of danger
    if (this.regenDelay <= 0 && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + dt * 2.2);
    }

    // Input vector
    let ix = this.sleepTimer > 0 ? 0 : this.joyX;
    let iy = this.sleepTimer > 0 ? 0 : this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 1) {
      ix /= inputLen;
      iy /= inputLen;
    }

    const wantsRun = this.runHold || this.runToggle || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const isRunning = wantsRun && inputLen > 0.1 && this.energy > 4 && !this.isSwimming;

    if (isRunning) {
      this.energy = Math.max(0, this.energy - dt * 16);
    } else {
      this.energy = Math.min(this.maxEnergy, this.energy + dt * 14);
    }

    // Toggle car headlights smoothly at dusk/night, rain, or while driving
    const hNow = this.weather.timeOfDay;
    const lightsOn = this.isDriving || hNow < 6.6 || hNow > 18.2 || this.weather.isRaining;
    for (const beam of this.world.carHeadlights) {
      beam.intensity = lightsOn ? (hNow < 6.6 || hNow > 18.2 ? 22 : 6) : 0;
    }
    for (const m of this.world.carHeadlightMats) {
      m.emissiveIntensity = lightsOn ? 1.15 : 0;
    }
    for (const m of this.world.carTailLightMats) {
      m.emissiveIntensity = this.isDriving ? 0.95 : lightsOn ? 0.45 : 0;
    }

    // DRIVING MODE SIMULATION
    if (this.isDriving) {
      const throttle = -iy; // W / stick up = forward
      const steerInput = -ix; // A / stick left = turn left (+yaw)
      const maxSpeed = 16.5;
      if (Math.abs(throttle) > 0.08) {
        const accel = throttle > 0 ? 14 : 11;
        this.carSpeed = THREE.MathUtils.clamp(
          this.carSpeed + throttle * accel * dt,
          -7.5,
          maxSpeed
        );
      } else {
        this.carSpeed *= Math.pow(0.22, dt);
        if (Math.abs(this.carSpeed) < 0.08) this.carSpeed = 0;
      }

      this.carSteer = THREE.MathUtils.lerp(this.carSteer, steerInput * 0.48, Math.min(1, dt * 8));
      const speedFactor = THREE.MathUtils.clamp(Math.abs(this.carSpeed) / 5.5, 0, 1);
      const turnDir = this.carSpeed >= -0.05 ? 1 : -1;
      this.carYaw += this.carSteer * 2.55 * speedFactor * turnDir * dt;

      const nextCarX = this.carPos.x + Math.sin(this.carYaw) * this.carSpeed * dt;
      const nextCarZ = this.carPos.z + Math.cos(this.carYaw) * this.carSpeed * dt;
      const clampedX = THREE.MathUtils.clamp(nextCarX, -156, 156);
      const clampedZ = THREE.MathUtils.clamp(nextCarZ, -156, 156);

      // Check car collision against walls/houses/trees (radius ~1.45)
      let hitWall = false;
      for (const c of this.world.colliders) {
        if (!c.active || c.isFloor || c.id === 'col_car') continue;
        if (c.maxY < 0.3 || c.minY > 1.8) continue;
        if (
          clampedX + 1.38 > c.minX &&
          clampedX - 1.38 < c.maxX &&
          clampedZ + 1.38 > c.minZ &&
          clampedZ - 1.38 < c.maxZ
        ) {
          hitWall = true;
          break;
        }
      }

      if (!hitWall) {
        this.carPos.x = clampedX;
        this.carPos.z = clampedZ;
      } else {
        this.carSpeed *= -0.22;
        this.camShake = 0.09;
      }

      this.playerPos.set(this.carPos.x, 0.4, this.carPos.z);
      this.playerYaw = this.carYaw;
      this.syncCarTransformAndCollider();

      // Spin all 4 wheels & pivot front wheels
      const wheelSpin = (this.carSpeed * dt) / 0.42;
      for (const w of this.world.carWheelMeshes) {
        w.rotation.x += wheelSpin;
      }
      for (const pv of this.world.carFrontWheelPivots) {
        pv.rotation.y = this.carSteer;
      }

      // Gently pull chase camera behind car
      this.camYaw = lerpAngle(this.camYaw, this.carYaw + Math.PI, Math.min(1, dt * 3.8));
      updateNpcBots(this.npcBots, dt, this.elapsedTime, this.carPos);
      this.updateZoneDiscovery();
      const cp = this.playerPos;
      const inGarage = cp.x > 12 && cp.x < 20 && cp.z > -6 && cp.z < 6;
      this.weather.update(dt, cp, this.settings.timeMode, this.settings.weatherMode, false, inGarage);
      this.sound.setRain(this.weather.isRaining && !inGarage);
      this.updateDrivingCamera(dt);

      this.autosaveAccum += dt;
      if (this.autosaveAccum >= 18) {
        this.autosaveAccum = 0;
        this.saveNow(true);
      }
      return;
    }

    // Movement relative to camera yaw
    if (this.stunTimer <= 0 && this.dodgeTimer <= 0 && this.sleepTimer <= 0) {
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      _moveDir.set(ix * cosY + iy * sinY, 0, -ix * sinY + iy * cosY);
      const speed = this.isSwimming ? 5.0 : isRunning ? 10.6 : 6.4;

      const targetVx = _moveDir.x * speed;
      const targetVz = _moveDir.z * speed;
      const accel = this.onGround ? 14 : 6;
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, targetVx, Math.min(1, dt * accel));
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, targetVz, Math.min(1, dt * accel));

      if (inputLen > 0.12) {
        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        this.playerYaw = lerpAngle(this.playerYaw, targetYaw, Math.min(1, dt * 14));
      }
    } else {
      // friction during stun/dodge
      this.playerVel.x *= Math.pow(0.18, dt);
      this.playerVel.z *= Math.pow(0.18, dt);
    }

    // Swimming detection
    const pb = this.world.poolBounds;
    const inPoolXZ =
      this.playerPos.x > pb.minX &&
      this.playerPos.x < pb.maxX &&
      this.playerPos.z > pb.minZ &&
      this.playerPos.z < pb.maxZ;
    const wasSwim = this.isSwimming;
    this.isSwimming = inPoolXZ && this.playerPos.y < pb.surfaceY + 0.1 && this.playerPos.y > -2;
    if (this.isSwimming && !wasSwim) {
      this.sound.playSplash();
      this.spawnBurst(this.playerPos, 0x90e0ef, 10, 4.5);
    }

    // Gravity / buoyancy
    if (this.isSwimming) {
      this.playerVel.y += (pb.surfaceY - 0.55 - this.playerPos.y) * 9 * dt;
      this.playerVel.y *= 0.88;
    } else {
      this.playerVel.y -= 24 * dt;
    }

    // Move & resolve collisions (horizontal sliding + vertical floor/stairs)
    this.moveAndCollidePlayer(dt);

    // Check trampolines automatically on touch!
    if (this.bounceCooldown <= 0) {
      for (const it of this.world.interactables) {
        if (it.kind === 'trampoline' && this.playerPos.distanceTo(it.position) < it.radius) {
          this.playerVel.y = 17.5;
          this.onGround = false;
          this.bounceCooldown = 0.55;
          this.sound.playBounce();
          this.addPopup(this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'BOING!', '#39ff14');
        }
      }
    }

    // Auto-ride elevator smoothness if player stands on elevator platform
    const ec = this.world.elevatorCollider;
    if (
      this.playerPos.x > ec.minX &&
      this.playerPos.x < ec.maxX &&
      this.playerPos.z > ec.minZ &&
      this.playerPos.z < ec.maxZ &&
      Math.abs(this.playerPos.y - ec.maxY) < 0.5
    ) {
      this.playerPos.y = ec.maxY;
      this.onGround = true;
    }

    // World bounds keep Oggy on the huge 5x expanded city map
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -160, 160);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -160, 160);

    // Update Oggy rig & animation state
    this.oggy.root.position.copy(this.playerPos);
    this.oggy.root.rotation.y = this.playerYaw;
    const flatSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);

    let anim: OggyAnimState = 'idle';
    let expr: OggyExpression = 'happy';
    if (this.hurtTimer > 0) {
      anim = 'hurt';
      expr = 'hurt';
    } else if (this.dodgeTimer > 0) {
      anim = 'dodge';
      expr = 'angry';
    } else if (this.attackAnimTimer > 0) {
      anim = this.attackState;
      expr = 'angry';
    } else if (this.isSwimming) {
      anim = 'swim';
      expr = 'happy';
    } else if (!this.onGround) {
      anim = this.playerVel.y > 0 ? 'jump' : 'fall';
      expr = 'surprised';
    } else if (flatSpeed > 7.2) {
      anim = 'run';
      expr = 'angry';
    } else if (flatSpeed > 0.6) {
      anim = 'walk';
    }

    this.oggy.update(dt, this.elapsedTime, anim, expr, Math.min(1, flatSpeed / 8), this.stunTimer > 0);
    this.updateContactShadow(this.oggy.shadow, this.playerPos, 0.56);

    // Footsteps audio
    if (this.onGround && !this.isSwimming && flatSpeed > 1.2) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = isRunning ? 0.25 : 0.42;
        const outside = Math.abs(this.playerPos.x) > 12 || Math.abs(this.playerPos.z) > 10;
        this.sound.playFootstep(outside, isRunning);
      }
    }

    // Sync held object / caught cockroach in front of Oggy
    if (this.caughtRoach) {
      this.oggy.carryAnchor.getWorldPosition(this.caughtRoach.pos);
      this.caughtRoach.rig.root.position.copy(this.caughtRoach.pos);
    }
    if (this.heldProp && this.heldProp.mesh) {
      this.oggy.carryAnchor.getWorldPosition(this.heldProp.position);
      this.heldProp.mesh.position.copy(this.heldProp.position);
    }

    // Simulate thrown props
    this.updatePropsPhysics(dt);

    // Update intelligent cockroach AI + living city NPC bots (Bob, Olivia, Police, Citizens)
    updateNpcBots(this.npcBots, dt, this.elapsedTime, this.playerPos);
    updateRoachAI(
      this.roaches,
      dt,
      this.elapsedTime,
      this.playerPos,
      this.world.patrolPoints,
      this.world.hideSpots,
      this.world.interactables,
      this.activeTraps,
      {
        onRoachAttackOggy: (agent) => this.damageOggy(9, agent.pos, `${agent.rig.name} SLAP!`),
        onSpawnTrap: (pos, kind, owner) => this.spawnTrap(pos, kind, owner),
        onPopup: (pos, text, color) => this.addPopup(pos.clone().add(new THREE.Vector3(0, 1.1, 0)), text, color),
        onGiggle: () => this.sound.playRoachGiggle(),
        onOpenDoorIfClosed: (pos) => this.tryRoachOpenDoor(pos),
        sampleFloorY: (x, y, z) => this.sampleFloorY(x, y, z),
        resolveHorizontalCollision: (pos, radius, height, vel) =>
          this.resolveHorizontalCollision(pos, radius, height, vel),
        onRoachRespawn: (agent) => {
          this.spawnBurst(agent.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0x39ff14, 10, 4.5);
          this.showToast(`${agent.rig.name} is back!`, '#39ff14', 'Watch out for fresh pranks!');
        },
      }
    );

    // Ground contact shadows under each cockroach (hidden when held)
    for (const r of this.roaches) {
      if (r.state === 'caught') {
        r.rig.shadow.visible = false;
      } else {
        r.rig.shadow.visible = true;
        this.updateContactShadow(r.rig.shadow, r.pos, 0.5);
      }
    }

    // Update active prank traps
    this.updateTraps(dt);

    // Check zone discoveries
    this.updateZoneDiscovery();

    // Update weather & day/night cycle (recognize all houses & stores for indoor shelter)
    const p = this.playerPos;
    const inCosmicOrUnder = p.x < -12 && p.y > 3.5 || p.y < -2.2;
    const inAnyBuilding =
      inCosmicOrUnder ||
      (p.x > -12 && p.x < 20 && p.z > -10 && p.z < 10 && p.y < 9.0) ||
      (p.x > 42 && p.x < 54 && p.z > -5.5 && p.z < 5.5 && p.y < 5.2) ||
      (p.x > -8.5 && p.x < 4.5 && p.z > 36 && p.z < 46 && p.y < 5.0) ||
      (p.x > 15.5 && p.x < 26.5 && p.z > 36 && p.z < 46 && p.y < 5.8) ||
      (p.x > -52.5 && p.x < -41.5 && p.z > -2 && p.z < 10 && p.y < 5.4) ||
      (p.x > -26.5 && p.x < -15.5 && p.z > 35 && p.z < 45 && p.y < 5.2) ||
      (p.x > 16.5 && p.x < 27.5 && p.z > -60.5 && p.z < -51.5 && p.y < 5.0);
    this.weather.update(dt, this.playerPos, this.settings.timeMode, this.settings.weatherMode, inCosmicOrUnder, inAnyBuilding);
    this.sound.setRain(this.weather.isRaining && !inAnyBuilding);

    // Collision-aware smooth third-person camera
    this.updateThirdPersonCamera(dt);

    // Autosave every 18s
    this.autosaveAccum += dt;
    if (this.autosaveAccum >= 18) {
      this.autosaveAccum = 0;
      this.saveNow(true);
    }
  }

  private updateContactShadow(shadow: THREE.Mesh, pos: THREE.Vector3, baseOpacity: number): void {
    const fY = this.sampleFloorY(pos.x, pos.y + 0.5, pos.z);
    const height = Math.max(0, pos.y - fY);
    shadow.position.y = Math.max(-2, fY - pos.y + 0.018);
    const fade = THREE.MathUtils.clamp(1 - height * 0.24, 0.12, 1);
    const scale = 1 + Math.min(height * 0.12, 0.55);
    shadow.scale.setScalar(scale);
    (shadow.material as THREE.MeshBasicMaterial).opacity = baseOpacity * fade;
  }

  private resolveHorizontalCollision(
    pos: THREE.Vector3,
    r: number,
    h: number,
    vel?: THREE.Vector3,
    prevX = pos.x,
    prevZ = pos.z,
    restitution = 0
  ): void {
    for (const c of this.world.colliders) {
      if (!c.active || c.isFloor) continue;
      if (pos.y + h <= c.minY + 0.15 || pos.y >= c.maxY - 0.18) continue;
      if (pos.x + r > c.minX && pos.x - r < c.maxX && pos.z + r > c.minZ && pos.z - r < c.maxZ) {
        const penLeft = pos.x + r - c.minX;
        const penRight = c.maxX - (pos.x - r);
        const penBack = pos.z + r - c.minZ;
        const penFront = c.maxZ - (pos.z - r);

        const minPenX = Math.min(penLeft, penRight);
        const minPenZ = Math.min(penBack, penFront);

        if (minPenX < minPenZ) {
          const pushLeft = prevX <= (c.minX + c.maxX) * 0.5 ? true : prevX === pos.x && penLeft < penRight;
          if (pushLeft) {
            pos.x = c.minX - r;
            if (vel && vel.x > 0) vel.x = -vel.x * restitution;
          } else {
            pos.x = c.maxX + r;
            if (vel && vel.x < 0) vel.x = -vel.x * restitution;
          }
        } else {
          const pushBack = prevZ <= (c.minZ + c.maxZ) * 0.5 ? true : prevZ === pos.z && penBack < penFront;
          if (pushBack) {
            pos.z = c.minZ - r;
            if (vel && vel.z > 0) vel.z = -vel.z * restitution;
          } else {
            pos.z = c.maxZ + r;
            if (vel && vel.z < 0) vel.z = -vel.z * restitution;
          }
        }
      }
    }
  }

  private moveAndCollidePlayer(dt: number): void {
    const r = 0.45;
    const h = 1.65;

    // 2-substep horizontal resolution prevents tunneling during sprint/dodge
    const horizMove = Math.hypot(this.playerVel.x * dt, this.playerVel.z * dt);
    const substeps = horizMove > 0.18 ? 2 : 1;
    const subDt = dt / substeps;

    for (let s = 0; s < substeps; s++) {
      const prevX = this.playerPos.x;
      this.playerPos.x += this.playerVel.x * subDt;
      this.resolveHorizontalCollision(this.playerPos, r, h, this.playerVel, prevX, this.playerPos.z, 0);

      const prevZ = this.playerPos.z;
      this.playerPos.z += this.playerVel.z * subDt;
      this.resolveHorizontalCollision(this.playerPos, r, h, this.playerVel, this.playerPos.x, prevZ, 0);
    }

    // Vertical Y & overhead ceiling + floor/stair grounding
    let nextY = this.playerPos.y + this.playerVel.y * dt;

    if (this.playerVel.y > 0) {
      const headNow = this.playerPos.y + h;
      const headNext = nextY + h;
      for (const c of this.world.colliders) {
        if (!c.active || !c.isFloor) continue;
        if (
          this.playerPos.x + r * 0.7 > c.minX &&
          this.playerPos.x - r * 0.7 < c.maxX &&
          this.playerPos.z + r * 0.7 > c.minZ &&
          this.playerPos.z - r * 0.7 < c.maxZ
        ) {
          if (headNow <= c.minY + 0.12 && headNext >= c.minY) {
            nextY = c.minY - h - 0.01;
            this.playerVel.y = 0;
            break;
          }
        }
      }
    }

    const floorY = this.sampleFloorY(this.playerPos.x, this.playerPos.y + 0.65, this.playerPos.z);

    if (nextY <= floorY) {
      this.playerPos.y = floorY;
      this.playerVel.y = 0;
      this.onGround = true;
      this.coyoteTimer = 0.14;
    } else {
      // Smoothly stick when walking down stairs
      if (this.onGround && nextY - floorY < 0.45 && this.playerVel.y <= 0.1) {
        this.playerPos.y = floorY;
        this.playerVel.y = 0;
      } else {
        this.playerPos.y = nextY;
        this.onGround = false;
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
    }

    // Rescue safety net if somehow fallen far underground
    if (this.playerPos.y < -10) {
      this.playerPos.set(0, 0.2, 2.2);
      this.playerVel.set(0, 0, 0);
    }
  }

  private sampleFloorY(x: number, refY: number, z: number): number {
    const pb = this.world.poolBounds;
    const inPool =
      x > pb.minX + 0.15 && x < pb.maxX - 0.15 && z > pb.minZ + 0.15 && z < pb.maxZ - 0.15;
    let bestY = inPool ? -0.98 : -0.04;

    // Underground bunker / tunnel floor support override
    if (refY < -1.5) bestY = -4.6;

    // Stair ramps (smooth elevation!)
    for (const s of this.world.stairs) {
      if (x >= s.minX - 0.15 && x <= s.maxX + 0.15 && z >= s.minZ - 0.2 && z <= s.maxZ + 0.2) {
        let t = (z - s.minZ) / Math.max(0.001, s.maxZ - s.minZ);
        if (s.dir === -1) t = 1 - t;
        t = THREE.MathUtils.clamp(t, 0, 1);
        const stairY = THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
        if (stairY <= refY + 0.85 && stairY > bestY) {
          bestY = stairY;
        }
      }
    }

    // Solid floor boxes, pool basin, elevator, furniture tops
    for (const c of this.world.colliders) {
      if (!c.active) continue;
      if (x + 0.25 > c.minX && x - 0.25 < c.maxX && z + 0.25 > c.minZ && z - 0.25 < c.maxZ) {
        if (c.maxY <= refY + 0.65 && c.maxY > bestY) {
          // Allow stepping onto pool basin when inside pool
          bestY = c.maxY;
        }
      }
    }
    return bestY;
  }

  private updateDrivingCamera(dt: number): void {
    const targetY = 1.65;
    _camTarget.set(this.carPos.x, targetY, this.carPos.z);
    const backX = -Math.sin(this.carYaw);
    const backZ = -Math.cos(this.carYaw);
    const dist = 7.4;
    const height = 3.2;
    _desiredCamPos.set(
      this.carPos.x + backX * dist,
      height,
      this.carPos.z + backZ * dist
    );
    this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _desiredCamPos.x, 8, dt);
    this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _desiredCamPos.y, 8, dt);
    this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _desiredCamPos.z, 8, dt);
    this.camera.position.copy(this.currentCamPos);
    const fovTarget = this.settings.fov + Math.min(8, Math.abs(this.carSpeed) * 0.45);
    if (Math.abs(this.camera.fov - fovTarget) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, fovTarget, 6, dt);
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(
      this.carPos.x + Math.sin(this.carYaw) * 2.2,
      1.15,
      this.carPos.z + Math.cos(this.carYaw) * 2.2
    );
  }

  private updateThirdPersonCamera(dt: number): void {
    // Critically smooth vertical follow so jumps & stairs feel rock-stable
    const desiredTargetY = this.playerPos.y + 1.48;
    const yDamp = this.onGround ? 12 : 5.5;
    this.camTargetY = THREE.MathUtils.damp(this.camTargetY, desiredTargetY, yDamp, dt);

    // Raycast right shoulder offset first so close walls never push the pivot outside geometry
    const maxShoulder = this.settings.shoulderOffset ? 0.52 : 0;
    const dirRX = Math.cos(this.camYaw);
    const dirRZ = -Math.sin(this.camYaw);
    let safeShoulder = maxShoulder;
    if (maxShoulder > 0.01) {
      for (let i = 1; i <= 6; i++) {
        const s = (i / 6) * maxShoulder;
        const sx = this.playerPos.x + dirRX * s;
        const sy = this.camTargetY;
        const sz = this.playerPos.z + dirRZ * s;
        let hit = false;
        for (const c of this.world.colliders) {
          if (!c.active || c.isFloor) continue;
          if (
            sx > c.minX - 0.24 &&
            sx < c.maxX + 0.24 &&
            sy > c.minY - 0.14 &&
            sy < c.maxY + 0.14 &&
            sz > c.minZ - 0.24 &&
            sz < c.maxZ + 0.24
          ) {
            safeShoulder = Math.max(0, s - 0.18);
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    }
    const shLambda = safeShoulder < this.smoothShoulder ? 28 : 8;
    this.smoothShoulder = THREE.MathUtils.damp(this.smoothShoulder, safeShoulder, shLambda, dt);

    const rightX = dirRX * this.smoothShoulder;
    const rightZ = dirRZ * this.smoothShoulder;

    _camTarget.set(this.playerPos.x + rightX * 0.65, this.camTargetY, this.playerPos.z + rightZ * 0.65);

    const cosP = Math.cos(this.camPitch);
    const sinP = Math.sin(this.camPitch);
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);

    _rayDir.set(sinY * cosP, sinP, cosY * cosP).normalize();

    const targetDist = THREE.MathUtils.clamp(this.settings.cameraDistance ?? 3.6, 2.2, 7.5);
    this.camDist = THREE.MathUtils.damp(this.camDist, targetDist, 9, dt);

    // Collision-aware 24-step ray cast checking BOTH walls and overhead ceilings
    let safeDist = this.camDist;
    const steps = 24;
    for (let i = 1; i <= steps; i++) {
      const dist = (i / steps) * this.camDist;
      const sx = _camTarget.x + _rayDir.x * dist + rightX * 0.35;
      const sy = _camTarget.y + _rayDir.y * dist;
      const sz = _camTarget.z + _rayDir.z * dist + rightZ * 0.35;
      let blocked = false;
      for (const c of this.world.colliders) {
        if (!c.active) continue;
        const padY = c.isFloor ? 0.22 : 0.14;
        const padXZ = c.isFloor ? 0.08 : 0.24;
        if (
          sx > c.minX - padXZ &&
          sx < c.maxX + padXZ &&
          sy > c.minY - padY &&
          sy < c.maxY + padY &&
          sz > c.minZ - padXZ &&
          sz < c.maxZ + padXZ
        ) {
          safeDist = Math.max(1.15, dist - 0.34);
          blocked = true;
          break;
        }
      }
      if (blocked) break;
    }

    // Asymmetric damping: snap IN fast when obstructed, glide OUT smoothly (no pumping/shake)
    const distLambda = safeDist < this.smoothCamDist ? 28 : 6;
    this.smoothCamDist = THREE.MathUtils.damp(this.smoothCamDist, safeDist, distLambda, dt);

    _desiredCamPos
      .copy(_camTarget)
      .addScaledVector(_rayDir, this.smoothCamDist);
    _desiredCamPos.x += rightX * 0.35;
    _desiredCamPos.z += rightZ * 0.35;

    if (this.playerPos.y > -1.5 && _desiredCamPos.y < 0.42) {
      _desiredCamPos.y = 0.42;
    }

    // Rock-steady silky exponential follow
    const followLambda = 15;
    this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _desiredCamPos.x, followLambda, dt);
    this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _desiredCamPos.y, followLambda, dt);
    this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _desiredCamPos.z, followLambda, dt);
    this.camera.position.copy(this.currentCamPos);

    // Subtle dynamic FOV boost when sprinting or dodging
    const flatSpd = Math.hypot(this.playerVel.x, this.playerVel.z);
    const fovTarget = this.settings.fov + (this.dodgeTimer > 0 ? 5.5 : flatSpd > 7.5 ? 3.2 : 0);
    if (Math.abs(this.camera.fov - fovTarget) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, fovTarget, 8, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camShake = Math.min(0.18, this.camShake);
    if (this.camShake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
      this.camShake *= Math.pow(0.015, dt);
    }

    this.camera.lookAt(_camTarget);
  }

  private updatePropsPhysics(dt: number): void {
    for (const p of this.world.interactables) {
      if ((p.kind !== 'prop' && p.kind !== 'food') || p.isHeld || !p.velocity || !p.mesh) continue;
      if (p.velocity.lengthSq() > 0.05) {
        const prevX = p.position.x;
        const prevZ = p.position.z;
        p.position.addScaledVector(p.velocity, dt);
        this.resolveHorizontalCollision(p.position, 0.28, 0.42, p.velocity, prevX, prevZ, 0.42);
        p.position.x = THREE.MathUtils.clamp(p.position.x, -158, 158);
        p.position.z = THREE.MathUtils.clamp(p.position.z, -158, 158);

        p.velocity.y -= 18 * dt;
        const fY = this.sampleFloorY(p.position.x, p.position.y + 0.3, p.position.z);
        if (p.position.y < fY + 0.02) {
          p.position.y = fY + 0.02;
          p.velocity.y = Math.abs(p.velocity.y) > 2 ? -p.velocity.y * 0.4 : 0;
          p.velocity.x *= 0.72;
          p.velocity.z *= 0.72;
        }
        p.mesh.position.copy(p.position);

        // Thrown prop hits cockroaches!
        for (const r of this.roaches) {
          if (r.state === 'caught' || r.invulnTimer > 0) continue;
          if (r.pos.distanceTo(p.position) < 1.25 && p.velocity.length() > 3.5) {
            r.state = 'stunned';
            r.stunTimer = 2.6;
            r.hp -= 35;
            r.invulnTimer = 0.5;
            p.velocity.multiplyScalar(-0.3);
            this.sound.playBonk();
            this.score += 80;
            this.addPopup(r.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 'SPLASH!', '#ffe600');
            this.spawnBurst(r.pos, 0xffe600, 9, 5);
          }
        }
      }
    }
  }

  private spawnTrap(pos: THREE.Vector3, kind: 'banana' | 'pie' | 'spring', owner: RoachAgent['id']): void {
    const mesh = createTrapMesh(kind);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.activeTraps.push({
      id: this.trapIdCounter++,
      mesh,
      kind,
      pos: pos.clone(),
      life: 26,
      owner,
    });
  }

  private updateTraps(dt: number): void {
    for (let i = this.activeTraps.length - 1; i >= 0; i--) {
      const t = this.activeTraps[i];
      t.life -= dt;
      t.mesh.rotation.y += dt * (t.kind === 'spring' ? 1.8 : 0.4);
      if (this.playerPos.distanceTo(t.pos) < 1.15 && this.invulnTimer <= 0) {
        this.sound.playTrapSpring();
        this.pranksSurvived++;
        this.playerVel.y = t.kind === 'spring' ? 12.5 : 5.5;
        this.onGround = false;
        this.stunTimer = 0.9;
        this.damageOggy(t.kind === 'pie' ? 6 : 8, t.pos, t.kind === 'banana' ? 'WHOA! SLIP!' : t.kind === 'pie' ? 'SPLAT!' : 'BOING TRAP!');
        this.scene.remove(t.mesh);
        this.activeTraps.splice(i, 1);
        continue;
      }
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        this.activeTraps.splice(i, 1);
      }
    }
  }

  private clearTraps(): void {
    this.activeTraps.forEach((t) => this.scene.remove(t.mesh));
    this.activeTraps = [];
  }

  private damageOggy(amount: number, sourcePos: THREE.Vector3, popupText: string): void {
    if (this.invulnTimer > 0) return;
    this.health = Math.max(10, this.health - amount); // Keep fun & non-punishing open-world roam
    this.hurtTimer = 0.45;
    this.invulnTimer = 0.95;
    this.regenDelay = 4.5;
    this.camShake = 0.18;
    const kb = new THREE.Vector3().subVectors(this.playerPos, sourcePos);
    kb.y = 0;
    if (kb.lengthSq() > 0.01) kb.normalize();
    this.playerVel.x = kb.x * 7.5;
    this.playerVel.z = kb.z * 7.5;
    this.sound.playHurt();
    this.addPopup(this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)), popupText, '#ff595e');
  }

  private tryRoachOpenDoor(pos: THREE.Vector3): void {
    for (const it of this.world.interactables) {
      if (it.kind === 'door' && !it.state && it.position.distanceTo(pos) < 2.2) {
        this.world.setDoorState(it.id, true);
        this.openDoors.add(it.id);
      }
    }
  }

  private updateZoneDiscovery(): void {
    for (const z of this.world.zones) {
      if (
        this.playerPos.x >= z.minX &&
        this.playerPos.x <= z.maxX &&
        this.playerPos.y >= z.minY &&
        this.playerPos.y <= z.maxY &&
        this.playerPos.z >= z.minZ &&
        this.playerPos.z <= z.maxZ
      ) {
        this.currentArea = z.name;
        this.currentFloor = z.floorLabel;
        if (!this.discoveredAreas.has(z.id)) {
          this.discoveredAreas.add(z.id);
          this.score += z.secret ? 250 : 75;
          this.sound.playDiscovery();
          this.showToast(
            z.secret ? `Secret Found: ${z.name}` : `Discovered: ${z.name}`,
            z.secret ? '#00f5d4' : '#39ff14',
            `${this.discoveredAreas.size}/${TOTAL_DISCOVERABLE_AREAS} areas unlocked`
          );
          this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x39ff14, 12, 5.5);
          this.checkMissionsAndUnlock();
        }
        return;
      }
    }
  }

  private findNearestInteractable(): Interactable | null {
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of this.world.interactables) {
      if (it.isHeld || it.pickedBy) continue;
      if (it.kind === 'trampoline') continue;
      const d = it.position.distanceTo(this.playerPos);
      if (d <= it.radius && d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: number, count: number, speed: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.life = 0.48 + Math.random() * 0.25;
      p.maxLife = p.life;
      p.mesh.position.copy(origin);
      p.mesh.visible = true;
      p.mesh.scale.setScalar(1);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      p.vel.set(
        (Math.random() - 0.5) * speed * 2,
        Math.random() * speed * 1.15 + 1.5,
        (Math.random() - 0.5) * speed * 2
      );
      spawned++;
      if (spawned >= count) break;
    }
  }

  private addPopup(pos: THREE.Vector3, text: string, color: string): void {
    this.popups.push({
      id: this.popupIdCounter++,
      pos: pos.clone(),
      text,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
    if (this.popups.length > 8) this.popups.shift();
  }

  private updateParticlesAndPopups(dt: number): void {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 12 * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.pos.y += dt * 1.45;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  private showToast(text: string, accent: string, sub?: string): void {
    this.toast = { text, accent, sub, timer: 3.1 };
  }

  private emitHud(): void {
    let prompt: string | null = null;
    if (this.isDriving) {
      prompt = 'Exit Red Car';
    } else if (this.caughtRoach) {
      prompt = `Throw ${this.caughtRoach.rig.name}`;
    } else if (this.heldProp) {
      prompt = this.heldProp.kind === 'food' ? `Eat ${this.heldProp.label} / Throw` : `Throw ${this.heldProp.label}`;
    } else {
      const stunnedNear = this.roaches.find((r) => r.state === 'stunned' && r.pos.distanceTo(this.playerPos) < 2.6);
      if (stunnedNear) {
        prompt = `Catch ${stunnedNear.rig.name}`;
      } else {
        const near = this.findNearestInteractable();
        if (near) {
          if (near.kind === 'door' || near.kind === 'secret_door') prompt = `${near.state ? 'Close' : 'Open'} ${near.label}`;
          else if (near.kind === 'cupboard') prompt = `${near.state ? 'Close' : 'Open'} ${near.label}`;
          else if (near.kind === 'light') prompt = `${near.state ? 'Turn Off' : 'Turn On'} ${near.label}`;
          else if (near.kind === 'prop' || near.kind === 'food') prompt = `Pick Up ${near.label}`;
          else prompt = near.label;
        }
      }
    }

    // Project 3D popups into screen space %
    const projectedPopups: ScreenPopup[] = [];
    for (const pop of this.popups) {
      _projVec.copy(pop.pos).project(this.camera);
      if (_projVec.z < 1) {
        projectedPopups.push({
          id: pop.id,
          text: pop.text,
          color: pop.color,
          screenX: ((_projVec.x + 1) / 2) * 100,
          screenY: (-(_projVec.y - 1) / 2) * 100,
          scale: 0.9 + Math.sin((1 - pop.life / pop.maxLife) * Math.PI) * 0.3,
          opacity: Math.min(1, (pop.life / pop.maxLife) * 2),
        });
      }
    }

    this.onHudUpdate({
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      score: this.score,
      knockouts: this.knockouts,
      comboCount: this.comboCount,
      currentArea: this.currentArea,
      currentFloor: this.currentFloor,
      discoveredCount: this.discoveredAreas.size,
      totalAreas: TOTAL_DISCOVERABLE_AREAS,
      timeOfDay: this.weather.timeOfDay,
      isRaining: this.weather.isRaining,
      attackCooldown: Math.min(1, this.attackCooldown / 0.28),
      dodgeCooldown: Math.min(1, this.dodgeCooldown / 0.9),
      interactPrompt: prompt,
      carryingLabel: this.caughtRoach ? this.caughtRoach.rig.name : this.heldProp ? this.heldProp.label : null,
      isSwimming: this.isSwimming,
      isRunning: this.runHold || this.runToggle,
      isStunned: this.stunTimer > 0,
      toast: this.toast ? { text: this.toast.text, accent: this.toast.accent, sub: this.toast.sub } : null,
      roaches: this.roaches.map((r) => ({
        id: r.id,
        name: r.rig.name,
        color: r.rig.colorHex,
        state: r.state,
        hp: Math.max(0, Math.round(r.hp)),
        maxHp: r.maxHp,
        x: r.pos.x,
        y: r.pos.y,
        z: r.pos.z,
        distance: Math.round(r.pos.distanceTo(this.playerPos)),
        carryingItem: r.carryingProp?.label,
      })),
      minimap: {
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerY: this.playerPos.y,
        playerYaw: this.playerYaw,
        camYaw: this.camYaw,
        roaches: this.roaches.map((r) => ({
          id: r.id,
          x: r.pos.x,
          z: r.pos.z,
          y: r.pos.y,
          color: r.rig.colorHex,
          stunned: r.state === 'stunned',
        })),
        traps: this.activeTraps.map((t) => ({ x: t.pos.x, z: t.pos.z })),
      },
      popups: projectedPopups,
      elevatorLevel: this.world.targetElevatorFloor,
      webglLost: this.webglLost,
      activeCharacter: this.activeCharacter,
      jackUnlocked: this.jackUnlocked,
      isDriving: this.isDriving,
      isSleeping: this.sleepTimer > 0,
      carSpeed: Math.round(Math.abs(this.carSpeed) * 3.6),
      missions: this.getMissionsList(),
    });
  }

  // =========================================================================
  // EVENT LISTENERS (KEYBOARD, MOUSE DRAG, RESIZE, CONTEXT LOSS)
  // =========================================================================
  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.lastRenderW = w;
    this.lastRenderH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden) {
      this.lastTime = performance.now();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (this.mode !== 'playing') return;
    if (e.code === 'Space') this.triggerJump();
    if (e.code === 'KeyF' || e.code === 'KeyJ') this.triggerAttack();
    if (e.code === 'KeyE') this.triggerInteract();
    if (e.code === 'KeyQ' || e.code === 'ControlLeft') this.triggerDodge();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    // Allow dragging anywhere on the canvas to rotate camera smoothly
    if (e.target === this.renderer.domElement && this.activePointerId === null) {
      this.mouseLookActive = true;
      this.activePointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.mouseLookActive || e.pointerId !== this.activePointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.rotateCamera(dx, dy);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.activePointerId) {
      this.mouseLookActive = false;
      this.activePointerId = null;
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.webglLost = true;
    this.emitHud();
  };

  private onContextRestored = (): void => {
    this.webglLost = false;
    this.emitHud();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.weather.dispose();
    this.textures.dispose();
    this.sound.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
