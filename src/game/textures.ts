import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodFloor: THREE.CanvasTexture;
  kitchenTile: THREE.CanvasTexture;
  bathroomTile: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  road: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  wallpaperCream: THREE.CanvasTexture;
  wallpaperMint: THREE.CanvasTexture;
  wallpaperBlue: THREE.CanvasTexture;
  exteriorStucco: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  poolWater: THREE.CanvasTexture;
  garageFloor: THREE.CanvasTexture;
  tunnelBrick: THREE.CanvasTexture;
  infiniteFloor: THREE.CanvasTexture;
  rugPattern: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  chitinBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  aoCorner: THREE.CanvasTexture;
  azMartSign: THREE.CanvasTexture;
  bakerySign: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

// Deterministic seeded PRNG so textures look crisp & reproducible across sessions
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso = 4): ProceduralTextureSet {
  const all: THREE.CanvasTexture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Rich Natural Oak Wood Plank Floor (512px)
  const [woodC, woodX] = makeCanvas(512);
  const randW = seeded(101);
  woodX.fillStyle = '#8b5e3c';
  woodX.fillRect(0, 0, 512, 512);
  const planks = 8;
  const pH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const tone = Math.floor(randW() * 24 - 12);
    const r = 138 + tone;
    const g = 95 + Math.floor(tone * 0.72);
    const b = 61 + Math.floor(tone * 0.5);
    woodX.fillStyle = `rgb(${r},${g},${b})`;
    woodX.fillRect(0, i * pH + 2, 512, pH - 4);

    // Multi-pass organic wood grain fibers
    for (let f = 0; f < 16; f++) {
      const yBase = i * pH + 4 + (f / 16) * (pH - 8);
      woodX.strokeStyle = f % 2 === 0 ? 'rgba(58,34,15,0.16)' : 'rgba(195,152,108,0.12)';
      woodX.lineWidth = 1 + randW() * 1.4;
      woodX.beginPath();
      woodX.moveTo(0, yBase);
      const amp = 1.5 + randW() * 3.5;
      woodX.bezierCurveTo(170, yBase + amp, 340, yBase - amp, 512, yBase + (randW() - 0.5) * 2);
      woodX.stroke();
    }

    // Occasional natural wood knot
    if (randW() > 0.55) {
      const kx = 80 + randW() * 350;
      const ky = i * pH + pH * (0.3 + randW() * 0.4);
      const kg = woodX.createRadialGradient(kx, ky, 1, kx, ky, 12);
      kg.addColorStop(0, 'rgba(52,28,12,0.55)');
      kg.addColorStop(0.5, 'rgba(84,48,24,0.28)');
      kg.addColorStop(1, 'rgba(84,48,24,0)');
      woodX.fillStyle = kg;
      woodX.beginPath();
      woodX.ellipse(kx, ky, 14, 7, 0, 0, Math.PI * 2);
      woodX.fill();
    }

    // Plank bevel seam & staggered end joint
    woodX.fillStyle = 'rgba(38,22,10,0.48)';
    woodX.fillRect(0, i * pH, 512, 2);
    const splitX = Math.floor(((i * 193) % 380) + 64);
    woodX.fillRect(splitX, i * pH, 3, pH);
    woodX.fillStyle = 'rgba(255,228,196,0.08)';
    woodX.fillRect(0, i * pH + 2, 512, 2);
  }
  const woodFloor = reg(finalizeTexture(woodC, 5, 5, maxAniso));

  // 2. Natural Stone-Flecked Kitchen Checker Tile (512px)
  const [kitC, kitX] = makeCanvas(512);
  const randK = seeded(202);
  const tiles = 4;
  const tS = 512 / tiles;
  kitX.fillStyle = '#5c5850'; // Recessed grout tone
  kitX.fillRect(0, 0, 512, 512);
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const even = (x + y) % 2 === 0;
      const v = Math.floor(randK() * 10 - 5);
      kitX.fillStyle = even
        ? `rgb(${214 + v},${208 + v},${194 + v})`
        : `rgb(${46 + v},${106 + v},${88 + v})`;
      kitX.fillRect(x * tS + 4, y * tS + 4, tS - 8, tS - 8);
      // Subtle mineral speckles (breaks flat plastic look)
      for (let s = 0; s < 90; s++) {
        const sx = x * tS + 6 + randK() * (tS - 12);
        const sy = y * tS + 6 + randK() * (tS - 12);
        kitX.fillStyle = randK() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,24,22,0.08)';
        kitX.fillRect(sx, sy, 2 + randK() * 2, 2 + randK() * 2);
      }
      // Subtle chamfer edge
      kitX.strokeStyle = 'rgba(255,255,255,0.12)';
      kitX.lineWidth = 2;
      kitX.strokeRect(x * tS + 5, y * tS + 5, tS - 10, tS - 10);
    }
  }
  const kitchenTile = reg(finalizeTexture(kitC, 4, 4, maxAniso));

  // 3. Honed Bathroom Ceramic Marble Tile (512px)
  const [bathC, bathX] = makeCanvas(512);
  const randB = seeded(303);
  bathX.fillStyle = '#9aa8ac';
  bathX.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const s = 198 + ((x * 7 + y * 13) % 18);
      bathX.fillStyle = `rgb(${s - 12}, ${s + 4}, ${s + 8})`;
      bathX.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      // Delicate ceramic veining
      bathX.strokeStyle = 'rgba(130,152,162,0.18)';
      bathX.lineWidth = 1.5;
      bathX.beginPath();
      bathX.moveTo(x * 64 + randB() * 20, y * 64 + 4);
      bathX.lineTo(x * 64 + 40 + randB() * 20, y * 64 + 60);
      bathX.stroke();
    }
  }
  const bathroomTile = reg(finalizeTexture(bathC, 3, 3, maxAniso));

  // 4. Natural Suburban Lawn Grass (512px, desaturated real daylight greens)
  const [grC, grX] = makeCanvas(512);
  const randG = seeded(404);
  grX.fillStyle = '#476b37';
  grX.fillRect(0, 0, 512, 512);
  // Subtle soil/dapple patches so grass never looks flat neon
  for (let i = 0; i < 65; i++) {
    const px = randG() * 512;
    const py = randG() * 512;
    const rad = 18 + randG() * 44;
    const pg = grX.createRadialGradient(px, py, 2, px, py, rad);
    pg.addColorStop(0, randG() > 0.45 ? 'rgba(92,126,64,0.22)' : 'rgba(54,74,40,0.25)');
    pg.addColorStop(1, 'rgba(71,107,55,0)');
    grX.fillStyle = pg;
    grX.beginPath();
    grX.arc(px, py, rad, 0, Math.PI * 2);
    grX.fill();
  }
  // Fine individual grass blades
  for (let i = 0; i < 2400; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const shade = randG();
    grX.fillStyle =
      shade > 0.72
        ? '#648d46'
        : shade > 0.42
        ? '#4c7338'
        : shade > 0.16
        ? '#3b5c2b'
        : '#5e5b3f';
    grX.fillRect(x, y, 1.5 + randG() * 2, 4 + randG() * 6);
  }
  const grass = reg(finalizeTexture(grC, 26, 26, maxAniso));

  // 5. Realistic Weathered Asphalt Road (512px)
  const [rdC, rdX] = makeCanvas(512);
  const randR = seeded(505);
  rdX.fillStyle = '#383c42';
  rdX.fillRect(0, 0, 512, 512);
  // Subtle aggregate mineral grit
  for (let i = 0; i < 4200; i++) {
    const v = 38 + Math.floor(randR() * 38);
    rdX.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    rdX.fillRect(randR() * 512, randR() * 512, 2, 2);
  }
  // Soft tire-wear dark lanes
  rdX.fillStyle = 'rgba(20,22,26,0.24)';
  rdX.fillRect(96, 0, 58, 512);
  rdX.fillRect(358, 0, 58, 512);
  // Fine sealed hairline cracks
  rdX.strokeStyle = 'rgba(20,22,24,0.45)';
  rdX.lineWidth = 1.5;
  for (let c = 0; c < 4; c++) {
    let cx = randR() * 512;
    let cy = randR() * 512;
    rdX.beginPath();
    rdX.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (randR() - 0.5) * 32;
      cy += randR() * 24;
      rdX.lineTo(cx, cy);
    }
    rdX.stroke();
  }
  const road = reg(finalizeTexture(rdC, 2, 4, maxAniso));

  // 6. Realistic Concrete Sidewalk Slabs (512px)
  const [swC, swX] = makeCanvas(512);
  const randSW = seeded(606);
  swX.fillStyle = '#9ea2a6';
  swX.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const v = 138 + Math.floor(randSW() * 44);
    swX.fillStyle = `rgb(${v},${v - 1},${v - 4})`;
    swX.fillRect(randSW() * 512, randSW() * 512, 2 + randSW() * 2, 2 + randSW() * 2);
  }
  // Weathering near slab joints
  swX.strokeStyle = 'rgba(62,64,68,0.52)';
  swX.lineWidth = 5;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      swX.strokeRect(gx * 256 + 2, gy * 256 + 2, 252, 252);
    }
  }
  const sidewalk = reg(finalizeTexture(swC, 6, 6, maxAniso));

  // 7. Cream Striped Wallpaper with Wood Wainscoting (Living room, 512px)
  const [wcC, wcX] = makeCanvas(512);
  wcX.fillStyle = '#e5d9c3';
  wcX.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) {
    wcX.fillStyle = 'rgba(182,162,130,0.28)';
    wcX.fillRect(x, 0, 26, 404);
  }
  // Warm subtle matte grain
  const randWC = seeded(707);
  for (let i = 0; i < 900; i++) {
    wcX.fillStyle = randWC() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(120,100,72,0.06)';
    wcX.fillRect(randWC() * 512, randWC() * 404, 3, 3);
  }
  // Oak wainscoting trim
  wcX.fillStyle = '#6f4b2f';
  wcX.fillRect(0, 404, 512, 108);
  wcX.fillStyle = '#4e331e';
  wcX.fillRect(0, 396, 512, 12);
  for (let p = 0; p < 4; p++) {
    wcX.strokeStyle = 'rgba(42,26,14,0.4)';
    wcX.lineWidth = 4;
    wcX.strokeRect(p * 128 + 14, 420, 100, 74);
  }
  const wallpaperCream = reg(finalizeTexture(wcC, 3, 1, maxAniso));

  // 8. Soft Sage-Mint Wallpaper (Upper Hall & Bedroom, 512px)
  const [wmC, wmX] = makeCanvas(512);
  wmX.fillStyle = '#b9cfbf';
  wmX.fillRect(0, 0, 512, 512);
  wmX.fillStyle = 'rgba(98,136,112,0.25)';
  for (let y = 0; y < 448; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      wmX.beginPath();
      wmX.arc(x + ((y / 64) % 2) * 32, y + 32, 7, 0, Math.PI * 2);
      wmX.fill();
    }
  }
  wmX.fillStyle = '#d3cbbd';
  wmX.fillRect(0, 448, 512, 64);
  const wallpaperMint = reg(finalizeTexture(wmC, 3, 1, maxAniso));

  // 9. Soft Slate-Blue Playroom Wallpaper (512px)
  const [wbC, wbX] = makeCanvas(512);
  wbX.fillStyle = '#b7cde0';
  wbX.fillRect(0, 0, 512, 512);
  wbX.fillStyle = 'rgba(235,244,252,0.34)';
  for (let y = 48; y < 430; y += 128) {
    for (let x = 64; x < 512; x += 128) {
      wbX.beginPath();
      wbX.arc(x, y, 13, 0, Math.PI * 2);
      wbX.fill();
    }
  }
  wbX.fillStyle = '#d9d3c9';
  wbX.fillRect(0, 452, 512, 60);
  const wallpaperBlue = reg(finalizeTexture(wbC, 3, 1, maxAniso));

  // 10. Warm Limewash Exterior Stucco (Oggy's House — natural non-blinding tone, 512px)
  const [esC, esX] = makeCanvas(512);
  const randES = seeded(1010);
  esX.fillStyle = '#d6c1a3';
  esX.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const px = randES() * 512;
    const py = randES() * 512;
    const rad = 20 + randES() * 52;
    const eg = esX.createRadialGradient(px, py, 2, px, py, rad);
    eg.addColorStop(0, randES() > 0.5 ? 'rgba(238,224,200,0.18)' : 'rgba(155,128,96,0.14)');
    eg.addColorStop(1, 'rgba(214,193,163,0)');
    esX.fillStyle = eg;
    esX.beginPath();
    esX.arc(px, py, rad, 0, Math.PI * 2);
    esX.fill();
  }
  for (let i = 0; i < 2400; i++) {
    esX.fillStyle = randES() > 0.5 ? 'rgba(250,242,226,0.16)' : 'rgba(130,104,76,0.16)';
    esX.fillRect(randES() * 512, randES() * 512, 3, 3);
  }
  const exteriorStucco = reg(finalizeTexture(esC, 4, 2, maxAniso));

  // 11. Kiln-Fired Red Brick (512px)
  const [brC, brX] = makeCanvas(512);
  const randBR = seeded(1111);
  brX.fillStyle = '#a89f92'; // Natural lime mortar
  brX.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const offset = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const shade = 126 + Math.floor(randBR() * 38);
      const red = shade;
      const grn = Math.floor(shade * (0.42 + randBR() * 0.08));
      const blu = Math.floor(shade * (0.33 + randBR() * 0.07));
      brX.fillStyle = `rgb(${red},${grn},${blu})`;
      brX.fillRect(c * 64 + offset + 3, r * 32 + 3, 58, 26);
      // Slight weathering speck on each brick
      brX.fillStyle = randBR() > 0.5 ? 'rgba(255,220,190,0.08)' : 'rgba(28,16,12,0.12)';
      brX.fillRect(c * 64 + offset + 5, r * 32 + 5, 22 + randBR() * 24, 18);
    }
  }
  const brick = reg(finalizeTexture(brC, 4, 2, maxAniso));

  // 12. Terracotta Roof Shingles (512px)
  const [rfC, rfX] = makeCanvas(512);
  const randRF = seeded(1212);
  rfX.fillStyle = '#6f261e';
  rfX.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) {
    const y = r * (512 / 12);
    for (let c = 0; c < 12; c++) {
      const x = c * (512 / 12) + (r % 2) * 21 - 10;
      const v = Math.floor(randRF() * 22 - 11);
      rfX.fillStyle = `rgb(${154 + v},${62 + Math.floor(v * 0.5)},${48 + Math.floor(v * 0.4)})`;
      rfX.beginPath();
      rfX.roundRect(x, y, 40, 40, [3, 3, 11, 11]);
      rfX.fill();
      rfX.fillStyle = 'rgba(0,0,0,0.28)';
      rfX.fillRect(x, y + 34, 40, 6);
    }
  }
  const roofTile = reg(finalizeTexture(rfC, 6, 4, maxAniso));

  // 13. Swimming Pool Water Caustics (512px)
  const [pwC, pwX] = makeCanvas(512);
  const randPW = seeded(1313);
  pwX.fillStyle = '#1d8fb0';
  pwX.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 38; i++) {
    const cx = randPW() * 512;
    const cy = randPW() * 512;
    const r = 24 + randPW() * 58;
    pwX.strokeStyle = i % 2 === 0 ? 'rgba(182,238,252,0.34)' : 'rgba(110,205,232,0.24)';
    pwX.lineWidth = 3 + randPW() * 4;
    pwX.beginPath();
    pwX.ellipse(cx, cy, r, r * 0.62, randPW() * Math.PI, 0, Math.PI * 2);
    pwX.stroke();
  }
  const poolWater = reg(finalizeTexture(pwC, 2, 2, maxAniso));

  // 14. Garage Concrete Epoxy Floor (512px)
  const [gfC, gfX] = makeCanvas(512);
  const randGF = seeded(1414);
  gfX.fillStyle = '#50565c';
  gfX.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    gfX.fillStyle = randGF() > 0.5 ? 'rgba(220,225,230,0.08)' : 'rgba(20,24,28,0.12)';
    gfX.fillRect(randGF() * 512, randGF() * 512, 3, 3);
  }
  gfX.strokeStyle = 'rgba(205,172,58,0.32)';
  gfX.lineWidth = 8;
  gfX.strokeRect(8, 8, 496, 496);
  const garageFloor = reg(finalizeTexture(gfC, 3, 3, maxAniso));

  // 15. Underground Tunnel Aged Brick (512px)
  const [tnC, tnX] = makeCanvas(512);
  const randTN = seeded(1515);
  tnX.fillStyle = '#1b1f22';
  tnX.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) {
    const offset = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const s = 48 + Math.floor(randTN() * 28);
      tnX.fillStyle = `rgb(${s + 4}, ${s + 3}, ${s + 2})`;
      tnX.fillRect(c * 64 + offset + 3, r * 43 + 3, 58, 37);
    }
  }
  const tunnelBrick = reg(finalizeTexture(tnC, 5, 2, maxAniso));

  // 16. Infinite Space Floor (Dark obsidian slate with crisp emerald inlays, non-glaring)
  const [ifC, ifX] = makeCanvas(512);
  ifX.fillStyle = '#0d1412';
  ifX.fillRect(0, 0, 512, 512);
  ifX.fillStyle = '#121d19';
  ifX.fillRect(0, 0, 256, 256);
  ifX.fillRect(256, 256, 256, 256);
  ifX.strokeStyle = 'rgba(62, 180, 92, 0.55)';
  ifX.lineWidth = 4;
  ifX.strokeRect(3, 3, 506, 506);
  ifX.beginPath();
  ifX.moveTo(256, 0);
  ifX.lineTo(256, 512);
  ifX.moveTo(0, 256);
  ifX.lineTo(512, 256);
  ifX.stroke();
  const infiniteFloor = reg(finalizeTexture(ifC, 8, 8, maxAniso));

  // 17. Woven Living Room Rug (Rich burgundy & muted gold, 512px)
  const [rgC, rgX] = makeCanvas(512);
  const randRG = seeded(1717);
  rgX.fillStyle = '#8f3030';
  rgX.fillRect(0, 0, 512, 512);
  // Woven thread noise
  for (let i = 0; i < 3200; i++) {
    rgX.fillStyle = randRG() > 0.5 ? 'rgba(255,235,205,0.06)' : 'rgba(40,8,8,0.08)';
    rgX.fillRect(randRG() * 512, randRG() * 512, 4, 2);
  }
  rgX.strokeStyle = '#c8a85c';
  rgX.lineWidth = 24;
  rgX.strokeRect(36, 36, 440, 440);
  rgX.strokeStyle = '#e5d8b8';
  rgX.lineWidth = 7;
  rgX.strokeRect(66, 66, 380, 380);
  rgX.fillStyle = '#682020';
  rgX.beginPath();
  rgX.arc(256, 256, 86, 0, Math.PI * 2);
  rgX.fill();
  rgX.strokeStyle = '#c8a85c';
  rgX.lineWidth = 9;
  rgX.stroke();
  const rugPattern = reg(finalizeTexture(rgC, 1, 1, maxAniso));

  // 18. Soft radial contact shadow
  const [csC, csX] = makeCanvas(128);
  const grad = csX.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  csX.fillStyle = grad;
  csX.fillRect(0, 0, 128, 128);
  const contactShadow = reg(new THREE.CanvasTexture(csC));
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 19. Wood Grain Bump Map (Linear)
  const [wbmpC, wbmpX] = makeCanvas(512);
  wbmpX.fillStyle = '#888888';
  wbmpX.fillRect(0, 0, 512, 512);
  for (let i = 0; i < planks; i++) {
    wbmpX.fillStyle = '#1c1c1c';
    wbmpX.fillRect(0, i * pH, 512, 4);
    wbmpX.strokeStyle = 'rgba(210,210,210,0.32)';
    wbmpX.lineWidth = 2;
    for (let g = 0; g < 12; g++) {
      const y = i * pH + 6 + (g / 12) * (pH - 12);
      wbmpX.beginPath();
      wbmpX.moveTo(0, y);
      wbmpX.lineTo(512, y + Math.sin(i + g) * 3);
      wbmpX.stroke();
    }
  }
  const woodBump = reg(finalizeTexture(wbmpC, 5, 5, maxAniso, false));

  // 20. Tile Grout Bump Map (Linear)
  const [tbmpC, tbmpX] = makeCanvas(512);
  tbmpX.fillStyle = '#e0e0e0';
  tbmpX.fillRect(0, 0, 512, 512);
  tbmpX.strokeStyle = '#2a2a2a';
  tbmpX.lineWidth = 10;
  for (let i = 0; i <= 4; i++) {
    const p = i * 128;
    tbmpX.beginPath();
    tbmpX.moveTo(p, 0);
    tbmpX.lineTo(p, 512);
    tbmpX.moveTo(0, p);
    tbmpX.lineTo(512, p);
    tbmpX.stroke();
  }
  const tileBump = reg(finalizeTexture(tbmpC, 4, 4, maxAniso, false));

  // 21. Brick Mortar Bump Map (Linear)
  const [bbmpC, bbmpX] = makeCanvas(512);
  bbmpX.fillStyle = '#202020';
  bbmpX.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const v = 180 + ((r * 13 + c * 29) % 50);
      bbmpX.fillStyle = `rgb(${v},${v},${v})`;
      bbmpX.fillRect(c * 64 + off + 4, r * 32 + 4, 56, 24);
    }
  }
  const brickBump = reg(finalizeTexture(bbmpC, 4, 2, maxAniso, false));

  // 22. Stucco / Plaster Micro-Relief Bump Map (Linear)
  const [sbmpC, sbmpX] = makeCanvas(256);
  const randSB = seeded(2222);
  sbmpX.fillStyle = '#808080';
  sbmpX.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 86 + Math.floor(randSB() * 94);
    sbmpX.fillStyle = `rgb(${v},${v},${v})`;
    sbmpX.fillRect(randSB() * 256, randSB() * 256, 2 + randSB() * 3, 2 + randSB() * 3);
  }
  const stuccoBump = reg(finalizeTexture(sbmpC, 4, 2, maxAniso, false));

  // 23. Soft Plush Cat Fur Micro-Bump Map (Linear)
  const [fbmpC, fbmpX] = makeCanvas(256);
  const randFB = seeded(2323);
  fbmpX.fillStyle = '#7e7e7e';
  fbmpX.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = randFB() * 256;
    const y = randFB() * 256;
    const v = 100 + Math.floor(randFB() * 115);
    fbmpX.strokeStyle = `rgba(${v},${v},${v},0.48)`;
    fbmpX.lineWidth = 1.2;
    fbmpX.beginPath();
    fbmpX.moveTo(x, y);
    fbmpX.lineTo(x + (randFB() - 0.5) * 4, y + 6 + randFB() * 6);
    fbmpX.stroke();
  }
  const furBump = reg(finalizeTexture(fbmpC, 3, 3, maxAniso, false));

  // 24. Segmented Chitin Shell Bump Map (Linear)
  const [cbmpC, cbmpX] = makeCanvas(128);
  cbmpX.fillStyle = '#b4b4b4';
  cbmpX.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 22) {
    cbmpX.fillStyle = '#4e4e4e';
    cbmpX.fillRect(0, y, 128, 4);
  }
  const chitinBump = reg(finalizeTexture(cbmpC, 1, 1, maxAniso, false));

  // 25. Woven Upholstery / Fabric Bump Map (Linear — kills plastic look on sofas/beds/rugs!)
  const [fabC, fabX] = makeCanvas(128);
  fabX.fillStyle = '#787878';
  fabX.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      fabX.fillStyle = (x / 4 + y / 4) % 2 === 0 ? '#a8a8a8' : '#585858';
      fabX.fillRect(x, y, 3, 3);
    }
  }
  const fabricBump = reg(finalizeTexture(fabC, 6, 6, maxAniso, false));

  // 26. Fine Asphalt Aggregate Bump Map (Linear)
  const [abC, abX] = makeCanvas(256);
  const randAB = seeded(2626);
  abX.fillStyle = '#7f7f7f';
  abX.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = 50 + Math.floor(randAB() * 155);
    abX.fillStyle = `rgb(${v},${v},${v})`;
    abX.fillRect(randAB() * 256, randAB() * 256, 2, 2);
  }
  const asphaltBump = reg(finalizeTexture(abC, 4, 8, maxAniso, false));

  // 27. Soft Linear Ambient Occlusion Wall-Floor Gradient
  const [aoC, aoX] = makeCanvas(128);
  const aoGrad = aoX.createLinearGradient(0, 0, 0, 128);
  aoGrad.addColorStop(0, 'rgba(0,0,0,0.38)');
  aoGrad.addColorStop(0.5, 'rgba(0,0,0,0.14)');
  aoGrad.addColorStop(1, 'rgba(0,0,0,0)');
  aoX.fillStyle = aoGrad;
  aoX.fillRect(0, 0, 128, 128);
  const aoCorner = reg(new THREE.CanvasTexture(aoC));
  aoCorner.colorSpace = THREE.SRGBColorSpace;

  // 28. Realistic Painted Fascia Signs (AZ Mart & Sweet Bakery)
  const makeShopSign = (
    title: string,
    subtitle: string,
    bg: string,
    border: string,
    titleColor: string,
    subColor: string
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    // Subtle weathering bands
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, 0, 512, 22);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 54);
    ctx.fillStyle = subColor;
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, 256, 98);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, Math.max(1, maxAniso));
    return reg(t);
  };
  const azMartSign = makeShopSign(
    'AZ MART',
    'FRESH MARKET · OPEN DAILY',
    '#121e18',
    '#34a853',
    '#e8f5e9',
    '#8fd19e'
  );
  const bakerySign = makeShopSign(
    'SWEET BAKERY',
    'BREADS · CAKES · COFFEE',
    '#4a211d',
    '#d9b08c',
    '#fff3e0',
    '#f2c9a5'
  );

  return {
    woodFloor,
    kitchenTile,
    bathroomTile,
    grass,
    road,
    sidewalk,
    wallpaperCream,
    wallpaperMint,
    wallpaperBlue,
    exteriorStucco,
    brick,
    roofTile,
    poolWater,
    garageFloor,
    tunnelBrick,
    infiniteFloor,
    rugPattern,
    contactShadow,
    woodBump,
    tileBump,
    brickBump,
    stuccoBump,
    furBump,
    chitinBump,
    fabricBump,
    asphaltBump,
    aoCorner,
    azMartSign,
    bakerySign,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
