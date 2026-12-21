/* ==========================================================
   A CHRISTMAS WONDERLAND — CINEMATIC 3D WEBGL WORLD (Three.js)
   Unified real-time 3D winter village, Santa sleigh & reindeer,
   interactive burgundy velvet gift box, detailed Christmas tree
   with raycasted glass ornaments, rising snow/dust particles,
   and physical 3D New Year 2027 fireworks with ground reflections.
   ========================================================== */

import * as THREE from 'three';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_MOBILE = window.matchMedia('(max-width: 760px)').matches;

/* ----------------------------------------------------------
   Reusable math helpers (zero GC inside animation loop)
   ---------------------------------------------------------- */
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointer = new THREE.Vector2(-10, -10);
const _raycaster = new THREE.Raycaster();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/* ----------------------------------------------------------
   Software WebGL probe (cost optimization only — identical scene)
   ---------------------------------------------------------- */
function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/* ----------------------------------------------------------
   Height function so EVERY cottage, pine, lamp & tree sits flush
   ---------------------------------------------------------- */
function groundHeightAt(x, z) {
  // Keep central village square & foreground gift pedestal gently flat
  const distTree = Math.hypot(x, z);
  const distGift = Math.hypot(x, z - 22);
  const flatSquare = Math.min(1, Math.max(0, (distTree - 5.2) / 5.5));
  const flatGift = Math.min(1, Math.max(0, (distGift - 4.2) / 4.0));
  const blend = flatSquare * flatGift;

  const h =
    Math.sin(x * 0.085) * Math.cos(z * 0.08) * 1.15 +
    Math.sin(x * 0.04 + 1.2) * Math.sin(z * 0.045 - 0.5) * 1.85 +
    Math.max(0, (-z - 14) * 0.14);
  return h * blend;
}

/* ----------------------------------------------------------
   Procedural high-craft CanvasTextures (Zero external URLs)
   ---------------------------------------------------------- */
function createSnowTextures(maxAniso) {
  const size = 256;
  const colorC = document.createElement('canvas');
  colorC.width = colorC.height = size;
  const ctx = colorC.getContext('2d');
  ctx.fillStyle = '#dde6f2';
  ctx.fillRect(0, 0, size, size);

  // Soft snow drifts + micro crystal glint
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1.2 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = 225 + Math.floor(Math.random() * 30);
    g.addColorStop(0, `rgba(${bright}, ${bright + 4}, 255, ${0.12 + Math.random() * 0.1})`);
    g.addColorStop(1, 'rgba(205, 218, 236, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.55})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1.4, 1.4);
  }

  const bumpC = document.createElement('canvas');
  bumpC.width = bumpC.height = size;
  const bctx = bumpC.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 700; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 3 + Math.random() * 18;
    const g = bctx.createRadialGradient(x, y, 0, x, y, r);
    const v = 90 + Math.floor(Math.random() * 120);
    g.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = g;
    bctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const map = new THREE.CanvasTexture(colorC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 10);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 10);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createVelvetTexture(maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f162b';
  ctx.fillRect(0, 0, size, size);
  // Subtle woven velvet micro-grain
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(130, 28, 52, 0.28)' : 'rgba(55, 8, 20, 0.28)';
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(205, 85, 110, 0.08)' : 'rgba(30, 4, 12, 0.14)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  return map;
}

