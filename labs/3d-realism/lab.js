import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

// ============================================================================
// Constants & Exact 7-Field Parameter Model
// ============================================================================
const POLISHED_STATE = Object.freeze({
  emission: 0.0,
  metalness: 0.0,
  detail: 100,
  ambient: 0.28,
  contactShadow: 100,
  toneMapping: 'agx',
  exposure: 1.05,
});

const AI_DEFAULT_STATE = Object.freeze({
  emission: 0.16,
  metalness: 0.50,
  detail: 0,
  ambient: 1.40,
  contactShadow: 0,
  toneMapping: 'linear',
  exposure: 1.18,
});

const TONE_MAP_ENUM = Object.freeze({
  linear: THREE.LinearToneMapping,
  aces: THREE.ACESFilmicToneMapping,
  agx: THREE.AgXToneMapping,
});

const PARAM_LABEL = {
  emission: '假自发光', metalness: '金属度', detail: '粗糙度与凹凸',
  ambient: '环境补光', contactShadow: '模拟接触阴影', toneMapping: '色彩映射',
};

const TONE_MAP_LABEL = Object.freeze({
  linear: 'Linear',
  aces: 'ACES Filmic',
  agx: 'AgX',
});

const SPECIMEN_META = Object.freeze({
  tile: { label: '琉璃瓦（非金属釉面）', rough: 0.30, bump: 0.055 },
  marble: { label: '汉白玉（非金属哑石）', rough: 0.86, bump: 0.026 },
  wood: { label: '朱漆木（非金属半哑漆）', rough: 0.68, bump: 0.042 },
});

const STAGE_ORDER = ['1', '2a', '2b', '3a', '3b', '4', 'summary', 'sandbox'];

const STAGES = Object.freeze({
  '1': {
    id: '1',
    kicker: '第 1 关 / 共 4 关',
    diffChip: '假自发光',
    question: '看檐下红柱的背光面。关闭自发光后，阴影有什么变化？',
    ctaBefore: '关闭假自发光',
    scene: 'pavilion',
    cameraPos: [3.35, 2.48, 4.95],
    cameraTarget: [-0.85, 2.05, 0.55],
    allowedDiffKeys: ['emission'],
    before: { ...POLISHED_STATE, emission: 0.16 },
    after: { ...POLISHED_STATE, emission: 0.0 },
    tuner: { type: 'slider', key: 'emission', label: '假自发光强度（非光源材质）', min: 0, max: 0.25, step: 0.01, unit: '' },
    invariantText: '金属度 0 · 细节 100% · 补光 0.28 · 模拟接触阴影 100% · AgX',
  },
  '2a': {
    id: '2a',
    kicker: '第 2 关 · 材质 1/2',
    diffChip: '金属度',
    question: '两颗球用的是同一种材料。把金属度归零，看看高光的颜色和亮度。',
    ctaBefore: '金属度归零',
    scene: 'spheres',
    cameraPos: [0, 1.92, 4.85],
    cameraTarget: [0, 1.24, 0],
    allowedDiffKeys: ['metalness'],
    before: { ...POLISHED_STATE, detail: 100, metalness: 0.50 },
    after: { ...POLISHED_STATE, detail: 100, metalness: 0.0 },
    tuner: { type: 'slider', key: 'metalness', label: '非金属误设金属度（Metalness）', min: 0, max: 0.65, step: 0.01, unit: '', showSpecimens: true },
    invariantText: '自发光 0 · 细节 100% · 补光 0.28 · 模拟接触阴影 100% · AgX',
  },
  '2b': {
    id: '2b',
    kicker: '第 2 关 · 材质 2/2',
    diffChip: '粗糙度与凹凸',
    question: '看球面上两条亮带。恢复材质细节后，边缘还像镜子一样清晰吗？',
    ctaBefore: '恢复材质细节',
    scene: 'spheres',
    defaultSpecimen: 'wood',
    cameraPos: [0, 1.92, 4.85],
    cameraTarget: [0, 1.24, 0],
    allowedDiffKeys: ['detail'],
    before: { ...POLISHED_STATE, metalness: 0.0, detail: 0 },
    after: { ...POLISHED_STATE, metalness: 0.0, detail: 100 },
    tuner: { type: 'slider', key: 'detail', label: '分材质粗糙度与凹凸细节', min: 0, max: 100, step: 1, unit: '%', showSpecimens: true },
    invariantText: '自发光 0 · 金属度 0 · 补光 0.28 · 模拟接触阴影 100% · AgX',
  },
  '3a': {
    id: '3a',
    kicker: '第 3 关 · 光影 1/2',
    diffChip: '环境补光',
    question: '观察红柱的暗面和台阶立面。只降低补光，阴影会深多少？',
    ctaBefore: '降低环境补光',
    scene: 'pavilion',
    cameraPos: [3.35, 2.02, 5.1],
    cameraTarget: [-0.1, 1.15, 1.5],
    allowedDiffKeys: ['ambient'],
    before: { ...POLISHED_STATE, contactShadow: 100, ambient: 1.40 },
    after: { ...POLISHED_STATE, contactShadow: 100, ambient: 0.28 },
    tuner: { type: 'slider', key: 'ambient', label: '环境补光强度（太阳与宫灯固定不变）', min: 0.15, max: 1.60, step: 0.01, unit: '' },
    invariantText: '自发光 0 · 金属度 0 · 细节 100% · 模拟接触阴影 100% · AgX',
  },
  '3b': {
    id: '3b',
    kicker: '第 3 关 · 光影 2/2',
    diffChip: '模拟接触阴影',
    question: '拖动竖线扫过柱脚。模拟接触阴影如何改变石座与地面的交界？',
    ctaBefore: '开启模拟接触阴影',
    scene: 'pavilion',
    cameraPos: [0.45, 2.42, 4.35],
    cameraTarget: [0.78, 0.76, 1.52],
    allowedDiffKeys: ['contactShadow'],
    before: { ...POLISHED_STATE, ambient: 0.28, contactShadow: 0 },
    after: { ...POLISHED_STATE, ambient: 0.28, contactShadow: 100 },
    tuner: { type: 'slider', key: 'contactShadow', label: '模拟接触阴影（交界压暗演示）', min: 0, max: 100, step: 1, unit: '%' },
    invariantText: '自发光 0 · 金属度 0 · 细节 100% · 补光 0.28 · AgX',
  },
  '4': {
    id: '4',
    kicker: '第 4 关 / 共 4 关',
    diffChip: '色彩映射',
    question: '保持曝光一致，切换 Linear、ACES 和 AgX。窗纸、宫灯和白玉各保留了多少亮部细节？',
    ctaBefore: '对比 Linear 与 AgX',
    scene: 'pavilion',
    cameraPos: [2.75, 2.15, 4.75],
    cameraTarget: [0.35, 1.85, 1.15],
    allowedDiffKeys: ['toneMapping'],
    before: { ...POLISHED_STATE, exposure: 1.28, toneMapping: 'linear' },
    after: { ...POLISHED_STATE, exposure: 1.28, toneMapping: 'agx' },
    tuner: { type: 'color' },
    invariantText: '自发光 0 · 金属度 0 · 细节 100% · 补光 0.28 · 同步曝光',
  },
  summary: {
    id: 'summary',
    kicker: '四关总览',
    diffChip: '综合对比',
    question: '拖动竖线，比较整座亭台的材质、阴影和亮部。下方可复制检查指令。',
    ctaBefore: '重置全景',
    scene: 'pavilion',
    cameraPos: [6.45, 4.15, 9.05],
    cameraTarget: [0, 2.25, 0.12],
    allowedDiffKeys: ['emission', 'metalness', 'detail', 'ambient', 'contactShadow', 'toneMapping', 'exposure'],
    before: { ...AI_DEFAULT_STATE },
    after: { ...POLISHED_STATE },
    tuner: null,
    invariantText: '全景综合对照：4 项参数全部按推荐精修态生效',
  },
});

