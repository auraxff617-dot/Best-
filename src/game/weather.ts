import * as THREE from 'three';
import { TimeMode, WeatherMode } from './types';

export class WeatherSystem {
  public timeOfDay = 10.5; // 0..24 hours (start in vibrant morning light)
  public isRaining = false;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private scene: THREE.Scene;
  private nightLights: THREE.PointLight[] = [];
  private nightEmissives: THREE.MeshStandardMaterial[] = [];

  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private rainCount: number;
  private stars: THREE.Points;
  private weatherTimer = 280;

  private skyMorning = new THREE.Color(0x8ec3ec);
  private skyNoon = new THREE.Color(0x63a9e0);
  private skySunset = new THREE.Color(0xdc8856);
  private skyNight = new THREE.Color(0x0c1424);
  private skyRain = new THREE.Color(0x52616e);
  private tmpColor = new THREE.Color();

  constructor(
    scene: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    rimLight: THREE.DirectionalLight,
    rainCount = 650
  ) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.rimLight = rimLight;
    this.rainCount = rainCount;

    // Falling rain streaks using lightweight Points
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.rainPositions[i * 3 + 1] = Math.random() * 24;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbdd6e8,
      size: 0.14,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.rainPoints.frustumCulled = false;
    scene.add(this.rainPoints);

    // Night starfield dome
    const starCount = 360;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.46;
      const r = 135;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 8;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.9,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, starMat);
    scene.add(this.stars);
  }

  public registerNightLight(light: THREE.PointLight): void {
    this.nightLights.push(light);
  }

  public registerNightEmissive(mat: THREE.MeshStandardMaterial): void {
    this.nightEmissives.push(mat);
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    timeMode: TimeMode,
    weatherMode: WeatherMode,
    insideCosmicOrUnderground: boolean,
    isIndoors = false
  ): void {
    if (timeMode === 'cycle') {
      this.timeOfDay = (this.timeOfDay + dt * 0.035) % 24;
    } else if (timeMode === 'morning') {
      this.timeOfDay = 8.5;
    } else if (timeMode === 'noon') {
      this.timeOfDay = 13.0;
    } else if (timeMode === 'sunset') {
      this.timeOfDay = 18.4;
    } else {
      this.timeOfDay = 23.0;
    }

    if (weatherMode === 'clear') {
      this.isRaining = false;
    } else if (weatherMode === 'rain') {
      this.isRaining = true;
    } else {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.isRaining = !this.isRaining;
        this.weatherTimer = this.isRaining
          ? 45 + Math.random() * 25
          : 260 + Math.random() * 120;
      }
    }

    const h = this.timeOfDay;
    let daylight = 0;
    if (h >= 6 && h < 10) {
      daylight = (h - 6) / 4;
      this.tmpColor.copy(this.skyNight).lerp(this.skyMorning, daylight);
    } else if (h >= 10 && h < 16) {
      daylight = 1;
      this.tmpColor.copy(this.skyMorning).lerp(this.skyNoon, (h - 10) / 6);
    } else if (h >= 16 && h < 19.5) {
      const t = (h - 16) / 3.5;
      daylight = 1 - t * 0.65;
      this.tmpColor.copy(this.skyNoon).lerp(this.skySunset, t);
    } else if (h >= 19.5 && h < 21.5) {
      const t = (h - 19.5) / 2;
      daylight = 0.35 * (1 - t);
      this.tmpColor.copy(this.skySunset).lerp(this.skyNight, t);
    } else {
      daylight = 0.04;
      this.tmpColor.copy(this.skyNight);
    }

    if (this.isRaining && !insideCosmicOrUnderground) {
      this.tmpColor.lerp(this.skyRain, 0.58);
      daylight *= 0.66;
    }

    // Underground & Infinite Space atmosphere override (moody & natural, never washed out)
    if (insideCosmicOrUnderground) {
      if (playerPos.y < -2.2) {
        // Underground brick tunnel
        this.tmpColor.setHex(0x0d1012);
        this.hemiLight.intensity = 0.24;
        this.sunLight.intensity = 0.04;
        this.rimLight.intensity = 0.08;
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.setHex(0x0d1012);
          this.scene.fog.density = 0.026;
        }
      } else {
        // Infinite Space House wing
        this.tmpColor.setHex(0x080e0c);
        this.hemiLight.intensity = 0.36;
        this.sunLight.intensity = 0.12;
        this.rimLight.intensity = 0.18;
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.setHex(0x080e0c);
          this.scene.fog.density = 0.022;
        }
      }
    } else {
      // Sun arc positioning around player so shadows stay crisp & realistic nearby
      const sunAngle = ((h - 6) / 12) * Math.PI;
      const sx = Math.cos(sunAngle) * 28;
      const sy = Math.max(9, Math.sin(sunAngle) * 34);
      const sz = 18;
      this.sunLight.position.set(playerPos.x + sx, sy, playerPos.z + sz);
      this.sunLight.target.position.set(playerPos.x, 0, playerPos.z);
      this.sunLight.target.updateMatrixWorld();

      // Natural physically balanced sunlight + cool sky fill + subtle bounce rim
      this.sunLight.intensity = 0.18 + daylight * 1.42;
      this.sunLight.color.setHex(
        h > 16.5 && h < 20.5 ? 0xf7b97c : daylight > 0.35 ? 0xfff0d6 : 0x7698db
      );
      this.hemiLight.intensity = 0.18 + daylight * 0.34;
      this.hemiLight.color.setHex(daylight > 0.35 ? 0x9ec5e8 : 0x2f3e63);
      this.hemiLight.groundColor.setHex(daylight > 0.35 ? 0x4d5440 : 0x161b20);
      this.rimLight.intensity = 0.12 + (1 - daylight) * 0.1;
      this.rimLight.color.setHex(0xd4e4f7);

      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.copy(this.tmpColor);
        this.scene.fog.density = this.isRaining ? 0.0105 : 0.0046;
      }
    }

    this.scene.background = this.tmpColor;

    // Stars opacity
    const starMat = this.stars.material as THREE.PointsMaterial;
    starMat.opacity = insideCosmicOrUnderground ? 0.12 : Math.max(0, 1 - daylight * 2.2);

    // Street lamps & house windows automatically light up at dusk/night or in rain (no daytime glow)
    const lampsOn = h < 6.4 || h > 18.2 || this.isRaining;
    for (const l of this.nightLights) {
      l.intensity = lampsOn ? 11 : 0;
    }
    for (const m of this.nightEmissives) {
      m.emissiveIntensity = lampsOn ? 0.85 : 0.0;
    }

    // Update rain particles around player (only visible outside)
    const showRain = this.isRaining && !insideCosmicOrUnderground && !isIndoors && playerPos.y > -2;
    this.rainPoints.visible = showRain;
    if (showRain) {
      const posArr = this.rainPositions;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 3;
        posArr[idx + 1] -= dt * 24;
        posArr[idx] -= dt * 1.4;
        if (posArr[idx + 1] < 0) {
          posArr[idx] = playerPos.x + (Math.random() - 0.5) * 42;
          posArr[idx + 1] = playerPos.y + 18 + Math.random() * 6;
          posArr[idx + 2] = playerPos.z + (Math.random() - 0.5) * 42;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.rainPoints.geometry.dispose();
    (this.rainPoints.material as THREE.Material).dispose();
    this.stars.geometry.dispose();
    (this.stars.material as THREE.Material).dispose();
  }
}