function createWoodTexture(maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b261b';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 16; i++) {
    const y = (i / 16) * size;
    const shade = 44 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade}, ${Math.floor(shade * 0.72)})`;
    ctx.fillRect(0, y, size, size / 16 - 1.5);
    ctx.fillStyle = 'rgba(18,10,6,0.65)';
    ctx.fillRect(0, y + size / 16 - 1.5, size, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSoftParticleTexture(innerHex = 'rgba(255,255,255,1)', midHex = 'rgba(255,255,255,0.45)') {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.32, midHex);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 82);
  g.addColorStop(0, '#fff2cb');
  g.addColorStop(0.55, '#ffb852');
  g.addColorStop(1, '#c96f24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  // Crisp dark timber mullions
  ctx.fillStyle = '#2d1a10';
  ctx.fillRect(60, 0, 8, 128);
  ctx.fillRect(0, 60, 128, 8);
  ctx.strokeStyle = '#2d1a10';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarShape(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = -Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/* ----------------------------------------------------------
   Build a multi-part Alpine Cottage (grounded bottom-center)
   ---------------------------------------------------------- */
function buildCottage(materials, windowTex, scale = 1) {
  const g = new THREE.Group();

  // Stone plinth foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.55, 2.8), materials.stone);
  base.position.y = 0.275;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  // Warm timber walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 2.5), materials.wood);
  walls.position.y = 1.55;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Timber corner trim beams
  const trimGeo = new THREE.BoxGeometry(0.16, 2.05, 0.16);
  [[-1.56, -1.21], [1.56, -1.21], [-1.56, 1.21], [1.56, 1.21]].forEach(([tx, tz]) => {
    const beam = new THREE.Mesh(trimGeo, materials.darkWood);
    beam.position.set(tx, 1.55, tz);
    g.add(beam);
  });

  // Pitched gable roof with thick overhanging snow cap
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.15, 0);
  roofShape.lineTo(0, 1.78);
  roofShape.lineTo(2.15, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 3.1,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2
  });
  roofGeo.center();
  const roof = new THREE.Mesh(roofGeo, materials.darkWood);
  roof.position.y = 3.22;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Thick sculpted snow blanket atop the roof
  const snowRoofShape = new THREE.Shape();
  snowRoofShape.moveTo(-2.22, -0.05);
  snowRoofShape.lineTo(0, 1.88);
  snowRoofShape.lineTo(2.22, -0.05);
  snowRoofShape.lineTo(2.02, -0.18);
  snowRoofShape.lineTo(0, 1.56);
  snowRoofShape.lineTo(-2.02, -0.18);
  snowRoofShape.closePath();
  const snowRoofGeo = new THREE.ExtrudeGeometry(snowRoofShape, {
    depth: 3.18,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 2
  });
  snowRoofGeo.center();
  const snowCap = new THREE.Mesh(snowRoofGeo, materials.roofSnow);
  snowCap.position.y = 3.38;
  snowCap.receiveShadow = true;
  g.add(snowCap);

  // Brick/stone chimney + tiny snow rim
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.65, 0.55), materials.stone);
  chimney.position.set(1.02, 3.65, -0.55);
  chimney.castShadow = true;
  g.add(chimney);

  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), materials.roofSnow);
  chimneyRim.position.set(1.02, 4.5, -0.55);
  g.add(chimneyRim);

  // Warm glowing mullioned windows (front + side)
  const winMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    emissive: new THREE.Color('#ffaa44'),
    emissiveMap: windowTex,
    emissiveIntensity: 1.8,
    roughness: 0.25,
    metalness: 0.1
  });
  const winGeo = new THREE.PlaneGeometry(0.72, 0.78);
  const wL = new THREE.Mesh(winGeo, winMat);
  wL.position.set(-0.88, 1.62, 1.265);
  g.add(wL);
  const wR = new THREE.Mesh(winGeo, winMat);
  wR.position.set(0.88, 1.62, 1.265);
  g.add(wR);
  const wAttic = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), winMat);
  wAttic.position.set(0, 3.12, 1.56);
  g.add(wAttic);
  const wSide = new THREE.Mesh(winGeo, winMat);
  wSide.position.set(1.615, 1.62, 0);
  wSide.rotation.y = Math.PI / 2;
  g.add(wSide);

  // Front wooden door + tiny porch overhang + golden wreath
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.15, 0.08), materials.burgundy);
  door.position.set(0, 1.12, 1.26);
  g.add(door);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.55), materials.darkWood);
  porch.position.set(0, 1.8, 1.5);
  g.add(porch);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), materials.pine);
  wreath.position.set(0, 1.32, 1.32);
  g.add(wreath);
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), materials.gold);
  wreathBow.position.set(0, 1.18, 1.34);
  g.add(wreathBow);

  // Soft warm snow light pool right in front of cottage windows
  const glowPool = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 3.6),
    new THREE.MeshBasicMaterial({
      map: createSoftParticleTexture('rgba(255, 198, 112, 0.34)', 'rgba(255, 168, 70, 0.1)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  glowPool.rotation.x = -Math.PI / 2;
  glowPool.position.set(0, 0.05, 2.35);
  g.add(glowPool);

  g.userData.windowMat = winMat;
  g.userData.glowPool = glowPool;
  g.userData.chimneyTop = new THREE.Vector3(1.02 * scale, 4.65 * scale, -0.55 * scale);
  g.scale.setScalar(scale);
  return g;
}

/* ----------------------------------------------------------
   Build a multi-tiered snow-covered outdoor pine tree
   ---------------------------------------------------------- */
function buildPineTree(materials, height = 5, tint = 0) {
  const g = new THREE.Group();
  const trunkH = height * 0.22;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.035, height * 0.058, trunkH, 7),
    materials.darkWood
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);

  const pineMat = materials.pine.clone();
  pineMat.color.offsetHSL(0, 0, tint);

  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const tierR = height * (0.36 - t * 0.2);
    const tierH = height * (0.36 - t * 0.08);
    const y = trunkH * 0.72 + i * height * 0.21 + tierH * 0.42;

    const cone = new THREE.Mesh(new THREE.ConeGeometry(tierR, tierH, 9), pineMat);
    cone.position.y = y;
    cone.rotation.y = i * 0.65;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    // Subtle snow frosting cap around upper edge of each bough
    const snowCone = new THREE.Mesh(new THREE.ConeGeometry(tierR * 0.94, tierH * 0.44, 9), materials.roofSnow);
    snowCone.position.y = y + tierH * 0.3;
    snowCone.rotation.y = i * 0.65 + 0.12;
    g.add(snowCone);
  }
  return g;
}

/* ----------------------------------------------------------
   Build a wrought-iron village lamp post with warm lantern glow
   ---------------------------------------------------------- */
function buildLampPost(materials) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.35, 8), materials.iron);
  base.position.y = 0.175;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.1, 8), materials.iron);
  pole.position.y = 1.9;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), materials.iron);
  arm.position.set(0, 3.45, 0);
  g.add(arm);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), materials.warmBulb);
  bulb.position.y = 3.55;
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), materials.iron);
  cap.position.y = 3.74;
  g.add(cap);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftParticleTexture('rgba(255,222,145,0.9)', 'rgba(255,180,75,0.3)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  halo.position.y = 3.56;
  halo.scale.setScalar(2.4);
  g.add(halo);

  g.userData.bulbPos = new THREE.Vector3(0, 3.45, 0);
  g.userData.halo = halo;
  return g;
}

/* ----------------------------------------------------------
   Build the HERO Grand 3D Christmas Tree + 6 Clickable Ornaments
   ---------------------------------------------------------- */
function buildGrandTree(materials, isSoftwareGl) {
  const tree = new THREE.Group();
  const clickableOrnaments = [];
  const ornamentGroups = [];

  // Grounded stone planter ring / skirt
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.05, 0.35, 24), materials.snow);
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;
  tree.add(plinth);

  // Solid bark trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 2.1, 12), materials.darkWood);
  trunk.position.y = 1.05;
  trunk.castShadow = true;
  tree.add(trunk);

  // Lush 7-tier sculpted evergreen boughs with subtle ruffled edges
  const tierDefs = [
    { r: 3.35, h: 2.35, y: 2.2 },
    { r: 2.88, h: 2.25, y: 3.35 },
    { r: 2.42, h: 2.05, y: 4.48 },
    { r: 1.98, h: 1.9, y: 5.52 },
    { r: 1.5, h: 1.72, y: 6.45 },
    { r: 1.05, h: 1.55, y: 7.3 },
    { r: 0.62, h: 1.28, y: 8.12 }
  ];

  tierDefs.forEach((t, idx) => {
    const geo = new THREE.ConeGeometry(t.r, t.h, 22, 2);
    // Subtle organic branch droop displacement
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      if (py < 0) {
        const angle = Math.atan2(pos.getZ(i), pos.getX(i));
        const wave = Math.sin(angle * 7 + idx * 1.3) * 0.14 + Math.cos(angle * 11) * 0.06;
        pos.setX(i, pos.getX(i) * (1 + wave * 0.45));
        pos.setZ(i, pos.getZ(i) * (1 + wave * 0.45));
        pos.setY(i, py + Math.sin(angle * 7 + idx) * 0.09);
      }
    }
    geo.computeVertexNormals();

    const mat = idx % 2 === 0 ? materials.heroPineA : materials.heroPineB;
    const cone = new THREE.Mesh(geo, mat);
    cone.position.y = t.y;
    cone.rotation.y = idx * 0.55;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);

    // Subtle snow dusting along bough tips
    const snowRim = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.9, t.h * 0.25, 18), materials.roofSnow);
    snowRim.position.y = t.y + t.h * 0.38;
    snowRim.rotation.y = idx * 0.55;
    tree.add(snowRim);
  });

  // Spiraling Champagne-Gold Garland Ribbon
  const garlandPts = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const y = 1.65 + t * 6.55;
    const radius = (1 - t * 0.86) * 3.12 + 0.16;
    const angle = t * Math.PI * 10.5;
    garlandPts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
  const garland = new THREE.Mesh(new THREE.TubeGeometry(garlandCurve, 150, 0.036, 6, false), materials.gold);
  tree.add(garland);

  // 160 Gently Twinkling Warm Fairy Lights (InstancedMesh)
  const bulbCount = 160;
  const bulbGeo = new THREE.SphereGeometry(0.058, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  const bulbPhases = [];
  const bulbBaseColors = [];
  const lightPalette = [0xff3b5c, 0xffd166, 0x2ee59d, 0x4cc9f0, 0xff75a0, 0xff9f1c, 0xfff8d6];

  for (let i = 0; i < bulbCount; i++) {
    const t = Math.pow(Math.random(), 0.78);
    const y = 1.55 + t * 6.65;
    const r = (1 - t * 0.86) * 3.18 + 0.06;
    const a = Math.random() * Math.PI * 2;
    _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    _dummy.scale.setScalar(0.95 + Math.random() * 0.65);
    _dummy.updateMatrix();
    bulbs.setMatrixAt(i, _dummy.matrix);

    const c = new THREE.Color(lightPalette[i % lightPalette.length]);
    bulbs.setColorAt(i, c);
    bulbBaseColors.push(c);
    bulbPhases.push(Math.random() * Math.PI * 2);
  }
  bulbs.instanceMatrix.needsUpdate = true;
  if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  bulbs.computeBoundingSphere();
  tree.add(bulbs);

  // Small decorative accent baubles (bright festive jewel tones)
  const accentCount = 34;
  const accentGeo = new THREE.SphereGeometry(0.145, 16, 16);
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.72,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const accents = new THREE.InstancedMesh(accentGeo, accentMat, accentCount);
  const accentPalette = ['#ff3b64', '#ffd166', '#2ee59d', '#4cc9f0', '#ff75a0', '#fff7e8'];
  for (let i = 0; i < accentCount; i++) {
    const t = 0.06 + (i / accentCount) * 0.74;
    const y = 1.7 + t * 6.1;
    const r = (1 - t * 0.84) * 3.05 + 0.08;
    const a = i * 2.39996;
    _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    _dummy.scale.setScalar(0.82 + Math.random() * 0.42);
    _dummy.updateMatrix();
    accents.setMatrixAt(i, _dummy.matrix);
    _color.set(accentPalette[i % accentPalette.length]);
    accents.setColorAt(i, _color);
  }
  accents.instanceMatrix.needsUpdate = true;
  if (accents.instanceColor) accents.instanceColor.needsUpdate = true;
  accents.computeBoundingSphere();
  tree.add(accents);

  // 6 HERO INTERACTIVE CLICKABLE 3D BLOWN-GLASS ORNAMENTS (facing the viewer!)
  const heroDefs = [
    { angle: -0.05, y: 6.35, color: '#ffd166', emissive: '#b87a00' },
    { angle: -0.52, y: 5.05, color: '#ff3b64', emissive: '#9e0b2e' },
    { angle: 0.48, y: 4.92, color: '#4cc9f0', emissive: '#0a6b94' },
    { angle: -0.72, y: 3.45, color: '#ff75a0', emissive: '#a82452' },
    { angle: 0.08, y: 3.35, color: '#2ee59d', emissive: '#087f52' },
    { angle: 0.72, y: 3.22, color: '#a78bfa', emissive: '#4c28a8' }
  ];

  heroDefs.forEach((def, idx) => {
    const t = (def.y - 1.4) / 6.8;
    const radius = (1 - t * 0.85) * 3.12 + 0.36;
    const pivot = new THREE.Group();
    pivot.position.set(Math.sin(def.angle) * radius, def.y + 0.4, Math.cos(def.angle) * radius);

    // Thin gold hanging wire
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6),
      materials.gold
    );
    wire.position.y = -0.16;
    pivot.add(wire);

    // Fluted brass cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 12), materials.gold);
    cap.position.y = -0.34;
    pivot.add(cap);

    // Blown-glass ornament sphere with physical clearcoat reflection
    const orbMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(def.color),
      metalness: def.color === '#f3f1ed' ? 0.52 : 0.72,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      emissive: new THREE.Color(def.emissive),
      emissiveIntensity: 0.38,
      transmission: isSoftwareGl ? 0 : 0.08
    });

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 28), orbMat);
    sphere.position.y = -0.66;
    sphere.userData.ornamentIndex = idx;
    sphere.castShadow = true;
    pivot.add(sphere);

    // Delicate gold filigree band around equator
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.014, 8, 28), materials.gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.66;
    pivot.add(band);

    // Soft glowing beacon halo so interactive ornaments visibly beckon
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSoftParticleTexture('rgba(255,232,168,0.85)', 'rgba(255,198,110,0.2)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.45
      })
    );
    glowSprite.position.y = -0.66;
    glowSprite.scale.setScalar(1.25);
    pivot.add(glowSprite);

    // Invisible slightly larger touch hit proxy for effortless clicking/tapping
    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = -0.66;
    hitProxy.userData.ornamentIndex = idx;
    pivot.add(hitProxy);

    pivot.userData = {
      idx,
      sphere,
      orbMat,
      glowSprite,
      basePhase: idx * 1.15,
      targetScale: 1,
      discovered: false,
      hovered: false
    };

    tree.add(pivot);
    clickableOrnaments.push(hitProxy, sphere);
    ornamentGroups.push(pivot);
  });

  // Sculpted 3D Beveled Bethlehem Star Topper
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.86, 0.34, 5), {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2
  });
  starGeo.center();
  const starMesh = new THREE.Mesh(starGeo, materials.starGold);
  starMesh.position.y = 9.2;
  tree.add(starMesh);

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftParticleTexture('rgba(255,244,200,0.95)', 'rgba(255,204,102,0.38)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  starHalo.position.y = 9.2;
  starHalo.scale.setScalar(4.6);
  tree.add(starHalo);

  // Subtle decorative wrapped gifts tucked around the base of the tree
  const baseGiftDefs = [
    { x: -1.65, z: 1.5, s: [0.85, 0.62, 0.72], c: 0xe6395c, r: 0.4 },
    { x: 1.5, z: 1.65, s: [0.95, 0.56, 0.85], c: 0x16a36b, r: -0.3 },
    { x: 0.1, z: 2.05, s: [0.7, 0.48, 0.7], c: 0xffd166, r: 0.18 },
    { x: -2.0, z: -0.6, s: [0.78, 0.68, 0.78], c: 0x3b82f6, r: 0.85 },
    { x: 2.05, z: -0.45, s: [0.82, 0.52, 0.65], c: 0xff6b9d, r: -0.65 }
  ];
  baseGiftDefs.forEach((gd) => {
    const bg = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(gd.s[0], gd.s[1], gd.s[2]),
      new THREE.MeshPhysicalMaterial({ color: gd.c, roughness: 0.55, sheen: 0.7 })
    );
    box.position.y = gd.s[1] / 2;
    box.castShadow = true;
    bg.add(box);
    const ribA = new THREE.Mesh(
      new THREE.BoxGeometry(gd.s[0] * 1.03, gd.s[1] * 1.03, 0.09),
      materials.gold
    );
    ribA.position.y = gd.s[1] / 2;
    bg.add(ribA);
    const ribB = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, gd.s[1] * 1.03, gd.s[2] * 1.03),
      materials.gold
    );
    ribB.position.y = gd.s[1] / 2;
    bg.add(ribB);
    bg.position.set(gd.x, 0.25, gd.z);
    bg.rotation.y = gd.r;
    tree.add(bg);
  });

  // Warm Christmas tree radiance
  const treeLight = new THREE.PointLight(0xffcb72, 24, 19, 1.5);
  treeLight.position.set(0, 4.4, 2.2);
  tree.add(treeLight);

  return {
    group: tree,
    bulbs,
    bulbPhases,
    bulbBaseColors,
    starMesh,
    starHalo,
    treeLight,
    clickableOrnaments,
    ornamentGroups
  };
}

/* ----------------------------------------------------------
   Build REAL 3D Santa Claus, Ornate Sleigh & 4 Reindeer Team
   ---------------------------------------------------------- */
function buildSantaSleighTeam(materials) {
  const root = new THREE.Group();

  // --- Ornate Lacquered Sleigh ---
  const sleigh = new THREE.Group();

  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.6, 0.25);
  sideShape.quadraticCurveTo(-1.95, 1.05, -1.2, 1.48);
  sideShape.quadraticCurveTo(-0.9, 1.05, -0.3, 0.92);
  sideShape.lineTo(0.85, 0.85);
  sideShape.quadraticCurveTo(1.5, 0.9, 1.68, 1.38);
  sideShape.quadraticCurveTo(1.9, 0.55, 1.2, 0.25);
  sideShape.closePath();

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2
  });
  const leftSide = new THREE.Mesh(sideGeo, materials.sleighRed);
  leftSide.position.z = -0.82;
  sleigh.add(leftSide);
  const rightSide = new THREE.Mesh(sideGeo, materials.sleighRed);
  rightSide.position.z = 0.68;
  sleigh.add(rightSide);

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 1.45), materials.sleighRed);
  floorDeck.position.set(0, 0.34, 0);
  sleigh.add(floorDeck);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 1.32), materials.velvet);
  seat.position.set(-0.35, 0.66, 0);
  sleigh.add(seat);

  // Curled Brushed Champagne-Gold Runners
  [-0.78, 0.78].forEach((rz) => {
    const runnerPts = [
      new THREE.Vector3(-1.85, 0.08, rz),
      new THREE.Vector3(-1.4, -0.08, rz),
      new THREE.Vector3(1.25, -0.08, rz),
      new THREE.Vector3(1.9, 0.12, rz),
      new THREE.Vector3(2.15, 0.55, rz),
      new THREE.Vector3(1.92, 0.78, rz)
    ];
    const rTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runnerPts), 36, 0.055, 8, false),
      materials.gold
    );
    sleigh.add(rTube);

    [-0.9, 0.85].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8), materials.gold);
      strut.position.set(sx, 0.14, rz);
      sleigh.add(strut);
    });
  });

  // Overflowing velvet toy sack + stacked wrapped gifts
  const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), materials.heroPineA);
  sack.position.set(-1.12, 1.05, 0);
  sack.scale.set(0.95, 1.15, 1.1);
  sleigh.add(sack);

  const tinyGift1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), materials.gold);
  tinyGift1.position.set(-1.0, 1.65, 0.25);
  tinyGift1.rotation.set(0.2, 0.5, -0.15);
  sleigh.add(tinyGift1);

  const tinyGift2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), materials.burgundy);
  tinyGift2.position.set(-1.28, 1.55, -0.25);
  tinyGift2.rotation.set(-0.2, 0.2, 0.25);
  sleigh.add(tinyGift2);

  // Warm Front Sleigh Lantern
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), materials.warmBulb);
  lantern.position.set(1.76, 1.25, 0);
  sleigh.add(lantern);
  const sleighLight = new THREE.PointLight(0xffcb74, 16, 20, 1.4);
  sleighLight.position.set(2.2, 1.4, 0);
  sleigh.add(sleighLight);

  // --- Composite 3D Santa Claus Figure ---
  const santa = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.52, 0.92, 12), materials.velvet);
  torso.position.y = 0.46;
  santa.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.14, 12), materials.iron);
  belt.position.y = 0.42;
  santa.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), materials.gold);
  buckle.position.set(0.42, 0.42, 0);
  santa.add(buckle);
  const furTrim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 8, 16), materials.roofSnow);
  furTrim.rotation.x = Math.PI / 2;
  furTrim.position.y = 0.9;
  santa.add(furTrim);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), materials.skin);
  head.position.y = 1.18;
  santa.add(head);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), materials.roofSnow);
  beard.scale.set(0.95, 1.15, 1.05);
  beard.position.set(0.12, 1.02, 0);
  santa.add(beard);
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 8, 16), materials.roofSnow);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.36;
  santa.add(hatBrim);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 12), materials.velvet);
  hatCone.position.set(-0.14, 1.62, 0);
  hatCone.rotation.z = 0.45;
  santa.add(hatCone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), materials.roofSnow);
  pom.position.set(-0.34, 1.88, 0);
  santa.add(pom);

  // Waving right arm
  const wavingArm = new THREE.Group();
  wavingArm.position.set(0.08, 0.85, 0.38);
  const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), materials.velvet);
  armMesh.position.y = 0.24;
  wavingArm.add(armMesh);
  const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), materials.roofSnow);
  mitten.position.y = 0.54;
  wavingArm.add(mitten);
  santa.add(wavingArm);

  santa.position.set(-0.1, 0.72, 0);
  sleigh.add(santa);
  root.add(sleigh);

  // --- 4 Articulated 3D Reindeer ---
  const reindeerTeam = [];
  const deerOffsets = [
    { x: 3.9, z: -0.68, lead: false },
    { x: 3.9, z: 0.68, lead: false },
    { x: 6.5, z: -0.58, lead: false },
    { x: 6.5, z: 0.58, lead: true }
  ];

  deerOffsets.forEach((off, idx) => {
    const deer = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 8, 12), materials.reindeer);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.76;
    deer.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.58, 10), materials.reindeer);
    neck.position.set(0.45, 1.06, 0);
    neck.rotation.z = -0.35;
    deer.add(neck);

    const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.2), materials.reindeer);
    dHead.position.set(0.68, 1.32, 0);
    dHead.rotation.z = -0.15;
    deer.add(dHead);

    // Branching golden antlers
    [-0.08, 0.08].forEach((az) => {
      const antPts = [
        new THREE.Vector3(0.56, 1.42, az),
        new THREE.Vector3(0.48, 1.66, az * 2.1),
        new THREE.Vector3(0.62, 1.84, az * 2.6)
      ];
      deer.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(antPts), 12, 0.024, 6, false), materials.gold));
    });

    // Harness collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.036, 6, 12), materials.burgundy);
    collar.position.set(0.36, 0.9, 0);
    collar.rotation.y = Math.PI / 2;
    collar.rotation.x = 0.35;
    deer.add(collar);

    // Lead Rudolph glowing red nose
    if (off.lead) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff4c5b })
      );
      nose.position.set(0.88, 1.31, 0);
      deer.add(nose);
    }

    // 4 Articulated Legs
    const legs = [];
    [[0.36, -0.15], [0.36, 0.15], [-0.34, -0.15], [-0.34, 0.15]].forEach(([lx, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.62, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 0.56, 7), materials.darkWood);
      leg.position.y = -0.28;
      legPivot.add(leg);
      deer.add(legPivot);
      legs.push(legPivot);
    });

    deer.position.set(off.x, 0.12, off.z);
    deer.userData = { legs, baseY: 0.12, phase: idx * 0.95 };
    root.add(deer);
    reindeerTeam.push(deer);
  });

  // Curved Champagne-Gold Reins
  [-0.58, 0.58].forEach((rz) => {
    const reinPts = [
      new THREE.Vector3(1.5, 1.15, rz),
      new THREE.Vector3(2.9, 0.92, rz * 1.1),
      new THREE.Vector3(4.1, 1.02, rz),
      new THREE.Vector3(6.6, 1.02, rz)
    ];
    root.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(reinPts), 28, 0.018, 6, false),
        materials.gold
      )
    );
  });

  return { group: root, wavingArm, reindeerTeam, sleighLight };
}

/* ----------------------------------------------------------
   Build HERO Interactive 3D Burgundy Velvet Gift Box Pedestal
   ---------------------------------------------------------- */
function buildHeroGiftBox(materials) {
  const stage = new THREE.Group();

  // Snow-covered sculpted stone plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.85, 0.72, 32), materials.stone);
  plinth.position.y = 0.36;
  plinth.receiveShadow = true;
  stage.add(plinth);
  const plinthSnow = new THREE.Mesh(new THREE.CylinderGeometry(3.24, 3.26, 0.14, 32), materials.snow);
  plinthSnow.position.y = 0.74;
  plinthSnow.receiveShadow = true;
  stage.add(plinthSnow);

  const gift = new THREE.Group();
  gift.position.y = 0.82;

  // Hollow Burgundy Velvet Box Base (4 walls + interior gold lining)
  const size = 2.5;
  const h = 2.05;
  const wallT = 0.14;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(size, 0.16, size), materials.velvet);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  gift.add(floor);

  const innerGoldFloor = new THREE.Mesh(new THREE.BoxGeometry(size - wallT * 2.1, 0.08, size - wallT * 2.1), materials.gold);
  innerGoldFloor.position.y = 0.18;
  gift.add(innerGoldFloor);

  const wallGeoFB = new THREE.BoxGeometry(size, h, wallT);
  const wallGeoLR = new THREE.BoxGeometry(wallT, h, size);
  [
    { geo: wallGeoFB, x: 0, z: size / 2 - wallT / 2 },
    { geo: wallGeoFB, x: 0, z: -size / 2 + wallT / 2 },
    { geo: wallGeoLR, x: -size / 2 + wallT / 2, z: 0 },
    { geo: wallGeoLR, x: size / 2 - wallT / 2, z: 0 }
  ].forEach((w) => {
    const m = new THREE.Mesh(w.geo, materials.velvet);
    m.position.set(w.x, h / 2, w.z);
    m.castShadow = true;
    m.receiveShadow = true;
    gift.add(m);
  });

  // Animated sliding champagne-gold ribbons on box sides (untie & slide outward!)
  const ribbonsX = [];
  const ribbonsZ = [];
  const rMat = materials.goldRibbon;

  const rFront = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + 0.04, 0.06), rMat);
  rFront.position.set(0, h / 2, size / 2 + 0.03);
  gift.add(rFront);
  ribbonsZ.push({ mesh: rFront, dir: 1, baseZ: size / 2 + 0.03 });

  const rBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + 0.04, 0.06), rMat);
  rBack.position.set(0, h / 2, -size / 2 - 0.03);
  gift.add(rBack);
  ribbonsZ.push({ mesh: rBack, dir: -1, baseZ: -size / 2 - 0.03 });

  const rLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.04, 0.38), rMat);
  rLeft.position.set(-size / 2 - 0.03, h / 2, 0);
  gift.add(rLeft);
  ribbonsX.push({ mesh: rLeft, dir: -1, baseX: -size / 2 - 0.03 });

  const rRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.04, 0.38), rMat);
  rRight.position.set(size / 2 + 0.03, h / 2, 0);
  gift.add(rRight);
  ribbonsX.push({ mesh: rRight, dir: 1, baseX: size / 2 + 0.03 });

  // Hinged Velvet Lid
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h, -size / 2);

  const lidTop = new THREE.Mesh(new THREE.BoxGeometry(size + 0.24, 0.42, size + 0.24), materials.velvet);
  lidTop.position.set(0, 0.16, size / 2);
  lidTop.castShadow = true;
  lidTop.receiveShadow = true;
  lidPivot.add(lidTop);

  // Cross ribbons atop lid
  const lidRibA = new THREE.Mesh(new THREE.BoxGeometry(size + 0.28, 0.46, 0.38), rMat);
  lidRibA.position.set(0, 0.16, size / 2);
  lidPivot.add(lidRibA);
  const lidRibB = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, size + 0.28), rMat);
  lidRibB.position.set(0, 0.16, size / 2);
  lidPivot.add(lidRibB);

  // Sculpted Satin Bow atop Lid
  const bow = new THREE.Group();
  bow.position.set(0, 0.42, size / 2);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const loopPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle) * 0.48, 0.56, Math.sin(angle) * 0.48),
      new THREE.Vector3(Math.cos(angle) * 0.85, 0.16, Math.sin(angle) * 0.85),
      new THREE.Vector3(0, 0, 0)
    ];
    const loop = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts), 24, 0.085, 8, false),
      rMat
    );
    loop.scale.set(1, 0.85, 0.72);
    loop.castShadow = true;
    bow.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), rMat);
  knot.scale.set(1, 0.82, 1);
  knot.position.y = 0.12;
  bow.add(knot);
  lidPivot.add(bow);

  gift.add(lidPivot);

  // Interior Warm Golden Light & Soft Volumetric God-Rays
  const innerLight = new THREE.PointLight(0xffd27a, 0, 14, 1.4);
  innerLight.position.set(0, 1.4, 0);
  gift.add(innerLight);

  const rayMat = new THREE.MeshBasicMaterial({
    map: createSoftParticleTexture('rgba(255,226,150,0.85)', 'rgba(255,190,90,0.25)'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const rayA = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.2), rayMat);
  rayA.position.y = 3.8;
  gift.add(rayA);
  const rayB = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.2), rayMat);
  rayB.position.y = 3.8;
  rayB.rotation.y = Math.PI / 2;
  gift.add(rayB);

  // Floating Golden Spark Particles inside & rising out when opened
  const sparkCount = 90;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 1.8;
    sparkPos[i * 3 + 1] = 0.4 + Math.random() * 1.2;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
    sparkVel[i * 3] = (Math.random() - 0.5) * 0.45;
    sparkVel[i * 3 + 1] = 0.9 + Math.random() * 1.8;
    sparkVel[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparksMat = new THREE.PointsMaterial({
    map: createSoftParticleTexture('rgba(255,244,195,1)', 'rgba(255,198,90,0.45)'),
    size: 0.28,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sparks = new THREE.Points(sparkGeo, sparksMat);
  gift.add(sparks);

  // Dedicated hit proxy covering box & lid for effortless raycasting
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 2.9, 3.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.4;
  hitProxy.userData.isHeroGift = true;
  gift.add(hitProxy);

  stage.add(gift);
  return {
    stage,
    gift,
    lidPivot,
    bow,
    ribbonsX,
    ribbonsZ,
    innerLight,
    rayMat,
    sparks,
    sparksMat,
    sparkVel,
    hitProxy
  };
}

/* ----------------------------------------------------------
   MAIN ENGINE INITIALIZATION
   ---------------------------------------------------------- */
function initWonderland3D() {
  const container = document.getElementById('webgl-stage');
  if (!container) return;

  const isSoftwareGl = detectSoftwareGl();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false
    });
  } catch {
    document.body.classList.add('webgl-fallback');
    window.Wonderland3D = { isAvailable: () => false };
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1c3e');
  scene.fog = new THREE.FogExp2('#0f234a', 0.0115);

  // Studio environment reflections (gold, glass ornaments, lacquered sleigh!)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.2, 220);
  camera.position.set(0, 6.2, 22);

  /* --- Shared PBR Material Library --- */
  const snowTex = createSnowTextures(maxAniso);
  const velvetTex = createVelvetTexture(maxAniso);
  const woodTex = createWoodTexture(maxAniso);
  const windowTex = createWindowGlowTexture();

  const materials = {
    snow: new THREE.MeshStandardMaterial({
      color: 0xdce6f5,
      map: snowTex.map,
      bumpMap: snowTex.bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
      metalness: 0.04
    }),
    roofSnow: new THREE.MeshStandardMaterial({
      color: 0xeaf0f8,
      roughness: 0.82,
      metalness: 0.03
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0x3b414c,
      roughness: 0.92,
      metalness: 0.06
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x614433,
      map: woodTex,
      roughness: 0.86,
      metalness: 0.04
    }),
    darkWood: new THREE.MeshStandardMaterial({
      color: 0x2e1e15,
      roughness: 0.9,
      metalness: 0.04
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.45,
      metalness: 0.85
    }),
    pine: new THREE.MeshStandardMaterial({
      color: 0x0f3b2c,
      roughness: 0.86,
      metalness: 0.03
    }),
    heroPineA: new THREE.MeshStandardMaterial({
      color: 0x0d3d2e,
      roughness: 0.78,
      metalness: 0.04
    }),
    heroPineB: new THREE.MeshStandardMaterial({
      color: 0x15523e,
      roughness: 0.74,
      metalness: 0.05
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xdfc084,
      metalness: 0.94,
      roughness: 0.2,
      anisotropy: 0.6
    }),
    goldRibbon: new THREE.MeshPhysicalMaterial({
      color: 0xf0cc7a,
      metalness: 0.86,
      roughness: 0.18,
      clearcoat: 0.75,
      anisotropy: 0.8
    }),
    starGold: new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffc652,
      emissiveIntensity: 1.5,
      metalness: 0.85,
      roughness: 0.2
    }),
    burgundy: new THREE.MeshStandardMaterial({
      color: 0x781f36,
      roughness: 0.55,
      metalness: 0.1
    }),
    velvet: new THREE.MeshPhysicalMaterial({
      color: 0x7a162f,
      map: velvetTex,
      roughness: 0.72,
      metalness: 0.04,
      sheen: 1.0,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color('#e85a7c')
    }),
    sleighRed: new THREE.MeshPhysicalMaterial({
      color: 0x801832,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    }),
    reindeer: new THREE.MeshStandardMaterial({
      color: 0x8c613e,
      roughness: 0.82,
      metalness: 0.04
    }),
    skin: new THREE.MeshStandardMaterial({
      color: 0xf2d2bc,
      roughness: 0.65,
      metalness: 0.02
    }),
    warmBulb: new THREE.MeshBasicMaterial({ color: 0xffe5a8 })
  };

  /* --- Bright Joyful Festive Lighting Rig --- */
  const hemi = new THREE.HemisphereLight(0x6398f0, 0x1b4536, 1.25);
  scene.add(hemi);

  const moonKey = new THREE.DirectionalLight(0xcbe2ff, 1.75);
  moonKey.position.set(18, 28, 16);
  moonKey.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.near = 2;
    moonKey.shadow.camera.far = 75;
    moonKey.shadow.camera.left = -22;
    moonKey.shadow.camera.right = 22;
    moonKey.shadow.camera.top = 22;
    moonKey.shadow.camera.bottom = -22;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.025;
  }
  scene.add(moonKey);

  const rimLight = new THREE.DirectionalLight(0xffd782, 0.85);
  rimLight.position.set(-16, 14, -22);
  scene.add(rimLight);

  /* --- Midnight Navy Sky Dome + Aurora Veil --- */
  const skyUniforms = { uTime: { value: 0 }, uNewYear: { value: 0 } };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(125, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform float uTime;
        uniform float uNewYear;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 horizon = mix(vec3(0.095, 0.19, 0.38), vec3(0.18, 0.11, 0.28), uNewYear);
          vec3 mid = vec3(0.045, 0.095, 0.24);
          vec3 zenith = vec3(0.022, 0.045, 0.13);
          vec3 col = mix(horizon, mid, smoothstep(0.42, 0.72, h));
          col = mix(col, zenith, smoothstep(0.68, 1.0, h));

          // Joyful colorful boreal aurora ribbons (emerald, sky cyan, berry pink & gold)
          float band = exp(-pow((dir.y - 0.34) * 4.4, 2.0));
          float wave = sin(dir.x * 5.0 + uTime * 0.22) * 0.5 + 0.5;
          float wave2 = sin(dir.x * 8.5 - uTime * 0.16 + dir.z * 3.0) * 0.5 + 0.5;
          vec3 auroraA = mix(vec3(0.08, 0.62, 0.45), vec3(0.24, 0.58, 0.92), wave2);
          vec3 auroraB = mix(vec3(0.88, 0.26, 0.52), vec3(0.95, 0.72, 0.28), wave);
          vec3 aurora = mix(auroraA, auroraB, smoothstep(0.3, 0.85, wave2));
          col += aurora * band * (0.45 + 0.55 * wave) * 0.24;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  scene.add(skyDome);

  /* --- Crisp Starfield --- */
  const starCount = IS_MOBILE ? 600 : 1200;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    const rad = 82 + Math.random() * 24;
    starPositions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = rad * Math.cos(phi) + 4;
    starPositions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starPoints = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture('rgba(255,250,235,1)', 'rgba(205,220,255,0.4)'),
      size: 0.72,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    })
  );
  scene.add(starPoints);

  /* --- Distant Illuminated Full Moon --- */
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xf7eed8 })
  );
  moonMesh.position.set(22, 26, -68);
  scene.add(moonMesh);

  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftParticleTexture('rgba(255,245,220,0.68)', 'rgba(170,205,255,0.2)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  moonHalo.position.copy(moonMesh.position);
  moonHalo.scale.setScalar(26);
  scene.add(moonHalo);

  /* --- Closing Bethlehem Sky Star --- */
  const northStar = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftParticleTexture('rgba(255,248,215,1)', 'rgba(255,212,112,0.42)'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  northStar.position.set(0, 18.5, -24);
  northStar.scale.setScalar(16);
  scene.add(northStar);

  /* --- Rolling Snow Terrain --- */
  const terrainGeo = new THREE.PlaneGeometry(110, 110, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, groundHeightAt(tPos.getX(i), tPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, materials.snow);
  terrain.receiveShadow = true;
  scene.add(terrain);

  /* --- Grand Centerpiece Christmas Tree --- */
  const grandTree = buildGrandTree(materials, isSoftwareGl);
  grandTree.group.position.set(0, groundHeightAt(0, 0), 0);
  scene.add(grandTree.group);

  /* --- Cozy Alpine Village Cottages --- */
  const cottages = [];
  const smokeSystems = [];
  const cottageDefs = [
    { x: -9.6, z: -4.2, rot: 0.42, s: 1.15 },
    { x: 9.8, z: -4.8, rot: -0.48, s: 1.1 },
    { x: -15.2, z: -12.8, rot: 0.25, s: 1.25 },
    { x: 14.8, z: -12.2, rot: -0.3, s: 1.22 },
    { x: -5.4, z: -14.8, rot: 0.14, s: 0.96 },
    { x: 5.8, z: -15.2, rot: -0.18, s: 1.0 }
  ];
  const smokeTex = createSoftParticleTexture('rgba(210,220,235,0.28)', 'rgba(180,195,215,0.08)');
  cottageDefs.forEach((cd) => {
    const c = buildCottage(materials, windowTex, cd.s);
    const y = groundHeightAt(cd.x, cd.z);
    c.position.set(cd.x, y, cd.z);
    c.rotation.y = cd.rot;
    scene.add(c);
    cottages.push(c);

    // Subtle rising chimney smoke particles
    const cnt = 10;
    const pArr = new Float32Array(cnt * 3);
    const phases = [];
    for (let i = 0; i < cnt; i++) phases.push(Math.random());
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const pMesh = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ map: smokeTex, size: 1.45, transparent: true, opacity: 0.42, depthWrite: false })
    );
    const topLocal = c.userData.chimneyTop.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), cd.rot);
    pMesh.position.set(cd.x + topLocal.x, y + topLocal.y, cd.z + topLocal.z);
    scene.add(pMesh);
    smokeSystems.push({ mesh: pMesh, phases });
  });

  /* --- Village Lamp Posts & Hanging Warm Catenary Light Strings --- */
  const lampPositions = [
    [-5.8, 3.8],
    [5.8, 3.8],
    [-6.6, -2.2],
    [6.6, -2.2],
    [-3.8, 12.2],
    [3.8, 12.2]
  ];
  const lamps = [];
  lampPositions.forEach(([lx, lz]) => {
    const lp = buildLampPost(materials);
    lp.position.set(lx, groundHeightAt(lx, lz), lz);
    scene.add(lp);
    lamps.push(lp);
  });

  const stringPairs = [
    [0, 2],
    [1, 3],
    [2, 3],
    [0, 4],
    [1, 5]
  ];
  const stringBulbPositions = [];
  stringPairs.forEach(([aIdx, bIdx]) => {
    const a = lamps[aIdx].position.clone().add(new THREE.Vector3(0, 3.4, 0));
    const b = lamps[bIdx].position.clone().add(new THREE.Vector3(0, 3.4, 0));
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.018, 5, false), materials.iron));
    for (let i = 1; i <= 7; i++) {
      stringBulbPositions.push(curve.getPoint(i / 8));
    }
  });
  const festoonInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd98a }),
    stringBulbPositions.length
  );
  stringBulbPositions.forEach((p, idx) => {
    _dummy.position.copy(p);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    festoonInst.setMatrixAt(idx, _dummy.matrix);
  });
  festoonInst.instanceMatrix.needsUpdate = true;
  festoonInst.computeBoundingSphere();
  scene.add(festoonInst);

  /* --- Lush Snow-Covered Pine Forest Perimeter --- */
  const forestDefs = [
    [-19, 2, 7.8], [-15, -3, 6.2], [-22, -7, 9.2], [-18, -19, 9.8], [-11, -21, 8.6],
    [-4, -22, 9.4], [3, -23, 8.8], [10, -21, 9.5], [17, -19, 9.2], [22, -10, 8.8],
    [16, -2, 6.8], [20, 4, 8.2], [-13, 10, 6.4], [13, 11, 6.8], [-11, 18, 7.2],
    [11, 18, 7.0], [-18, 16, 8.5], [18, 16, 8.5], [-8, -11, 5.2], [8.5, -10.5, 5.6],
    [-25, -18, 10.5], [25, -18, 10.8], [0, -29, 12.2], [-14, -29, 11.4], [15, -29, 11.8],
    [-26, 2, 9.6], [26, 2, 9.6]
  ];
  forestDefs.forEach(([fx, fz, fh], idx) => {
    const p = buildPineTree(materials, fh, ((idx % 5) - 2) * 0.02);
    p.position.set(fx, groundHeightAt(fx, fz) - 0.15, fz);
    p.rotation.y = idx * 1.1;
    scene.add(p);
  });

  /* --- Real 3D Santa Claus Sleigh & Reindeer Team --- */
  const santaTeam = buildSantaSleighTeam(materials);
  santaTeam.group.position.set(-34, 13.5, -6);
  santaTeam.group.scale.setScalar(0.92);
  scene.add(santaTeam.group);

  // Glowing 3D stardust trail behind Santa's sleigh
  const trailCount = 75;
  const trailPos = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailPoints = new THREE.Points(
    trailGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture('rgba(255,235,168,1)', 'rgba(255,190,85,0.45)'),
      size: 0.45,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(trailPoints);
  let trailHead = 0;

  /* --- Foreground Studio Interactive 3D Burgundy Velvet Gift Box --- */
  const heroGift = buildHeroGiftBox(materials);
  heroGift.stage.position.set(0, groundHeightAt(0, 22), 22);
  scene.add(heroGift.stage);

  /* --- Natural Multi-Depth 3D Falling Snowfall --- */
  const snowCount = IS_MOBILE ? 680 : 1280;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowDrifts = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 68;
    snowPositions[i * 3 + 1] = Math.random() * 34;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 68 + 8;
    snowSpeeds[i] = 0.7 + Math.random() * 1.45;
    snowDrifts[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMesh = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture('rgba(255,255,255,0.95)', 'rgba(220,235,255,0.38)'),
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    })
  );
  scene.add(snowMesh);

  /* --- Subtle Floating Golden Atmospheric Dust / Bokeh --- */
  const dustCount = IS_MOBILE ? 75 : 140;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 44;
    dustPositions[i * 3 + 1] = 1 + Math.random() * 18;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 44 + 6;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMesh = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture('rgba(255,230,155,0.9)', 'rgba(255,190,80,0.22)'),
      size: 0.34,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(dustMesh);

  /* --- Real 3D New Year 2027 Fireworks Engine + Village Flash Lights --- */
  const fwRockets = [];
  const fwBursts = [];
  const fwLightPool = [
    new THREE.PointLight(0xffd978, 0, 58, 1.4),
    new THREE.PointLight(0xd13c62, 0, 52, 1.4),
    new THREE.PointLight(0xfff0c8, 0, 55, 1.4)
  ];
  fwLightPool.forEach((l) => {
    l.position.set(0, 18, -12);
    scene.add(l);
  });
  let fwLightIdx = 0;
  const fwSparkTex = createSoftParticleTexture('rgba(255,252,235,1)', 'rgba(255,215,130,0.4)');
  const fwColors = [
    [0xffd166, 0xfff3b0], // Golden Willow
    [0xff3b64, 0x4cc9f0], // Berry & Sky Peony
    [0x2ee59d, 0xffd166], // Emerald & Gold Chrysanthemum
    [0xff75a0, 0xffffff]  // Rosy Pink & Snow Crackle Ring
  ];

  let onFireworkPop = null;

  function explodeFirework(pos, colorPair, style) {
    const count = IS_MOBILE ? 95 : 165;
    const pArr = new Float32Array(count * 3);
    const vArr = new Float32Array(count * 3);
    const cArr = new Float32Array(count * 3);
    const cA = new THREE.Color(colorPair[0]);
    const cB = new THREE.Color(colorPair[1]);

    for (let i = 0; i < count; i++) {
      pArr[i * 3] = pos.x;
      pArr[i * 3 + 1] = pos.y;
      pArr[i * 3 + 2] = pos.z;

      let vx, vy, vz;
      if (style === 3) {
        // Horizontal ring halo
        const a = (i / count) * Math.PI * 2;
        const speed = 7 + Math.random() * 2.2;
        vx = Math.cos(a) * speed;
        vy = (Math.random() - 0.5) * 1.4;
        vz = Math.sin(a) * speed * 0.65;
      } else {
        // Spherical burst
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (style === 0 ? 5.2 : 6.8) + Math.random() * 4.2;
        vx = Math.sin(phi) * Math.cos(theta) * speed;
        vy = Math.cos(phi) * speed;
        vz = Math.sin(phi) * Math.sin(theta) * speed;
      }
      vArr[i * 3] = vx;
      vArr[i * 3 + 1] = vy;
      vArr[i * 3 + 2] = vz;

      const mix = i % 2 === 0 ? cA : cB;
      cArr[i * 3] = mix.r;
      cArr[i * 3 + 1] = mix.g;
      cArr[i * 3 + 2] = mix.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    const mat = new THREE.PointsMaterial({
      map: fwSparkTex,
      size: style === 0 ? 0.55 : 0.62,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    fwBursts.push({
      points,
      geo,
      mat,
      vel: vArr,
      age: 0,
      life: style === 0 ? 2.6 : 1.95,
      gravity: style === 0 ? 2.9 : 2.1
    });

    // Dynamic village reflection flash!
    const fl = fwLightPool[fwLightIdx % fwLightPool.length];
    fwLightIdx += 1;
    fl.position.copy(pos);
    fl.color.copy(cA);
    fl.intensity = 95;

    if (onFireworkPop) onFireworkPop();
  }

  function launchFirework(x, targetY, z = -12) {
    const startY = 2;
    const style = Math.floor(Math.random() * fwColors.length);
    const colorPair = fwColors[style];
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: colorPair[0] })
    );
    shell.position.set(x, startY, z);
    scene.add(shell);
    fwRockets.push({
      mesh: shell,
      targetY,
      speed: 14 + Math.random() * 5,
      colorPair,
      style
    });
  }

  function launchFireworkFinale() {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const x = (Math.random() - 0.5) * 28;
        const y = 13 + Math.random() * 9;
        const z = -6 - Math.random() * 14;
        launchFirework(x, y, z);
      }, i * 260);
    }
  }

  /* ----------------------------------------------------------
     SCENE CHOREOGRAPHY & CAMERA PRESETS
     ---------------------------------------------------------- */
  let activeScene = 'opening';
  let santaFlyProgress = 0;
  let santaFlyActive = false;
  let giftOpenTarget = 0; // 0 = closed, 1 = open
  let giftOpenAmount = 0;
  let dimChristmasFactor = 0; // 0 = full Christmas glow, 1 = dimmed New Year twilight
  let fwAutoTimer = 0;

  let pointerNdcX = 0;
  let pointerNdcY = 0;

  const SCENE_CAMERAS = {
    opening: { pos: [0, 5.4, 17.5], look: [0, 4.2, -2], fog: 0.0175 },
    santa: { pos: [-3.5, 8.2, 16.5], look: [0, 11.2, -6], fog: 0.014 },
    gift: { pos: [0.35, 3.85, 29.4], look: [0, 1.95, 22], fog: 0.018 },
    greeting: { pos: [-6.2, 5.6, 15.8], look: [0, 4.3, -2.5], fog: 0.019 },
    letter: { pos: [6.8, 4.8, 13.8], look: [-1.5, 3.8, -3.5], fog: 0.022 },
    ornaments: { pos: [2.2, 4.7, 10.6], look: [0.3, 4.6, 0], fog: 0.016 },
    photos: { pos: [-9.2, 5.2, 17.2], look: [0, 3.8, -4.5], fog: 0.024 },
    videos: { pos: [0, 6.4, 21.5], look: [0, 4.2, -6], fog: 0.028 },
    wishes: { pos: [0, 4.8, 14.2], look: [0, 4.8, -1.5], fog: 0.019 },
    transition: { pos: [0, 5.6, 18.0], look: [0, 15.5, -14], fog: 0.013 },
    fireworks: { pos: [0, 5.2, 19.5], look: [0, 13.2, -14], fog: 0.011 },
    newyear: { pos: [0, 7.2, 22.5], look: [0, 9.2, -12], fog: 0.012 },
    closing: { pos: [0, 6.8, 22.8], look: [0, 6.2, -6], fog: 0.014 }
  };

  // Start camera slightly farther back for a cinematic push-in on initial load!
  camera.position.set(0, 7.4, 25.5);

  /* --- Raycasting for 3D Ornaments & Hero Gift Box --- */
  let hoveredOrnament = null;
  let lastRaycastTs = 0;
  let onOrnamentClick = null;
  let onGiftClick = null;
  let onOrnamentHover = null;

  function updatePointer(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    pointerNdcX = _pointer.x;
    pointerNdcY = _pointer.y;
  }

  function handleHoverRaycast() {
    if (activeScene !== 'ornaments' && activeScene !== 'gift' && activeScene !== 'opening') {
      if (hoveredOrnament) {
        hoveredOrnament.userData.hovered = false;
        hoveredOrnament = null;
        if (onOrnamentHover) onOrnamentHover(-1);
        document.body.style.cursor = '';
      }
      return;
    }

    _raycaster.setFromCamera(_pointer, camera);

    if (activeScene === 'gift') {
      const hitGift = _raycaster.intersectObject(heroGift.hitProxy, false);
      document.body.style.cursor = hitGift.length > 0 ? 'pointer' : '';
      return;
    }

    const hits = _raycaster.intersectObjects(grandTree.clickableOrnaments, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.ornamentIndex;
      const grp = grandTree.ornamentGroups[idx];
      if (grp && hoveredOrnament !== grp) {
        if (hoveredOrnament) hoveredOrnament.userData.hovered = false;
        hoveredOrnament = grp;
        grp.userData.hovered = true;
        if (onOrnamentHover) onOrnamentHover(idx);
      }
      document.body.style.cursor = 'pointer';
    } else if (hoveredOrnament) {
      hoveredOrnament.userData.hovered = false;
      hoveredOrnament = null;
      if (onOrnamentHover) onOrnamentHover(-1);
      document.body.style.cursor = '';
    }
  }

  window.addEventListener('pointermove', (e) => {
    updatePointer(e.clientX, e.clientY);
    const now = performance.now();
    if (now - lastRaycastTs > 50) {
      lastRaycastTs = now;
      handleHoverRaycast();
    }
  });

  // Listen on window for 3D canvas clicks while skipping interactive DOM elements
  window.addEventListener('click', (e) => {
    if (e.target.closest('button, a, input, video, [role="dialog"], .music-player, .site-header, .exhibition-card, .glass-modal-open')) {
      return;
    }
    updatePointer(e.clientX, e.clientY);
    _raycaster.setFromCamera(_pointer, camera);

    if (activeScene === 'gift') {
      if (_raycaster.intersectObject(heroGift.hitProxy, false).length > 0) {
        if (onGiftClick) onGiftClick();
        return;
      }
    }

    if (activeScene === 'ornaments' || activeScene === 'opening') {
      const hits = _raycaster.intersectObjects(grandTree.clickableOrnaments, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.ornamentIndex;
        if (typeof idx === 'number' && onOrnamentClick) {
          onOrnamentClick(idx);
          return;
        }
      }
    }

    if (activeScene === 'fireworks') {
      const x = _pointer.x * 19;
      const y = 10 + (_pointer.y * 0.5 + 0.5) * 11;
      launchFirework(x, y, -8 - Math.random() * 10);
    }
  });

  /* --- WebGL Context Safety --- */
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.body.classList.add('webgl-fallback');
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    document.body.classList.remove('webgl-fallback');
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2));
  });

  /* --- Pre-compile shaders on real GPU --- */
  if (!isSoftwareGl && typeof renderer.compile === 'function') {
    renderer.compile(scene, camera);
  }

  /* ----------------------------------------------------------
     Software WebGL-safe animation loop (afterDraw pacing)
     ---------------------------------------------------------- */
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  const currentLook = new THREE.Vector3(0, 4.2, -2);

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 90);
    }
  }

  function tick() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += REDUCED_MOTION ? dt * 0.25 : dt;

    skyUniforms.uTime.value = elapsed;
    const targetNY = activeScene === 'fireworks' || activeScene === 'newyear' ? 1 : activeScene === 'transition' ? 0.55 : 0;
    skyUniforms.uNewYear.value = THREE.MathUtils.damp(skyUniforms.uNewYear.value, targetNY, 1.4, dt);

    const targetDim = activeScene === 'transition' || activeScene === 'fireworks' ? 0.55 : activeScene === 'videos' ? 0.45 : 0;
    dimChristmasFactor = THREE.MathUtils.damp(dimChristmasFactor, targetDim, 1.6, dt);

    // 1. Cinematic Camera Damping + gentle pointer parallax
    const preset = SCENE_CAMERAS[activeScene] || SCENE_CAMERAS.opening;
    const px = REDUCED_MOTION ? 0 : pointerNdcX * (activeScene === 'gift' ? 0.65 : activeScene === 'ornaments' ? 1.85 : 1.1);
    const py = REDUCED_MOTION ? 0 : pointerNdcY * (activeScene === 'gift' ? 0.35 : 0.65);

    _targetPos.set(preset.pos[0] + px, preset.pos[1] + py, preset.pos[2]);
    _targetLook.set(preset.look[0] + px * 0.22, preset.look[1] + py * 0.12, preset.look[2]);

    // Gentle living drift on opening / closing vistas
    if (!REDUCED_MOTION && (activeScene === 'opening' || activeScene === 'closing')) {
      _targetPos.x += Math.sin(elapsed * 0.22) * 0.9;
      _targetPos.y += Math.sin(elapsed * 0.3) * 0.2;
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 2.2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 2.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 2.2, dt);

    currentLook.x = THREE.MathUtils.damp(currentLook.x, _targetLook.x, 2.6, dt);
    currentLook.y = THREE.MathUtils.damp(currentLook.y, _targetLook.y, 2.6, dt);
    currentLook.z = THREE.MathUtils.damp(currentLook.z, _targetLook.z, 2.6, dt);
    camera.lookAt(currentLook);

    scene.fog.density = THREE.MathUtils.damp(scene.fog.density, preset.fog, 1.8, dt);

    // 2. Twinkling Tree Bulbs + Radiant Bethlehem Star
    const twinkleDim = 1 - dimChristmasFactor * 0.52;
    for (let i = 0; i < grandTree.bulbPhases.length; i++) {
      const pulse = 0.62 + 0.38 * Math.sin(elapsed * 2.2 + grandTree.bulbPhases[i]);
      _color.copy(grandTree.bulbBaseColors[i]).multiplyScalar(pulse * twinkleDim);
      grandTree.bulbs.setColorAt(i, _color);
    }
    if (grandTree.bulbs.instanceColor) grandTree.bulbs.instanceColor.needsUpdate = true;

    grandTree.treeLight.intensity = (22 + Math.sin(elapsed * 1.9) * 2.6) * twinkleDim;
    grandTree.starMesh.rotation.y = elapsed * 0.28;
    grandTree.starHalo.scale.setScalar((4.4 + Math.sin(elapsed * 2.1) * 0.4) * (1 - dimChristmasFactor * 0.25));

    // Closing radiant sky star
    const targetStarOp = activeScene === 'closing' ? 0.92 : activeScene === 'newyear' ? 0.4 : 0.0;
    northStar.material.opacity = THREE.MathUtils.damp(northStar.material.opacity, targetStarOp, 1.8, dt);

    // Dim cottage windows during transition / video screening
    cottages.forEach((c) => {
      c.userData.windowMat.emissiveIntensity = 1.8 * (1 - dimChristmasFactor * 0.65);
      c.userData.glowPool.material.opacity = 1 - dimChristmasFactor * 0.6;
    });

    // Chimney smoke wisps
    smokeSystems.forEach((sys) => {
      const arr = sys.mesh.geometry.attributes.position.array;
      for (let i = 0; i < sys.phases.length; i++) {
        sys.phases[i] = (sys.phases[i] + dt * 0.16) % 1;
        const p = sys.phases[i];
        arr[i * 3] = Math.sin(elapsed * 0.9 + i) * 0.35 * p + p * 0.95;
        arr[i * 3 + 1] = p * 3.8;
        arr[i * 3 + 2] = Math.cos(elapsed * 0.7 + i) * 0.25 * p;
      }
      sys.mesh.geometry.attributes.position.needsUpdate = true;
    });

    // 3. Interactive Hero Ornaments swinging gently & glowing on hover/discover
    grandTree.ornamentGroups.forEach((grp) => {
      const u = grp.userData;
      const swayAmp = u.hovered ? 0.18 : 0.055;
      grp.rotation.z = Math.sin(elapsed * (u.hovered ? 3.2 : 1.3) + u.basePhase) * swayAmp;
      grp.rotation.x = Math.cos(elapsed * 1.1 + u.basePhase) * swayAmp * 0.55;

      const desiredScale = u.hovered ? 1.24 : activeScene === 'ornaments' ? 1.08 : 1.0;
      const ns = THREE.MathUtils.damp(u.sphere.scale.x, desiredScale, 8, dt);
      u.sphere.scale.setScalar(ns);

      const desiredEmissive = u.hovered ? 1.25 : u.discovered ? 0.85 : activeScene === 'ornaments' ? 0.55 : 0.32;
      u.orbMat.emissiveIntensity = THREE.MathUtils.damp(u.orbMat.emissiveIntensity, desiredEmissive, 6, dt);
      u.glowSprite.material.opacity = THREE.MathUtils.damp(
        u.glowSprite.material.opacity,
        u.hovered ? 0.95 : activeScene === 'ornaments' ? 0.58 : 0.22,
        5,
        dt
      );
    });

    // 4. Santa Sleigh & Galloping Reindeer Flight
    if (santaFlyActive) {
      santaFlyProgress += dt * 0.14;
      if (santaFlyProgress > 1) {
        santaFlyActive = false;
        santaFlyProgress = 0;
      }
      const p = santaFlyProgress;
      const sx = -26 + p * 52;
      const sy = 10.6 + Math.sin(p * Math.PI) * 3.8 + Math.sin(elapsed * 2.4) * 0.25;
      const sz = -4.5 + Math.sin(p * Math.PI * 2) * 3.2;
      santaTeam.group.position.set(sx, sy, sz);
      santaTeam.group.rotation.y = -0.18 + Math.cos(p * Math.PI) * 0.14;
      santaTeam.group.rotation.z = Math.cos(p * Math.PI) * 0.08;
    } else if (activeScene === 'opening' || activeScene === 'santa') {
      const loopT = (elapsed * 0.075) % 1;
      const sx = -28 + loopT * 56;
      const sy = (activeScene === 'santa' ? 11.4 : 14.2) + Math.sin(loopT * Math.PI) * 3.1;
      const sz = activeScene === 'santa' ? -5.5 : -10.5;
      santaTeam.group.position.set(sx, sy, sz);
      santaTeam.group.rotation.y = -0.12;
      santaTeam.group.rotation.z = Math.cos(loopT * Math.PI) * 0.06;
    } else {
      // Gentle high-orbit silhouette in background sky
      const loopT = (elapsed * 0.04) % 1;
      santaTeam.group.position.set(-34 + loopT * 68, 19 + Math.sin(loopT * Math.PI) * 3, -18);
      santaTeam.group.rotation.y = 0;
    }

    santaTeam.wavingArm.rotation.z = Math.sin(elapsed * 5.0) * 0.38 + 0.15;
    santaTeam.reindeerTeam.forEach((deer) => {
      const ph = elapsed * 6.5 + deer.userData.phase;
      deer.position.y = deer.userData.baseY + Math.sin(ph) * 0.16;
      deer.rotation.z = Math.cos(ph) * 0.06;
      deer.userData.legs.forEach((leg, lIdx) => {
        leg.rotation.z = Math.sin(ph + (lIdx < 2 ? 0 : Math.PI)) * 0.52;
      });
    });

    // Record golden stardust trail behind sleigh runners
    const tArr = trailPoints.geometry.attributes.position.array;
    tArr[trailHead * 3] = santaTeam.group.position.x - 1.4 + (Math.random() - 0.5) * 0.5;
    tArr[trailHead * 3 + 1] = santaTeam.group.position.y + 0.2 + (Math.random() - 0.5) * 0.4;
    tArr[trailHead * 3 + 2] = santaTeam.group.position.z + (Math.random() - 0.5) * 0.5;
    trailHead = (trailHead + 1) % trailCount;
    trailPoints.geometry.attributes.position.needsUpdate = true;

    // 5. Interactive 3D Burgundy Velvet Gift Box Animation
    giftOpenAmount = THREE.MathUtils.damp(giftOpenAmount, giftOpenTarget, 3.2, dt);
    const ribSlide = Math.min(1, giftOpenAmount * 1.85);
    heroGift.ribbonsX.forEach((r) => {
      r.mesh.position.x = r.baseX + r.dir * ribSlide * 0.72;
      r.mesh.material.opacity = 1;
    });
    heroGift.ribbonsZ.forEach((r) => {
      r.mesh.position.z = r.baseZ + r.dir * ribSlide * 0.72;
    });
    // Lid smoothly hinges back & lifts slightly after ribbon loosens
    const lidProg = Math.max(0, (giftOpenAmount - 0.16) / 0.84);
    heroGift.lidPivot.rotation.x = -lidProg * 1.92;
    heroGift.lidPivot.position.y = 2.05 + lidProg * 0.35;
    heroGift.bow.rotation.y = lidProg * 0.42;
    heroGift.bow.position.y = 0.42 + lidProg * 0.24;

    heroGift.innerLight.intensity = lidProg * 42;
    heroGift.rayMat.opacity = lidProg * 0.48;
    heroGift.sparksMat.opacity = lidProg * 0.92;

    if (lidProg > 0.05) {
      const spArr = heroGift.sparks.geometry.attributes.position.array;
      for (let i = 0; i < spArr.length / 3; i++) {
        spArr[i * 3] += heroGift.sparkVel[i * 3] * dt;
        spArr[i * 3 + 1] += heroGift.sparkVel[i * 3 + 1] * dt;
        spArr[i * 3 + 2] += heroGift.sparkVel[i * 3 + 2] * dt;
        if (spArr[i * 3 + 1] > 6.5) {
          spArr[i * 3] = (Math.random() - 0.5) * 1.6;
          spArr[i * 3 + 1] = 0.65;
          spArr[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
        }
      }
      heroGift.sparks.geometry.attributes.position.needsUpdate = true;
    }

    // Subtle heroic idle rotation on gift stage
    heroGift.gift.rotation.y = Math.sin(elapsed * 0.35) * 0.26 - 0.2;

    // 6. Natural Multi-Depth Falling Snowfall
    const sArr = snowMesh.geometry.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      sArr[i * 3 + 1] -= snowSpeeds[i] * dt;
      sArr[i * 3] += Math.sin(elapsed * 0.55 + snowDrifts[i]) * 0.28 * dt;
      if (sArr[i * 3 + 1] < -0.5) {
        sArr[i * 3 + 1] = 32;
        sArr[i * 3] = (Math.random() - 0.5) * 68;
      }
    }
    snowMesh.geometry.attributes.position.needsUpdate = true;

    // Gentle upward golden dust motes
    const dArr = dustMesh.geometry.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      dArr[i * 3 + 1] += (activeScene === 'transition' ? 1.85 : 0.22) * dt;
      if (dArr[i * 3 + 1] > 20) dArr[i * 3 + 1] = 0.8;
    }
    dustMesh.geometry.attributes.position.needsUpdate = true;
    dustMesh.material.opacity = activeScene === 'transition' ? 0.85 : 0.45;

    // 7. Real 3D Fireworks Rockets, Bursts & Snow Reflections
    if (activeScene === 'fireworks') {
      fwAutoTimer -= dt;
      if (fwAutoTimer <= 0) {
        fwAutoTimer = 0.95 + Math.random() * 0.85;
        launchFirework((Math.random() - 0.5) * 26, 12 + Math.random() * 8.5, -7 - Math.random() * 14);
      }
    } else if (activeScene === 'newyear') {
      fwAutoTimer -= dt;
      if (fwAutoTimer <= 0) {
        fwAutoTimer = 2.6 + Math.random() * 1.4;
        launchFirework((Math.random() - 0.5) * 24, 13 + Math.random() * 6, -12 - Math.random() * 12);
      }
    }

    for (let i = fwRockets.length - 1; i >= 0; i--) {
      const r = fwRockets[i];
      r.mesh.position.y += r.speed * dt;
      if (r.mesh.position.y >= r.targetY) {
        explodeFirework(r.mesh.position, r.colorPair, r.style);
        scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        fwRockets.splice(i, 1);
      }
    }

    for (let i = fwBursts.length - 1; i >= 0; i--) {
      const b = fwBursts[i];
      b.age += dt;
      if (b.age >= b.life) {
        scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        fwBursts.splice(i, 1);
        continue;
      }
      const pArr = b.geo.attributes.position.array;
      const vArr = b.vel;
      for (let k = 0; k < pArr.length / 3; k++) {
        vArr[k * 3] *= 1 - dt * 1.1;
        vArr[k * 3 + 1] = vArr[k * 3 + 1] * (1 - dt * 1.0) - b.gravity * dt;
        vArr[k * 3 + 2] *= 1 - dt * 1.1;
        pArr[k * 3] += vArr[k * 3] * dt;
        pArr[k * 3 + 1] += vArr[k * 3 + 1] * dt;
        pArr[k * 3 + 2] += vArr[k * 3 + 2] * dt;
      }
      b.geo.attributes.position.needsUpdate = true;
      b.mat.opacity = Math.max(0, 1 - Math.pow(b.age / b.life, 1.35));
    }

    fwLightPool.forEach((l) => {
      l.intensity = THREE.MathUtils.damp(l.intensity, 0, 2.8, dt);
    });

    renderer.render(scene, camera);

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  tick();

  /* --- Public Bridge API for script.js --- */
  window.Wonderland3D = {
    isAvailable: () => true,
    setScene(name) {
      if (name && SCENE_CAMERAS[name]) activeScene = name;
    },
    triggerSantaFlyby() {
      santaFlyProgress = 0;
      santaFlyActive = true;
    },
    setGiftOpen(open) {
      giftOpenTarget = open ? 1 : 0;
    },
    setOrnamentDiscovered(idx) {
      const grp = grandTree.ornamentGroups[idx];
      if (grp) grp.userData.discovered = true;
    },
    launchFireworkFinale,
    launchRandomFirework() {
      launchFirework((Math.random() - 0.5) * 24, 12.5 + Math.random() * 8, -8 - Math.random() * 12);
    },
    setCallbacks(cbs = {}) {
      onOrnamentClick = cbs.onOrnamentClick || null;
      onOrnamentHover = cbs.onOrnamentHover || null;
      onGiftClick = cbs.onGiftClick || null;
      onFireworkPop = cbs.onFireworkPop || null;
    },
    dispose() {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.dispose();
    }
  };

  window.dispatchEvent(new CustomEvent('wonderland3d:ready'));
}

initWonderland3D();