// ============================================================================
// Procedural Textures & Neutral Linear White Roughness Map
// ============================================================================
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createGlazedTileTextures() {
  const w = 512;
  const h = 512;
  const colorC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);

  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  // Subtle even terracotta-amber glaze without baked directional highlights
  cCtx.fillStyle = '#bd7b22';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#6a6a6a';
  rCtx.fillRect(0, 0, w, h);

  const cols = 14;
  const rows = 10;
  const colW = w / cols;
  const rowH = h / rows;

  for (let row = 0; row < rows; row++) {
    const y0 = row * rowH;
    cCtx.fillStyle = 'rgba(72, 42, 12, 0.24)';
    cCtx.fillRect(0, y0, w, 3);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y0, w, 4);
    rCtx.fillStyle = '#b4b4b4';
    rCtx.fillRect(0, y0, w, 4);

    for (let col = 0; col < cols; col++) {
      const x0 = col * colW;
      const jitter = ((row * 7 + col * 13) % 19) - 9;
      // Only slight tonal variation per tile, let directional light + bump/roughness drive specular
      cCtx.fillStyle = `rgb(${188 + jitter}, ${122 + jitter}, 34)`;
      cCtx.fillRect(x0 + 1, y0 + 4, colW - 2, rowH - 4);
      cCtx.fillStyle = 'rgba(92, 54, 14, 0.26)';
      cCtx.fillRect(x0, y0 + 4, 2, rowH - 4);

      const gradB = bCtx.createLinearGradient(x0, 0, x0 + colW, 0);
      gradB.addColorStop(0.0, '#1e1e1e');
      gradB.addColorStop(0.5, '#efefef');
      gradB.addColorStop(1.0, '#1e1e1e');
      bCtx.fillStyle = gradB;
      bCtx.fillRect(x0, y0 + 4, colW, rowH - 4);

      const gradR = rCtx.createLinearGradient(x0, 0, x0 + colW, 0);
      gradR.addColorStop(0.0, '#b8b8b8');
      gradR.addColorStop(0.5, '#525252');
      gradR.addColorStop(1.0, '#b8b8b8');
      rCtx.fillStyle = gradR;
      rCtx.fillRect(x0, y0 + 4, colW, rowH - 4);
    }
  }

  const map = new THREE.CanvasTexture(colorC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 2.0);

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.2, 2.0);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.2, 2.0);

  return { map, bumpMap, roughnessMap };
}

function createMarbleTextures() {
  const w = 512;
  const h = 512;
  const colorC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);

  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  cCtx.fillStyle = '#e5dfd4';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 420; i++) {
    const x = (i * 97) % w;
    const y = (i * 53) % h;
    const rad = 8 + (i % 22);
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(198, 190, 176, 0.14)' : 'rgba(255, 252, 245, 0.14)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    rCtx.fillStyle = i % 3 === 0 ? 'rgba(180, 180, 180, 0.22)' : 'rgba(242, 242, 242, 0.22)';
    rCtx.beginPath();
    rCtx.arc(x, y, rad * 0.75, 0, Math.PI * 2);
    rCtx.fill();
  }

  const rows = 8;
  const cols = 4;
  const rh = h / rows;
  const cw = w / cols;
  cCtx.strokeStyle = 'rgba(130, 122, 110, 0.30)';
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;

  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(w, y);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(w, y);
    bCtx.stroke();

    const offset = (r % 2) * (cw * 0.5);
    for (let c = 0; c <= cols; c++) {
      const x = (c * cw + offset) % w;
      cCtx.beginPath();
      cCtx.moveTo(x, y);
      cCtx.lineTo(x, y + rh);
      cCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + rh);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.4, 1.4);

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.4, 1.4);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.4, 1.4);

  return { map, bumpMap, roughnessMap };
}

function createWoodTextures() {
  const w = 256;
  const h = 512;
  const colorC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  cCtx.fillStyle = '#8b241d';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#9e9e9e';
  rCtx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 3) {
    const shade = Math.sin(x * 0.25) * 10 + ((x * 17) % 12) - 6;
    cCtx.fillStyle = `rgb(${139 + shade}, ${36 + Math.round(shade * 0.3)}, ${29 + Math.round(shade * 0.25)})`;
    cCtx.fillRect(x, 0, 2, h);

    const bVal = 128 + shade * 2;
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, 0, 2, h);

    const rVal = 155 - shade * 2;
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(x, 0, 2, h);
  }

  const map = new THREE.CanvasTexture(colorC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap, roughnessMap };
}

function createWaterBumpTexture() {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 4) {
      const v =
        128 +
        Math.sin(x * 0.12 + y * 0.08) * 18 +
        Math.cos(y * 0.22 - x * 0.05) * 14;
      ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
      ctx.fillRect(x, y, 4, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 18);
  return tex;
}

function createRadialShadowTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 126);
  g.addColorStop(0.0, 'rgba(8, 10, 10, 0.92)');
  g.addColorStop(0.45, 'rgba(8, 10, 10, 0.54)');
  g.addColorStop(1.0, 'rgba(8, 10, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function createLinearShadowTexture() {
  const c = makeCanvas(64, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, 'rgba(8, 10, 10, 0.88)');
  g.addColorStop(0.38, 'rgba(8, 10, 10, 0.42)');
  g.addColorStop(1.0, 'rgba(8, 10, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

function createCourtyardEnvironment(renderer) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0.0, '#1b2f44');
  sky.addColorStop(0.35, '#587894');
  sky.addColorStop(0.48, '#f0be7a');
  sky.addColorStop(0.51, '#313d35');
  sky.addColorStop(1.0, '#101513');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  const sun = ctx.createRadialGradient(375, 92, 2, 375, 92, 62);
  sun.addColorStop(0.0, 'rgba(255, 248, 224, 1)');
  sun.addColorStop(0.22, 'rgba(255, 212, 138, 0.85)');
  sun.addColorStop(1.0, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(305, 25, 140, 140);

  const fill = ctx.createRadialGradient(115, 70, 4, 115, 70, 72);
  fill.addColorStop(0.0, 'rgba(182, 214, 242, 0.55)');
  fill.addColorStop(1.0, 'rgba(182, 214, 242, 0)');
  ctx.fillStyle = fill;
  ctx.fillRect(40, 0, 150, 150);

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return envRT.texture;
}

// ============================================================================
// Studio lighting and pavilion roof geometry
// ============================================================================
function createStudioEnvironment(renderer) {
  // Linear HDR strips: specular reflections stay readable on pale stone.
  const w = 512, h = 256;
  const pixels = new Uint16Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const strip = (Math.abs(x - 316) < 16 || Math.abs(x - 443) < 13) && y > 116 && y < 191;
    const overhead = Math.abs(x - 384) < 40 && y > 189 && y < 206;
    const value = strip ? 20 : overhead ? 4 : y > 128 ? 0.11 : 0.035;
    const i = (y * w + x) * 4;
    pixels.fill(THREE.DataUtils.toHalfFloat(value), i, i + 3);
    pixels[i+3] = THREE.DataUtils.toHalfFloat(1);
  }
  const tex = new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(tex);
  tex.dispose();
  generator.dispose();
  return target.texture;
}

function createRoof(width, depth, ridge, height, tile, timber) {
  const group = new THREE.Group();
  const hw = width / 2, hd = depth / 2, hr = ridge / 2, n = 16;
  // Every slope owns its UVs. Rows flow from ridge to eave, even on the hip ends.
  for (const side of [false, true]) for (const sign of [-1, 1]) {
    const points = [], uv = [], indices = [], rim = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      for (let i = 0; i <= n; i++) {
        const u = i / n * 2 - 1;
        const x = sign * (hr + (hw - hr) * t) * (side ? 1 : u);
        const z = sign * hd * t * (side ? -u : 1);
        const y = height * ((1 - t) ** 1.32 + 0.34 * Math.abs(x * z / (hw * hd)) ** 1.55);
        points.push(x, y, z);
        uv.push(0.5 + (side ? -z : x) / width, 1 - t);
        const k = j * (n + 1) + i;
        if (j < n && i < n) {
          if (!side || j > 0) indices.push(k, k+n+1, k+1);
          indices.push(k+1, k+n+1, k+n+2);
        }
        if (j === n) rim.push(x, y, z, x, y-0.105, z);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const soffit = geometry.clone().translate(0, -0.105, 0);
    soffit.setIndex(indices.slice().reverse());
    soffit.computeVertexNormals();
    const edge = new THREE.BufferGeometry();
    edge.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3));
    const faces = [];
    for (let k = 0; k < 2*n; k += 2) faces.push(k,k+1,k+2, k+2,k+1,k+3);
    edge.setIndex(faces);
    edge.computeVertexNormals();
    for (const [geo, mat] of [[geometry,tile],[soffit,timber],[edge,timber]]) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}

// ============================================================================
// Scene Builder (Pavilion + Same-Material Dual Spheres)
// ============================================================================
function buildSceneAssets(renderer) {
  const tileTex = createGlazedTileTextures();
  const marbleTex = createMarbleTextures();
  const woodTex = createWoodTextures();
  const waterBump = createWaterBumpTexture();
  const radialAoTex = createRadialShadowTexture();
  const stripAoTex = createLinearShadowTexture();
  const envTex = createCourtyardEnvironment(renderer);

  const materials = {
    tile: new THREE.MeshStandardMaterial({
      color: 0xd7902a,
      map: tileTex.map,
      bumpMap: tileTex.bumpMap,
      bumpScale: 0.055,
      roughnessMap: tileTex.roughnessMap,
      roughness: 0.30,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    marble: new THREE.MeshStandardMaterial({
      color: 0xe9e4da,
      map: marbleTex.map,
      bumpMap: marbleTex.bumpMap,
      bumpScale: 0.026,
      roughnessMap: marbleTex.roughnessMap,
      roughness: 0.86,
      metalness: 0.0,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x99261d,
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.018,
      roughnessMap: woodTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.0,
    }),
    darkTimber: new THREE.MeshStandardMaterial({
      color: 0x2b1f19,
      roughness: 0.68,
      metalness: 0.0,
    }),
    stoneDark: new THREE.MeshStandardMaterial({
      color: 0x454944,
      bumpMap: marbleTex.bumpMap,
      bumpScale: 0.028,
      roughnessMap: marbleTex.roughnessMap,
      roughness: 0.90,
      metalness: 0.0,
    }),
    foliage: new THREE.MeshStandardMaterial({
      color: 0x3e5e39,
      roughness: 0.88,
      metalness: 0.0,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xd9a844,
      roughness: 0.24,
      metalness: 1.0,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x152c29,
      bumpMap: waterBump,
      bumpScale: 0.014,
      roughness: 0.08,
      metalness: 0.0,
    }),
    // True light emitters (hierarchy: lanternGlow >> windowGlow)
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xff6526,
      emissive: 0xff5a18,
      emissiveIntensity: 1.95,
      roughness: 0.42,
      metalness: 0.0,
    }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: 0xe8d0a4,
      emissive: 0xffb154,
      emissiveIntensity: 0.26,
      roughness: 0.90,
      metalness: 0.0,
    }),
  };

  // Same-material specimen material shared cleanly by BOTH dual calibration spheres
  const specimenMat = new THREE.MeshStandardMaterial({
    color: 0xd7902a,
    map: tileTex.map,
    bumpMap: tileTex.bumpMap,
    bumpScale: 0.055,
    roughnessMap: tileTex.roughnessMap,
    roughness: 0.30,
    metalness: 0.0,
  });

  const dielectricTargets = [
    { mat: materials.tile, baseRough: 0.30, baseBump: 0.055, tex: tileTex, fakeEmit: new THREE.Color(0x988052) },
    { mat: materials.marble, baseRough: 0.86, baseBump: 0.026, tex: marbleTex, fakeEmit: new THREE.Color(0x9aa2a4) },
    { mat: materials.wood, baseRough: 0.44, baseBump: 0.018, tex: woodTex, fakeEmit: new THREE.Color(0x885c54) },
    { mat: materials.darkTimber, baseRough: 0.68, baseBump: 0.0, tex: null, fakeEmit: new THREE.Color(0x6e6c68) },
    { mat: materials.stoneDark, baseRough: 0.90, baseBump: 0.028, tex: marbleTex, fakeEmit: new THREE.Color(0x7c847d) },
    { mat: materials.foliage, baseRough: 0.88, baseBump: 0.0, tex: null, fakeEmit: new THREE.Color(0x76876f) },
  ];

  // Dynamic specimen target entry
  const specimenTarget = {
    mat: specimenMat,
    baseRough: 0.30,
    baseBump: 0.055,
    tex: tileTex,
    fakeEmit: new THREE.Color(0x988052),
  };

  const specimens = { tile: tileTex, marble: marbleTex, wood: woodTex };
  function setSphereSpecimen(kind) {
    const tex = specimens[kind];
    const meta = SPECIMEN_META[kind];
    if (!tex || !meta) return;
    // Swap the full PBR set together without changing shader defines.
    Object.assign(specimenMat, tex);
    specimenMat.color.copy(materials[kind].color);
    specimenTarget.tex = tex;
    specimenTarget.baseRough = meta.rough;
    specimenTarget.baseBump = meta.bump;
    specimenTarget.fakeEmit.copy(dielectricTargets.find(t => t.mat === materials[kind]).fakeEmit);
  }

  const contactShadowMaterials = [];
  const makeRadialShadow = (sizeX, sizeZ, baseOpacity = 0.78) => {
    const m = new THREE.MeshBasicMaterial({
      map: radialAoTex,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    m.userData.baseOpacity = baseOpacity;
    contactShadowMaterials.push(m);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sizeX, sizeZ), m);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };

  const makeStripShadow = (w, h, baseOpacity = 0.68) => {
    const m = new THREE.MeshBasicMaterial({
      map: stripAoTex,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    m.userData.baseOpacity = baseOpacity;
    contactShadowMaterials.push(m);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };

  // ==========================================================================
  // Scene 1: Chinese Waterfront Pavilion (Symmetric bays, center door, clean hip roof)
  // ==========================================================================
  const pavilionGroup = new THREE.Group();

  // Carry the pond beyond the overview frame, with the same ripple scale.
  const pondBed = new THREE.Mesh(new THREE.BoxGeometry(36, 0.3, 36), materials.stoneDark);
  pondBed.position.set(0, -0.35, -0.5);
  pavilionGroup.add(pondBed);

  const pondWater = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), materials.water);
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(0, 0, -0.5);
  pondWater.receiveShadow = true;
  pavilionGroup.add(pondWater);

  // Stone embankments
  const bankBack = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.68, 2.8), materials.stoneDark);
  bankBack.position.set(0, 0.14, -4.8);
  bankBack.receiveShadow = true;
  bankBack.castShadow = true;
  pavilionGroup.add(bankBack);

  const bankLeft = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 7.6), materials.stoneDark);
  bankLeft.position.set(-5.3, 0.12, -1.4);
  bankLeft.receiveShadow = true;
  bankLeft.castShadow = true;
  pavilionGroup.add(bankLeft);

  const bankRight = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 7.6), materials.stoneDark);
  bankRight.position.set(5.3, 0.12, -1.4);
  bankRight.receiveShadow = true;
  bankRight.castShadow = true;
  pavilionGroup.add(bankRight);

  // Marble Two-Tier Xumi Platform
  const lowerPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.42, 5.4), materials.marble);
  lowerPlinth.position.set(0, 0.15, 0);
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;
  pavilionGroup.add(lowerPlinth);

  const upperTerrace = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 4.4), materials.marble);
  upperTerrace.position.set(0, 0.53, 0);
  upperTerrace.castShadow = true;
  upperTerrace.receiveShadow = true;
  pavilionGroup.add(upperTerrace);

  const terraceStepShadow = makeStripShadow(5.65, 0.48, 0.64);
  terraceStepShadow.position.set(0, 0.365, 2.44);
  pavilionGroup.add(terraceStepShadow);

  // Front Marble Staircase (aligned to center double door!)
  for (let s = 0; s < 5; s++) {
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.28), materials.marble);
    stepMesh.position.set(0, 0.63 - s * 0.135, 2.34 + s * 0.26);
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    pavilionGroup.add(stepMesh);

    const riserShadow = makeStripShadow(1.72, 0.18, 0.58);
    riserShadow.position.set(0, 0.704 - s * 0.135, 2.39 + s * 0.26);
    pavilionGroup.add(riserShadow);
  }
  [-0.94, 0.94].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 1.48), materials.marble);
    cheek.position.set(sx, 0.36, 2.86);
    cheek.rotation.x = 0.32;
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    pavilionGroup.add(cheek);
  });

  // Taller Proportional Balustrades (post height 0.56 -> top 1.24)
  const addBalustradePost = (x, z) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), materials.marble);
    post.position.set(x, 0.98, z);
    post.castShadow = true;
    post.receiveShadow = true;
    pavilionGroup.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), materials.marble);
    cap.position.set(x, 1.29, z);
    cap.castShadow = true;
    pavilionGroup.add(cap);

    const postShadow = makeRadialShadow(0.42, 0.42, 0.64);
    postShadow.position.set(x, 0.704, z);
    pavilionGroup.add(postShadow);
  };
  const addRailBar = (x, z, lenX, lenZ) => {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.08, lenZ), materials.marble);
    topRail.position.set(x, 1.12, z);
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    pavilionGroup.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.07, lenZ), materials.marble);
    midRail.position.set(x, 0.88, z);
    midRail.castShadow = true;
    midRail.receiveShadow = true;
    pavilionGroup.add(midRail);

    const baseRail = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.10, lenZ), materials.marble);
    baseRail.position.set(x, 0.75, z);
    baseRail.castShadow = true;
    pavilionGroup.add(baseRail);
  };

  [-2.62, -1.84, -1.06, 1.06, 1.84, 2.62].forEach((px) => addBalustradePost(px, 2.08));
  [-2.62, -1.31, 0, 1.31, 2.62].forEach((px) => addBalustradePost(px, -2.08));
  [-1.04, 0, 1.04].forEach((pz) => {
    addBalustradePost(-2.62, pz);
    addBalustradePost(2.62, pz);
  });
  addRailBar(-1.84, 2.08, 1.56, 0.08);
  addRailBar(1.84, 2.08, 1.56, 0.08);
  addRailBar(0, -2.08, 5.24, 0.08);
  addRailBar(-2.62, 0, 0.08, 4.16);
  addRailBar(2.62, 0, 0.08, 4.16);

  // 8 Vermilion Columns framed around unobstructed center door + flanking window bays
  const colPositions = [
    [-2.05, 1.52], [-0.78, 1.52], [0.78, 1.52], [2.05, 1.52],
    [-2.05, -1.52], [-0.78, -1.52], [0.78, -1.52], [2.05, -1.52],
  ];
  colPositions.forEach(([cx, cz]) => {
    const colShadow = makeRadialShadow(0.68, 0.68, 0.92);
    colShadow.position.set(cx, 0.706, cz);
    pavilionGroup.add(colShadow);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 16), materials.stoneDark);
    plinth.position.set(cx, 0.77, cz);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    pavilionGroup.add(plinth);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 2.18, 16), materials.wood);
    col.position.set(cx, 1.93, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    pavilionGroup.add(col);
  });

  // Top Eaves Lintels
  [1.52, -1.52].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 0.24), materials.darkTimber);
    beam.position.set(0, 2.94, bz);
    beam.castShadow = true;
    pavilionGroup.add(beam);
  });
  [-2.05, 2.05].forEach((bx) => {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 3.28), materials.darkTimber);
    sideBeam.position.set(bx, 2.94, 0);
    sideBeam.castShadow = true;
    pavilionGroup.add(sideBeam);
  });

  // Inner Hall Core (z from -1.06 to +1.06)
  const hallCore = new THREE.Mesh(new THREE.BoxGeometry(3.52, 2.16, 2.12), materials.darkTimber);
  hallCore.position.set(0, 1.78, 0);
  hallCore.castShadow = true;
  hallCore.receiveShadow = true;
  pavilionGroup.add(hallCore);

  const hallBaseShadow = makeStripShadow(3.65, 0.48, 0.74);
  hallBaseShadow.position.set(0, 0.706, 1.24);
  pavilionGroup.add(hallBaseShadow);

  // Center Bay: Carved Double Door (隔扇大门) aligned directly with stairs
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.92, 0.08), materials.darkTimber);
  doorFrame.position.set(0, 1.66, 1.07);
  doorFrame.castShadow = true;
  doorFrame.receiveShadow = true;
  pavilionGroup.add(doorFrame);

  [-0.24, 0.24].forEach((dx) => {
    const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.96, 0.06), materials.wood);
    lowerPanel.position.set(dx, 1.20, 1.09);
    lowerPanel.castShadow = true;
    lowerPanel.receiveShadow = true;
    pavilionGroup.add(lowerPanel);

    const upperLatticeBg = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.74), materials.windowGlow);
    upperLatticeBg.position.set(dx, 2.12, 1.115);
    upperLatticeBg.receiveShadow = true;
    pavilionGroup.add(upperLatticeBg);

    [-0.12, 0, 0.12].forEach((mx) => {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.76, 0.035), materials.darkTimber);
      vBar.position.set(dx + mx, 2.12, 1.132);
      vBar.castShadow = true;
      pavilionGroup.add(vBar);
    });
  });

  // Left & Right Flanking Bays: Lattice Windows clearly framed between columns
  [-1.36, 1.36].forEach((wx) => {
    const winPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.42), materials.windowGlow);
    winPaper.position.set(wx, 1.82, 1.072);
    winPaper.receiveShadow = true;
    pavilionGroup.add(winPaper);

    // Projecting wooden mullions that cast real shadows onto window paper
    [-0.38, -0.19, 0, 0.19, 0.38].forEach((mx) => {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.46, 0.05), materials.darkTimber);
      vBar.position.set(wx + mx, 1.82, 1.098);
      vBar.castShadow = true;
      vBar.receiveShadow = true;
      pavilionGroup.add(vBar);
    });
    [-0.71, -0.35, 0, 0.35, 0.71].forEach((my) => {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.032, 0.05), materials.darkTimber);
      hBar.position.set(wx, 1.82 + my, 1.098);
      hBar.castShadow = true;
      hBar.receiveShadow = true;
      pavilionGroup.add(hBar);
    });
  });

  const lowerRoof = createRoof(6.08, 4.62, 2.2, 0.90, materials.tile, materials.darkTimber);
  lowerRoof.position.y = 3.04;
  pavilionGroup.add(lowerRoof);

  // Upper Clerestory Neck (Recessed timber frame)
  const upperNeck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.56, 2.02), materials.darkTimber);
  upperNeck.position.set(0, 3.74, 0);
  upperNeck.castShadow = true;
  upperNeck.receiveShadow = true;
  pavilionGroup.add(upperNeck);

  const upperRoof = createRoof(4.54, 3.44, 1.56, 0.98, materials.tile, materials.darkTimber);
  upperRoof.position.y = 4.02;
  pavilionGroup.add(upperRoof);

  // Main Ridge Seated Flush on Upper Roof Top (4.02 + 0.98 = 5.00)
  const mainRidge = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.16), materials.tile);
  mainRidge.position.set(0, 5.04, 0);
  mainRidge.castShadow = true;
  pavilionGroup.add(mainRidge);

  [-0.78, 0.78].forEach((rx) => {
    const ridgeEnd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.18), materials.gold);
    ridgeEnd.position.set(rx, 5.14, 0);
    pavilionGroup.add(ridgeEnd);
  });

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.16, 12), materials.gold);
  spireBase.position.set(0, 5.18, 0);
  pavilionGroup.add(spireBase);

  const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), materials.gold);
  spireOrb.position.set(0, 5.34, 0);
  pavilionGroup.add(spireOrb);

  // Short throws keep the lantern illumination near the open eaves.
  const lanternCoords = [
    [-1.40, 2.58, 1.88],
    [1.40, 2.58, 1.88],
    [-2.24, 2.58, 0.0],
    [2.24, 2.58, 0.0],
  ];
  const lanternLights = [];
  lanternCoords.forEach(([lx, ly, lz], idx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6), materials.darkTimber);
    cord.position.set(lx, ly + 0.24, lz);
    pavilionGroup.add(cord);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.05, 12), materials.darkTimber);
    capTop.position.set(lx, ly + 0.12, lz);
    pavilionGroup.add(capTop);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), materials.lanternGlow);
    globe.scale.set(1, 1.18, 1);
    globe.position.set(lx, ly - 0.02, lz);
    pavilionGroup.add(globe);

    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.04, 12), materials.darkTimber);
    capBot.position.set(lx, ly - 0.18, lz);
    pavilionGroup.add(capBot);

    const front = idx < 2;
    const light = new THREE.PointLight(0xff7e38, front ? 2.35 : 0.42, front ? 2.65 : 1.1, 2);
    light.position.set(lx + (front ? 0 : Math.sign(lx)*0.12), ly-0.07, lz + (front ? 0.16 : 0));
    pavilionGroup.add(light);
    lanternLights.push(light);
  });

  // Flanking Foliage Clusters
  materials.foliage.vertexColors = true;
  const addTree = (tx, tz, scale = 1) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 1.9 * scale, 8), materials.darkTimber);
    trunk.position.y = 0.95 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const canopyOffsets = [
      [0, 2.05, 0, 0.95],
      [-0.55, 1.75, 0.25, 0.72],
      [0.58, 1.82, -0.2, 0.74],
      [0.1, 2.55, -0.1, 0.68],
      [-0.25, 1.65, -0.45, 0.64],
    ];
    canopyOffsets.forEach(([ox, oy, oz, rad]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * scale, 2), materials.foliage);
      const points = puff.geometry.attributes.position;
      const colors = [];
      const tone = new THREE.Color();
      for (let i=0; i < points.count; i++) {
        const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
        const noise = Math.sin(12*x + 3*z) * Math.cos(8*y - 7*z);
        const size = 1 + noise * 0.062;
        points.setXYZ(i, x*size, y*size, z*size);
        tone.setRGB(0.82,0.98,0.78).multiplyScalar(Math.max(0.1, 0.84 + 0.33*y/rad + 0.21*noise));
        colors.push(tone.r,tone.g,tone.b);
      }
      puff.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
      puff.position.set(ox * scale, oy * scale, oz * scale);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    const treeShadow = makeRadialShadow(1.8 * scale, 1.8 * scale, 0.76);
    treeShadow.position.set(0, 0.44, 0);
    tree.add(treeShadow);

    tree.position.set(tx, 0.02, tz);
    pavilionGroup.add(tree);
  };

  addTree(-4.95, -3.0, 1.15);
  addTree(-5.35, -0.5, 0.92);
  addTree(4.95, -2.9, 1.12);
  addTree(5.30, -0.4, 0.95);

  // ==========================================================================
  // Scene 2: Same-Material Dual Spheres + Static True-Metal Center Anchor
  // ==========================================================================
  const spheresGroup = new THREE.Group();
  spheresGroup.visible = false;

  // Keep the calibration rig independent of the pavilion's material controls.
  const rig = {
    floor: materials.stoneDark.clone(),
    base: materials.marble.clone(),
    post: materials.darkTimber.clone(),
  };
  const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), rig.floor);
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.receiveShadow = true;
  spheresGroup.add(studioFloor);

  const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.48, 2.6), rig.base);
  plinthBase.position.set(0, 0.24, 0);
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  spheresGroup.add(plinthBase);

  const plinthShadow = makeStripShadow(5.75, 0.85, 0.74);
  plinthShadow.position.set(0, 0.008, 1.45);
  spheresGroup.add(plinthShadow);

  // Static center true-metal (Gold) reference orb so users compare dielectric vs real metal
  const refPed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 20), rig.post);
  refPed.position.set(0, 0.55, 0.35);
  refPed.castShadow = true;
  refPed.receiveShadow = true;
  spheresGroup.add(refPed);

  const refGoldOrb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 32, 24), materials.gold);
  refGoldOrb.position.set(0, 0.82, 0.35); // pedestal top = 0.62 -> 0.62 + 0.20 = 0.82 flush
  refGoldOrb.castShadow = true;
  refGoldOrb.receiveShadow = true;
  spheresGroup.add(refGoldOrb);

  // Two identical spheres sharing specimenMat (seated flush at y=1.42 on pedestal top y=0.76)
  [-1.18, 1.18].forEach((sx) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.28, 28), rig.floor);
    ped.position.set(sx, 0.62, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    spheresGroup.add(ped);

    const pedShadow = makeRadialShadow(1.26, 1.26, 0.78);
    pedShadow.position.set(sx, 0.486, 0);
    spheresGroup.add(pedShadow);

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.66, 48, 36), specimenMat);
    sphere.position.set(sx, 1.42, 0); // 1.42 - 0.66 = 0.76 exact flush contact!
    sphere.castShadow = true;
    sphere.receiveShadow = true;
    spheresGroup.add(sphere);

    const sphereShadow = makeRadialShadow(1.06, 1.06, 0.84);
    sphereShadow.position.set(sx, 0.764, 0);
    spheresGroup.add(sphereShadow);
  });

  return {
    pavilionGroup,
    spheresGroup,
    materials,
    dielectricTargets,
    specimenTarget,
    rig,
    setSphereSpecimen,
    specimens,
    contactShadowMaterials,
    lanternLights,
    envTex,
    pondWater, pondBed,
  };
}

// ============================================================================
// Main Lab Application Controller
// ============================================================================
(function initApp() {
  const canvas = document.getElementById('webgl-canvas');
  const viewportWrap = document.getElementById('viewport-wrap');
  const fallbackEl = document.getElementById('webgl-fallback');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: new URLSearchParams(location.search).get('capture') === '1',
    });
  } catch {
    fallbackEl.hidden = false;
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // All shadow casters and light positions are static within a scene.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090b0f);
  scene.fog = new THREE.FogExp2(0x090b0f, 0.018);

  const camera = new THREE.PerspectiveCamera(38, 16 / 10, 0.1, 70);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.8;
  controls.maxDistance = 17;
  controls.maxPolarAngle = Math.PI * 0.47;

  // Fixed Key Sun Light (never secretly altered by fill slider)
  const sunLight = new THREE.DirectionalLight(0xffe7c0, 3.25);
  sunLight.position.set(8.2, 11.2, 6.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 34;
  const d = 6.8;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  // Fill lights (only these respond to p.ambient)
  const hemiLight = new THREE.HemisphereLight(0x9ab8d8, 0x242e24, 0.26);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xd9e0d8, 0.18);
  scene.add(ambientLight);

  const assets = buildSceneAssets(renderer);
  const studioEnvironment = createStudioEnvironment(renderer);
  scene.environment = assets.envTex;
  renderer.shadowMap.needsUpdate = true;
  scene.environmentIntensity = 0.85;
  scene.add(assets.pavilionGroup);
  scene.add(assets.spheresGroup);

  // App State
  let currentStageId = '1';
  let hasAppliedFix = false;
  let isHoldingBefore = false;
  let viewMode = 'single'; // 'single' | 'split'
  let sceneMode = 'pavilion'; // 'pavilion' | 'spheres'
  let sphereSpecimen = 'tile';
  let splitRatio = 0.5;
  // Static by default so comparisons remain reproducible. Enable ripples in free mode.
  let freezeWater = true;
  let dirty = true;
  let orbitActive = false;
  let mirrorUpdates = 0;
  controls.addEventListener('start', () => { orbitActive = true; });
  controls.addEventListener('end', () => { orbitActive = false; dirty = true; });
  controls.addEventListener('change', () => { dirty = true; });

  let leftState = { ...STAGES['1'].before };
  let rightState = { ...STAGES['1'].before };

  const allTargets = [...assets.dielectricTargets, assets.specimenTarget];
  // Interpolate texel influence as well as the scalar. Keep the same shader at 0–100%.
  const surfaceDetail = { value: 1 };
  for (const {mat} of allTargets) {
    if (!mat.roughnessMap) continue;
    mat.onBeforeCompile = shader => {
      shader.uniforms.uSurfaceDetail = surfaceDetail;
      shader.fragmentShader = 'uniform float uSurfaceDetail;\n' + shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = roughness * mix(1.0, texture2D(roughnessMap, vRoughnessMapUv).g, uSurfaceDetail);'
      );
    };
  }

  // Apply optical snapshot to shared scene (zero shader recompilation per frame)
  function applyParams(p) {
    const detailNorm = p.detail / 100;
    surfaceDetail.value = detailNorm;

    for (const item of allTargets) {
      const m = item.mat;
      m.emissive.copy(item.fakeEmit);
      m.emissiveIntensity = p.emission;

      m.metalness = p.metalness;
      m.roughness = THREE.MathUtils.lerp(0.16, item.baseRough, detailNorm);
      m.bumpScale = item.baseBump * detailNorm;

    }

    assets.materials.water.emissive.set(0x3a4a44);
    assets.materials.water.emissiveIntensity = p.emission * 0.5;
    assets.materials.water.bumpScale = THREE.MathUtils.lerp(0.002, 0.014, detailNorm);

    // Independent Fill Light (sunLight and lanternLights stay fixed!)
    ambientLight.intensity = p.ambient * 0.65;
    hemiLight.intensity = 0.12 + p.ambient * 0.50;

    const shadowNorm = p.contactShadow / 100;
    for (const sMat of assets.contactShadowMaterials) {
      sMat.opacity = sMat.userData.baseOpacity * shadowNorm;
    }

    renderer.toneMapping = TONE_MAP_ENUM[p.toneMapping] ?? THREE.AgXToneMapping;
    renderer.toneMappingExposure = p.exposure;
  }

  // DOM References
  const navBtnGuided = document.getElementById('nav-btn-guided');
  const navBtnSandbox = document.getElementById('nav-btn-sandbox');
  const stepPills = Array.from(document.querySelectorAll('.step-pill'));

  const sandboxToolbar = document.getElementById('sandbox-toolbar');
  const guidedDock = document.getElementById('guided-dock');
  const sandboxDock = document.getElementById('sandbox-dock');
  const promptPanel = document.getElementById('prompt-panel');

  const splitOverlay = document.getElementById('split-overlay');
  const splitLeftText = document.getElementById('split-left-text');
  const splitRightText = document.getElementById('split-right-text');
  const splitDivider = document.getElementById('split-divider');
  const singleBadge = document.getElementById('single-badge');
  const singleBadgeDot = document.getElementById('single-badge-dot');
  const singleBadgeText = document.getElementById('single-badge-text');
  const holdBadge = document.getElementById('hold-badge');
  const specimenLegend = document.getElementById('specimen-legend');
  const specimenLegendText = document.getElementById('specimen-legend-text');
  const viewportHint = document.getElementById('viewport-hint');

  const stageKicker = document.getElementById('stage-kicker');
  const stageDiffChip = document.getElementById('stage-diff-chip');
  const guidedQuestion = document.getElementById('guided-question');
  const btnPrimaryFix = document.getElementById('btn-primary-fix');
  const btnHoldBefore = document.getElementById('btn-hold-before');
  const btnPrevStage = document.getElementById('btn-prev-stage');
  const btnNextStage = document.getElementById('btn-next-stage');

  const stageTuner = document.getElementById('stage-tuner');
  const tunerSpecimens = document.getElementById('tuner-specimens');
  const specimenBtns = Array.from(document.querySelectorAll('[data-specimen]'));
  const tunerSliderWrap = document.getElementById('tuner-slider-wrap');
  const tunerSliderLabel = document.getElementById('tuner-slider-label');
  const tunerSliderVal = document.getElementById('tuner-slider-val');
  const guidedSlider = document.getElementById('guided-slider');
  const tunerColorWrap = document.getElementById('tuner-color-wrap');
  const stage4TmBtns = Array.from(document.querySelectorAll('[data-tm]'));
  const stage4ExposureSlider = document.getElementById('stage4-exposure-slider');
  const stage4ExposureVal = document.getElementById('stage4-exposure-val');

  const readoutLeft = document.getElementById('readout-left');
  const readoutRight = document.getElementById('readout-right');
  const readoutInvariant = document.getElementById('readout-invariant');

  // Sandbox Controls
  const sbPresetAi = document.getElementById('sb-preset-ai');
  const sbPresetPolished = document.getElementById('sb-preset-polished');
  const sbViewSplit = document.getElementById('sb-view-split');
  const sbViewSingle = document.getElementById('sb-view-single');
  const sbScenePavilion = document.getElementById('sb-scene-pavilion');
  const sbSceneSpheres = document.getElementById('sb-scene-spheres');
  const sbResetCam = document.getElementById('sb-reset-cam');
  const sbToggleWater = document.getElementById('sb-toggle-water');

  const sbInputs = {
    emission: document.getElementById('sb-emission'),
    metalness: document.getElementById('sb-metalness'),
    detail: document.getElementById('sb-detail'),
    ambient: document.getElementById('sb-ambient'),
    contactShadow: document.getElementById('sb-shadow'),
    exposure: document.getElementById('sb-exposure'),
  };
  const sbVals = {
    emission: document.getElementById('sb-val-emission'),
    metalness: document.getElementById('sb-val-metalness'),
    detail: document.getElementById('sb-val-detail'),
    ambient: document.getElementById('sb-val-ambient'),
    contactShadow: document.getElementById('sb-val-shadow'),
    exposure: document.getElementById('sb-val-exposure'),
  };
  const sbTmBtns = Array.from(document.querySelectorAll('[data-sb-tm]'));
  const sbSpecimenWrap = document.getElementById('sb-specimen-wrap');
  const sbSpecimenBtns = Array.from(document.querySelectorAll('[data-sb-specimen]'));
  const sbStateBadge = document.getElementById('sb-state-badge');

  function formatParamValue(key, val) {
    if (key === 'detail' || key === 'contactShadow') return `${Math.round(val)}%`;
    if (key === 'toneMapping') return TONE_MAP_LABEL[val] || val;
    return Number(val).toFixed(2);
  }

  function isExactState(a, b) {
    return (
      Math.abs(a.emission - b.emission) < 1e-4 &&
      Math.abs(a.metalness - b.metalness) < 1e-4 &&
      Math.abs(a.detail - b.detail) < 0.5 &&
      Math.abs(a.ambient - b.ambient) < 1e-4 &&
      Math.abs(a.contactShadow - b.contactShadow) < 0.5 &&
      a.toneMapping === b.toneMapping &&
      Math.abs(a.exposure - b.exposure) < 1e-4
    );
  }

  // Compute safe horizontal framing from the actual subject bounds.
  const ballBounds = new THREE.Box3();
  for (const mesh of assets.spheresGroup.children) {
    if (mesh.material === assets.specimenTarget.mat) ballBounds.expandByObject(mesh);
  }
  function fitFov() {
    const halfWidth = ballBounds.getSize(new THREE.Vector3()).x / 2;
    const ballDistance = STAGES['2a'].cameraPos[2] - ballBounds.max.z;
    const required = sceneMode === 'spheres' ? halfWidth / ballDistance / 0.92
      : ['sandbox', 'summary'].includes(currentStageId) ? 0.40 : 0;
    const baseFov = sceneMode === 'spheres' ? 31 : required > 0 ? 41 : 38;
    camera.fov = Math.max(baseFov, THREE.MathUtils.radToDeg(2 * Math.atan(required / camera.aspect)));
    camera.updateProjectionMatrix();
  }

  function setCamera(pos, target) {
    // Flush pending pan and rotation *before* placing the camera.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damping;
    fitFov();
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
  }

  function setSplitRatio(r) {
    dirty = true;
    splitRatio = THREE.MathUtils.clamp(r, 0.1, 0.9);
    const pct = Math.round(splitRatio * 100);
    splitDivider.style.left = `${splitRatio * 100}%`;
    splitDivider.setAttribute('aria-valuenow', String(pct));
  }

  function setStage(stageId) {
    if (!STAGE_ORDER.includes(stageId)) return;
    currentStageId = stageId;
    if (window.scrollY > 0) window.scrollTo(0, 0);
    isHoldingBefore = false;

    hasAppliedFix = false;
    if (stageId !== 'sandbox') freezeWater = true;
    if (stageId === 'sandbox') {
      viewMode = 'split';
      leftState = { ...AI_DEFAULT_STATE };
      rightState = { ...POLISHED_STATE };
      setSplitRatio(0.5);
      sceneMode = 'pavilion';
      setCamera(STAGES.summary.cameraPos, STAGES.summary.cameraTarget);
      syncUI();
      return;
    }

    const cfg = STAGES[stageId];
    sceneMode = cfg.scene;
    if (cfg.scene === 'spheres') {
      sphereSpecimen = cfg.defaultSpecimen || 'tile';
      assets.setSphereSpecimen(sphereSpecimen);
    }
    setCamera(cfg.cameraPos, cfg.cameraTarget);
    setSplitRatio(0.5);

    leftState = { ...cfg.before };
    if (stageId === 'summary') {
      hasAppliedFix = true;
      viewMode = 'split';
      rightState = { ...cfg.after };
    } else {
      hasAppliedFix = false;
      viewMode = 'single';
      rightState = { ...cfg.before };
    }

    syncUI();
  }

  function triggerPrimaryFix() {
    if (currentStageId === 'sandbox') return;
    const cfg = STAGES[currentStageId];

    if (currentStageId === 'summary') return setStage('summary');
    if (hasAppliedFix && atTarget(cfg)) return setStage(currentStageId);
    hasAppliedFix = true;
    viewMode = 'split';
    setSplitRatio(0.5);
    rightState = { ...cfg.after, exposure: leftState.exposure };
    syncUI();
  }

  function atTarget(cfg) {
    return isExactState(rightState, { ...cfg.after, exposure: leftState.exposure });
  }

  function syncUI() {
    dirty = true;
    const isSandbox = currentStageId === 'sandbox';
    const isSummary = currentStageId === 'summary';

    promptPanel.hidden = !(isSummary || isSandbox);
    document.getElementById('step-bar').hidden = isSandbox;
    document.getElementById('diff-strip').hidden = isSandbox || !hasAppliedFix;
    document.getElementById('conditions-label').textContent = isSummary ? '其他变化' : '两侧相同的设置';
    navBtnGuided.classList.toggle('is-active', !isSandbox);
    navBtnSandbox.classList.toggle('is-active', isSandbox);

    const activeIdx = STAGE_ORDER.indexOf(currentStageId);
    stepPills.forEach((pill) => {
      const pid = pill.dataset.stage;
      const pIdx = STAGE_ORDER.indexOf(pid);
      const active = pid === currentStageId || (pid.endsWith('a') && pid[0] === currentStageId[0]);
      pill.classList.toggle('is-active', active);
      if (active) pill.setAttribute('aria-current', 'step');
      else pill.removeAttribute('aria-current');
      pill.classList.toggle('is-done', !isSandbox && !active && pIdx < activeIdx);
    });

    viewportWrap.classList.toggle('sticky-canvas', isSandbox);
    viewportWrap.classList.toggle('overview', isSummary);
    document.querySelector('.guided-actions').classList.toggle('has-comparison', hasAppliedFix);
    sandboxToolbar.hidden = !isSandbox;
    guidedDock.hidden = isSandbox;
    sandboxDock.hidden = !isSandbox;

    if (assets.pavilionGroup.visible !== (sceneMode === 'pavilion')) renderer.shadowMap.needsUpdate = true;
    scene.environment = sceneMode === 'spheres' ? studioEnvironment : assets.envTex;
    assets.pavilionGroup.visible = sceneMode === 'pavilion';
    assets.spheresGroup.visible = sceneMode === 'spheres';
    specimenLegend.hidden = sceneMode !== 'spheres';
    specimenLegendText.textContent = `双球同材质：${SPECIMEN_META[sphereSpecimen].label} · 中央小金球为真金属参照`;

    // Viewport overlays
    holdBadge.hidden = !isHoldingBefore;
    if (isHoldingBefore) {
      splitOverlay.hidden = true;
      singleBadge.hidden = true;
      viewportHint.hidden = true;
    } else {
      splitOverlay.hidden = viewMode !== 'split';
      singleBadge.hidden = viewMode !== 'single';
      viewportHint.hidden = viewMode !== 'split';
    }

    splitDivider.classList.toggle('above-subject', currentStageId === '3b' || sceneMode === 'spheres');
    const rightDot = document.querySelector('#split-right-badge .badge-dot');
    if (isSandbox) {
      const isLeftAi = isExactState(leftState, AI_DEFAULT_STATE);
      splitLeftText.textContent = isLeftAi ? '左：问题示例' : '左：修复前';


      const singleIsDefault = isExactState(rightState, AI_DEFAULT_STATE);
      const singleIsPolished = isExactState(rightState, POLISHED_STATE);
      splitRightText.textContent = singleIsPolished ? '右：精修预设' : singleIsDefault ? '右：同左侧' : '右：自定义';
      rightDot.className = 'badge-dot ' + (singleIsPolished ? 'dot-after' : 'dot-before');
      singleBadgeDot.className = `badge-dot ${singleIsPolished ? 'dot-after' : 'dot-before'}`;
      singleBadgeText.textContent = singleIsPolished
        ? '当前：精修预设'
        : singleIsDefault
          ? '当前：问题示例'
          : '当前：自定义参数';

      sbPresetAi.classList.toggle('is-active', singleIsDefault);
      sbPresetPolished.classList.toggle('is-active', singleIsPolished);
      sbViewSplit.classList.toggle('is-active', viewMode === 'split');
      sbViewSingle.classList.toggle('is-active', viewMode === 'single');
      sbScenePavilion.classList.toggle('is-active', sceneMode === 'pavilion');
      sbSceneSpheres.classList.toggle('is-active', sceneMode === 'spheres');
      sbSpecimenWrap.hidden = sceneMode !== 'spheres';
      sbToggleWater.hidden = sceneMode !== 'pavilion';
      sbToggleWater.textContent = freezeWater ? '开启水波' : '暂停水波';

      Object.keys(sbInputs).forEach((k) => {
        sbInputs[k].value = rightState[k];
        sbVals[k].textContent = formatParamValue(k, rightState[k]);
      });

      sbTmBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.sbTm === rightState.toneMapping));
      sbSpecimenBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.sbSpecimen === sphereSpecimen));
      sbStateBadge.textContent = singleIsPolished ? '精修预设' : singleIsDefault ? '问题示例' : '自定义参数';
      return;
    }

    // Guided Stages 1..4 & Summary
    const cfg = STAGES[currentStageId];
    stageKicker.textContent = cfg.kicker;
    stageDiffChip.textContent = cfg.diffChip;
    guidedQuestion.textContent = cfg.question;

    const target = !isSummary && atTarget(cfg);
    const same = isExactState(leftState, rightState);
    const status = same ? '同左侧' : target ? '已修复' : '自定义';
    btnPrimaryFix.textContent = isSummary ? '重置全景' : target ? '重新观察' : cfg.ctaBefore;
    btnPrimaryFix.classList.toggle('is-applied', target || isSummary);
    btnHoldBefore.hidden = !hasAppliedFix;
    btnPrevStage.disabled = activeIdx <= 0;
    btnNextStage.textContent = isSummary ? '自由实验 →' : currentStageId === '4' ? '综合对比 →'
      : currentStageId.endsWith('a') ? '下一步 →' : '下一关 →';
    btnNextStage.className = target || isSummary ? 'btn-primary' : 'btn-secondary';
    splitLeftText.textContent = isSummary ? '左：问题示例' : '左：修复前';
    splitRightText.textContent = isSummary ? '右：精修预设' : '右：' + status;
    rightDot.className = 'badge-dot ' + (target || isSummary ? 'dot-after' : 'dot-before');
    singleBadgeDot.className = 'badge-dot dot-before';
    singleBadgeText.textContent = hasAppliedFix ? '当前：' + status : '修复前';

    // Tuner visibility & values
    if (!cfg.tuner || !hasAppliedFix) {
      stageTuner.hidden = true;
    } else {
      stageTuner.hidden = false;
      if (cfg.tuner.type === 'color') {
        tunerSpecimens.hidden = true;
        tunerSliderWrap.hidden = true;
        tunerColorWrap.hidden = false;
        stage4TmBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.tm === rightState.toneMapping));
        stage4ExposureSlider.value = rightState.exposure;
        stage4ExposureVal.textContent = Number(rightState.exposure).toFixed(2);
      } else {
        tunerColorWrap.hidden = true;
        tunerSliderWrap.hidden = false;
        tunerSpecimens.hidden = !cfg.tuner.showSpecimens;
        specimenBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.specimen === sphereSpecimen));
        tunerSliderLabel.textContent = cfg.tuner.label;
        guidedSlider.min = cfg.tuner.min;
        guidedSlider.max = cfg.tuner.max;
        guidedSlider.step = cfg.tuner.step;
        guidedSlider.value = rightState[cfg.tuner.key];
        tunerSliderVal.textContent = formatParamValue(cfg.tuner.key, rightState[cfg.tuner.key]);
      }
    }

    // Factual Diff Readout Strip
    if (isSummary) {
      readoutLeft.textContent = `自发光 ${leftState.emission.toFixed(2)} · 金属度 ${leftState.metalness.toFixed(2)} · 细节 0%`;
      readoutRight.textContent = `自发光 ${rightState.emission.toFixed(2)} · 金属度 ${rightState.metalness.toFixed(2)} · 细节 100%`;
      readoutInvariant.textContent = '补光 1.40 → 0.28 · 接触阴影 0 → 100% · Linear 1.18 → AgX 1.05';
    } else {
      const k = cfg.allowedDiffKeys[0];
      const extraExp = currentStageId === '4' ? ` · 曝光 ${rightState.exposure.toFixed(2)}` : '';
      readoutLeft.textContent = `${PARAM_LABEL[k]} ${formatParamValue(k, leftState[k])}${extraExp}`;
      readoutRight.textContent = `${PARAM_LABEL[k]} ${formatParamValue(k, rightState[k])}${extraExp}`;
      readoutInvariant.textContent = cfg.invariantText;
    }

  
  }

  // Event Bindings
  navBtnGuided.addEventListener('click', () => {
    setStage(currentStageId === 'sandbox' ? '1' : currentStageId);
  });
  navBtnSandbox.addEventListener('click', () => setStage('sandbox'));

  stepPills.forEach((pill) => {
    pill.addEventListener('click', () => setStage(pill.dataset.stage));
  });

  btnPrimaryFix.addEventListener('click', triggerPrimaryFix);

  btnPrevStage.addEventListener('click', () => {
    const idx = STAGE_ORDER.indexOf(currentStageId);
    if (idx > 0) setStage(STAGE_ORDER[idx - 1]);
  });
  btnNextStage.addEventListener('click', () => {
    const idx = STAGE_ORDER.indexOf(currentStageId);
    if (idx < STAGE_ORDER.length - 1) setStage(STAGE_ORDER[idx + 1]);
  });

  // Hold-before blink comparison (with pointercancel & lostpointercapture safety)
  const releaseHold = () => {
    if (!isHoldingBefore) return;
    isHoldingBefore = false;
    syncUI();
  };
  btnHoldBefore.addEventListener('pointerdown', (e) => {
    isHoldingBefore = true;
    try { btnHoldBefore.setPointerCapture(e.pointerId); } catch {}
    syncUI();
  });
  btnHoldBefore.addEventListener('pointerup', releaseHold);
  btnHoldBefore.addEventListener('pointercancel', releaseHold);
  btnHoldBefore.addEventListener('lostpointercapture', releaseHold);
  btnHoldBefore.addEventListener('blur', releaseHold);
  btnHoldBefore.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      isHoldingBefore = true;
      syncUI();
    }
  });
  btnHoldBefore.addEventListener('keyup', releaseHold);

  // Guided Tuner Events
  guidedSlider.addEventListener('input', (e) => {
    const cfg = STAGES[currentStageId];
    if (!cfg || !cfg.tuner || cfg.tuner.type !== 'slider') return;
    rightState[cfg.tuner.key] = parseFloat(e.target.value);
    syncUI();
  });

  specimenBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sphereSpecimen = btn.dataset.specimen;
      assets.setSphereSpecimen(sphereSpecimen);
      syncUI();
    });
  });

  stage4TmBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      rightState.toneMapping = btn.dataset.tm;
      syncUI();
    });
  });

  // Stage 4 exposure slider locks both sides to the SAME exposure so comparison stays fair
  stage4ExposureSlider.addEventListener('input', (e) => {
    const exp = parseFloat(e.target.value);
    leftState.exposure = exp;
    rightState.exposure = exp;
    syncUI();
  });

  // Sandbox Events
  sbPresetAi.addEventListener('click', () => {
    rightState = { ...AI_DEFAULT_STATE };
    syncUI();
  });
  sbPresetPolished.addEventListener('click', () => {
    rightState = { ...POLISHED_STATE };
    syncUI();
  });
  sbViewSplit.addEventListener('click', () => {
    viewMode = 'split';
    syncUI();
  });
  sbViewSingle.addEventListener('click', () => {
    viewMode = 'single';
    syncUI();
  });
  sbScenePavilion.addEventListener('click', () => {
    sceneMode = 'pavilion';
    setCamera(STAGES.summary.cameraPos, STAGES.summary.cameraTarget);
    syncUI();
  });
  sbSceneSpheres.addEventListener('click', () => {
    sceneMode = 'spheres';
    setCamera(STAGES['2a'].cameraPos, STAGES['2a'].cameraTarget);
    syncUI();
  });
  sbResetCam.addEventListener('click', () => {
    const camCfg = sceneMode === 'spheres' ? STAGES['2a'] : STAGES.summary;
    setCamera(camCfg.cameraPos, camCfg.cameraTarget);
  });
  sbToggleWater.addEventListener('click', () => {
    freezeWater = !freezeWater;
    syncUI();
  });

  Object.keys(sbInputs).forEach((k) => {
    sbInputs[k].addEventListener('input', (e) => {
      rightState[k] = parseFloat(e.target.value);
      syncUI();
    });
  });
  sbTmBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      rightState.toneMapping = btn.dataset.sbTm;
      syncUI();
    });
  });
  sbSpecimenBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sphereSpecimen = btn.dataset.sbSpecimen;
      assets.setSphereSpecimen(sphereSpecimen);
      syncUI();
    });
  });

  // Split Divider Drag & Keyboard Accessibility (with pointercancel & aria-valuenow sync)
  let draggingDivider = false;
  function updateSplitFromClientX(clientX) {
    const rect = viewportWrap.getBoundingClientRect();
    setSplitRatio((clientX - rect.left) / Math.max(1, rect.width));
  }
  const stopDividerDrag = (e) => {
    if (!draggingDivider) return;
    draggingDivider = false;
    try { splitDivider.releasePointerCapture(e.pointerId); } catch {}
  };
  splitDivider.addEventListener('pointerdown', (e) => {
    draggingDivider = true;
    try { splitDivider.setPointerCapture(e.pointerId); } catch {}
    e.stopPropagation();
  });
  splitDivider.addEventListener('pointermove', (e) => {
    if (!draggingDivider) return;
    updateSplitFromClientX(e.clientX);
  });
  splitDivider.addEventListener('pointerup', stopDividerDrag);
  splitDivider.addEventListener('pointercancel', stopDividerDrag);
  splitDivider.addEventListener('lostpointercapture', () => {
    draggingDivider = false;
  });
  splitDivider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplitRatio(splitRatio - 0.05);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplitRatio(splitRatio + 0.05);
    }
  });

  // Copy Prompt Button
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2500);
  }
  document.getElementById('btn-copy-prompt').addEventListener('click', async () => {
    const text = document.getElementById('prompt-code').textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast('已复制通用提示词，可直接贴给你的 AI Agent');
  });

  // Responsive Viewport Sizing
  let viewW = 800;
  let viewH = 500;
  function resizeViewport() {
    dirty = true;
    const rect = viewportWrap.getBoundingClientRect();
    viewW = Math.max(100, Math.round(rect.width));
    viewH = Math.max(100, Math.round(rect.height));
    renderer.setSize(viewW, viewH, false);
    camera.aspect = viewW / viewH;
    fitFov();
  }
  const ro = new ResizeObserver(resizeViewport);
  ro.observe(viewportWrap);
  resizeViewport();

  // Initialize on Stage 1
  setStage('1');

  // Cache a low-resolution planar reflection for each side. Ripples only perturb
  // the lookup, so a stationary camera needs no extra scene passes per frame.
  const reflections = [0, 1].map(() => ({
    target: new THREE.WebGLRenderTarget(384, 224, { type: THREE.HalfFloatType }),
    matrix: new THREE.Matrix4(), key: '',
  }));
  const reflected = camera.clone();
  const mirrorMap = { value: null }, mirrorProjection = { value: null };
  assets.materials.water.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { mirrorMap, mirrorProjection });
    shader.vertexShader = 'uniform mat4 mirrorProjection; varying vec4 mirrorCoord;\n' +
      shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n mirrorCoord = mirrorProjection * modelMatrix * vec4(transformed,1.0);');
    shader.fragmentShader = 'uniform sampler2D mirrorMap; varying vec4 mirrorCoord;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', [
        'vec2 tc = mirrorCoord.xy / mirrorCoord.w * 0.5 + 0.5;',
        'vec3 wave = inverseTransformDirection(normal, viewMatrix);',
        'vec3 reflection = texture2D(mirrorMap, tc + wave.xz * 0.035).rgb;',
        'float fresnel = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)),0.0,1.0), 5.0);',
        'outgoingLight = mix(outgoingLight, reflection, 0.18 + 0.68 * fresnel);',
        '#include <opaque_fragment>'
      ].join('\n'));
  };
  function preparePass(state, slot) {
    applyParams(state);
    if (sceneMode !== 'pavilion') return;
    const cache = reflections[slot];
    const key = [camera.position.toArray().map(v => v.toFixed(5)), controls.target.toArray().map(v => v.toFixed(5)), camera.fov, camera.aspect,
      state.emission, state.metalness, state.detail, state.ambient, state.contactShadow].join(',');
    mirrorMap.value = cache.target.texture;
    mirrorProjection.value = cache.matrix;
    if (key === cache.key) return;
    // Reuse the paired texture and projector between drag samples. Always
    // refresh on release, including the last frame of inertial movement.
    if (orbitActive && cache.key && framesRendered % 3 !== 0) return;
    mirrorUpdates++;
    reflected.copy(camera);
    reflected.position.y *= -1;
    reflected.up.set(0,-1,0);
    reflected.lookAt(controls.target.x, -controls.target.y, controls.target.z);
    reflected.updateMatrixWorld();
    // Replace the near plane in mirror space with the pond surface (y = 0).
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
      .applyMatrix4(reflected.matrixWorldInverse);
    const clip = new THREE.Vector4(...plane.normal.toArray(), plane.constant);
    const corner = new THREE.Vector4(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
      .applyMatrix4(reflected.projectionMatrixInverse);
    const denominator = clip.dot(corner);
    if (denominator > 1e-6) {
      clip.multiplyScalar(2 / denominator);
      const p = reflected.projectionMatrix.elements;
      p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w;
      reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert();
    }
    cache.matrix.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse);
    assets.pondWater.visible = assets.pondBed.visible = false;
    try {
      renderer.setRenderTarget(cache.target);
      renderer.render(scene, reflected);
    } finally {
      renderer.setRenderTarget(null);
      assets.pondWater.visible = assets.pondBed.visible = true;
    }
    cache.key = key;
  }

  // Render Loop
  let lastT = performance.now();
  let framesRendered = 0;
  function renderFrame() {
    framesRendered++;
    dirty = false;
    if (!isHoldingBefore && viewMode === 'split') {
      const splitPx = Math.round(viewW * splitRatio);
      renderer.setScissorTest(true);

      preparePass(leftState, 0);
      renderer.setViewport(0, 0, viewW, viewH);
      renderer.setScissor(0, 0, splitPx, viewH);
      renderer.render(scene, camera);

      preparePass(rightState, 1);
      renderer.setViewport(0, 0, viewW, viewH);
      renderer.setScissor(splitPx, 0, Math.max(1, viewW - splitPx), viewH);
      renderer.render(scene, camera);

      renderer.setScissorTest(false);
    } else {
      renderer.setScissorTest(false);
      preparePass(isHoldingBefore ? leftState : rightState, isHoldingBefore ? 0 : 1);
      renderer.setViewport(0, 0, viewW, viewH);
      renderer.render(scene, camera);
    }
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const rippling = !freezeWater && sceneMode === 'pavilion';
    if (rippling) {
      assets.materials.water.bumpMap.offset.x += dt * 0.012;
      assets.materials.water.bumpMap.offset.y += dt * 0.008;
    }

    controls.update();
    if (dirty || rippling) renderFrame();
  }
  requestAnimationFrame(animate);

  // Full Verification & Debug API
  window.__LAB_DEBUG__ = {
    getSnapshot: () => ({
      stageId: currentStageId,
      hasAppliedFix,
      isHoldingBefore,
      viewMode,
      sceneMode,
      sphereSpecimen,
      splitRatio,
      freezeWater,
      leftState: { ...leftState },
      rightState: { ...rightState },
      cameraPos: camera.position.toArray(),
      cameraTarget: controls.target.toArray(),
      fov: camera.fov,
      allowedDiffKeys: STAGES[currentStageId]?.allowedDiffKeys || Object.keys(POLISHED_STATE),
      ui: {
        readoutLeft: readoutLeft.textContent,
        readoutRight: readoutRight.textContent,
        splitLeftText: splitLeftText.textContent,
        splitRightText: splitRightText.textContent,
        singleBadgeText: singleBadgeText.textContent,
      },
    }),
    getSpecimen: () => {
      const { mat, baseRough, baseBump } = assets.specimenTarget;
      const maps = {};
      for (const key of ['map','bumpMap','roughnessMap']) {
        maps[key] = Object.keys(assets.specimens).find(k => assets.specimens[k][key] === mat[key]);
      }
      return { maps, baseRough, baseBump, roughness: mat.roughness, bump: mat.bumpScale, detail: surfaceDetail.value };
    },
    getRig: () => Object.values(assets.rig).map(m => [m.metalness, m.roughness, m.bumpScale, m.emissiveIntensity]),
    getSceneStats: () => ({ viewW, viewH, framesRendered, mirrorUpdates, capture: renderer.getContext().getContextAttributes().preserveDrawingBuffer, triangles: renderer.info.render.triangles }),
    setFreezeWater: (val) => {
      freezeWater = Boolean(val);
      syncUI();
      renderFrame();
    },
    setStage: (id) => {
      setStage(id);
      renderFrame();
    },
    triggerPrimaryFix: () => {
      triggerPrimaryFix();
      renderFrame();
    },
    setHoldBefore: (val) => {
      isHoldingBefore = Boolean(val);
      syncUI();
      renderFrame();
    },
    setViewMode: (m) => {
      viewMode = m;
      syncUI();
      renderFrame();
    },
    setSplitRatio: (r) => {
      setSplitRatio(r);
      renderFrame();
    },
    setLeftAndRightStates: (l, r) => {
      leftState = { ...leftState, ...l };
      rightState = { ...rightState, ...r };
      syncUI();
      renderFrame();
    },
    setSphereSpecimen: (s) => {
      sphereSpecimen = s;
      assets.setSphereSpecimen(s);
      syncUI();
      renderFrame();
    },
    renderNow: () => renderFrame(),
  };
})();
