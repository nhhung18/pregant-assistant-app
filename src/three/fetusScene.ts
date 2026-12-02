/**
 * Cảnh 3D em bé trong bụng mẹ.
 *
 * - Phôi thai (≤ 8 tuần): dựng trực tiếp (thân cong chữ C).
 * - Thai nhi (≥ 9 tuần): ưu tiên model .glb chuyên nghiệp nếu khai báo trong
 *   public/models/fetus/manifest.json (xem fetusGlb.ts); nếu không, dùng lưới da liền mạch
 *   dựng từ SDF trong Web Worker (fetusSdf.ts) với shader da (fetusSkin.ts).
 * - Bao gồm: thành tử cung, túi ối, nhau thai, dây rốn, túi noãn hoàng (sớm),
 *   hạt lơ lửng trong nước ối.
 * - Đây là mô hình minh họa, KHÔNG theo tỉ lệ y khoa chính xác.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { requestFetusMesh } from './fetusMeshClient';
import { buildSdfFetus, SdfFetus } from './fetusSkin';
import { findGlbEntry, loadFetusManifest, loadGlbFetus } from './fetusGlb';

export interface FetusSceneController {
  setWeek: (week: number) => void;
  setPaused: (paused: boolean) => void;
  resetView: () => void;
  setAutoRotate: (enabled: boolean) => void;
  /** Bay camera tới gần khuôn mặt em bé */
  focusFace: () => void;
  dispose: () => void;
}

export interface FetusSceneOptions {
  reducedMotion?: boolean;
  autoRotate?: boolean;
  /** Báo trạng thái đang tạo/tải mô hình chi tiết */
  onLoadingChange?: (loading: boolean) => void;
}

const SAC_RADIUS = 1.25;
const MIN_WEEK = 5;
const MAX_WEEK = 40;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

interface SweepOptions {
  tubular?: number;
  radial?: number;
  /** Hệ số dẹt theo trục "side" (ngang) */
  sx?: number | ((t: number) => number);
  /** Hệ số dẹt theo trục "normal" (trước-sau) */
  sy?: number | ((t: number) => number);
  /** Vector gợi ý để dựng khung (không song song với đường cong) */
  hint?: THREE.Vector3;
  capStart?: boolean;
  capEnd?: boolean;
}

/**
 * Quét một tiết diện ellipse dọc theo đường cong với bán kính thay đổi,
 * hai đầu được bo tròn bán cầu → tạo hình khối hữu cơ (thân, tay, chân, dây rốn).
 */
function sweepGeometry(
  points: THREE.Vector3[],
  radius: (t: number) => number,
  opts: SweepOptions = {},
): THREE.BufferGeometry {
  const tubular = opts.tubular ?? 48;
  const radial = opts.radial ?? 24;
  const hint = (opts.hint ?? v3(1, 0, 0)).clone().normalize();
  const capStart = opts.capStart ?? true;
  const capEnd = opts.capEnd ?? true;
  const sxf = typeof opts.sx === 'function' ? opts.sx : () => (opts.sx as number | undefined) ?? 1;
  const syf = typeof opts.sy === 'function' ? opts.sy : () => (opts.sy as number | undefined) ?? 1;

  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const length = curve.getLength();
  const r0 = radius(0);
  const r1 = radius(1);

  const effRadius = (t: number) => {
    let r = radius(t);
    const s = t * length;
    if (capStart && r0 > 0 && s < r0) {
      const k = (r0 - s) / r0;
      r *= Math.sqrt(Math.max(0, 1 - k * k));
    }
    const e = (1 - t) * length;
    if (capEnd && r1 > 0 && e < r1) {
      const k = (r1 - e) / r1;
      r *= Math.sqrt(Math.max(0, 1 - k * k));
    }
    return r;
  };

  // Lấy mẫu dày hơn ở hai đầu để phần bo tròn mượt
  const ts: number[] = [];
  for (let i = 0; i <= tubular; i++) {
    const u = i / tubular;
    ts.push(0.5 - 0.5 * Math.cos(Math.PI * u) * 0.35 + (u - 0.5) * 0.65);
  }
  ts[0] = 0;
  ts[ts.length - 1] = 1;

  const positions: number[] = [];
  const indices: number[] = [];
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const side = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const alt = v3(0, 0, 1);
  let prevSide: THREE.Vector3 | null = null;

  // Ring 0 và ring cuối là điểm cực
  const ringStart: number[] = [];
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i];
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    // "side" = hint chiếu vuông góc với tiếp tuyến (sx áp dụng theo trục này)
    side.copy(hint).addScaledVector(T, -T.dot(hint));
    if (side.lengthSq() < 1e-4) side.copy(alt).addScaledVector(T, -T.dot(alt));
    side.normalize();
    // Giữ hướng nhất quán, tránh lật khung
    if (prevSide && side.dot(prevSide) < 0) side.negate();
    prevSide = side.clone();
    nrm.crossVectors(T, side).normalize();

    const isPole = (i === 0 && capStart) || (i === ts.length - 1 && capEnd);
    ringStart.push(positions.length / 3);
    if (isPole) {
      positions.push(P.x, P.y, P.z);
      continue;
    }
    const r = effRadius(t);
    const sx = sxf(t);
    const sy = syf(t);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a) * r * sx;
      const s = Math.sin(a) * r * sy;
      positions.push(
        P.x + side.x * c + nrm.x * s,
        P.y + side.y * c + nrm.y * s,
        P.z + side.z * c + nrm.z * s,
      );
    }
  }

  const ringSize = (i: number) =>
    ((i === 0 && capStart) || (i === ts.length - 1 && capEnd) ? 1 : radial);

  for (let i = 0; i < ts.length - 1; i++) {
    const a0 = ringStart[i];
    const b0 = ringStart[i + 1];
    const sa = ringSize(i);
    const sb = ringSize(i + 1);
    for (let j = 0; j < radial; j++) {
      const j1 = (j + 1) % radial;
      if (sa === 1) {
        indices.push(a0, b0 + j1, b0 + j);
      } else if (sb === 1) {
        indices.push(a0 + j, a0 + j1, b0);
      } else {
        indices.push(a0 + j, a0 + j1, b0 + j);
        indices.push(a0 + j1, b0 + j1, b0 + j);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Ellipsoid mesh tiện dụng */
function ellipsoid(
  material: THREE.Material,
  rx: number,
  ry: number,
  rz: number,
  pos: THREE.Vector3,
  seg = 24,
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.75)));
  const m = new THREE.Mesh(geo, material);
  m.scale.set(rx, ry, rz);
  m.position.copy(pos);
  return m;
}

/** Profile bán kính nội suy tuyến tính từ các mốc [t, r] */
function profile(stops: [number, number][]): (t: number) => number {
  return (t: number) => {
    if (t <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      const [t1, r1] = stops[i];
      const [t0, r0] = stops[i - 1];
      if (t <= t1) {
        const k = (t - t0) / (t1 - t0);
        const s = k * k * (3 - 2 * k);
        return r0 + (r1 - r0) * s;
      }
    }
    return stops[stops.length - 1][1];
  };
}

/* ------------------------------------------------------------------ */
/* Textures                                                            */
/* ------------------------------------------------------------------ */

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawVeins(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  w: number,
  h: number,
  count: number,
  colors: string[],
  baseWidth: number,
) {
  const branch = (x: number, y: number, ang: number, width: number, depth: number) => {
    if (depth <= 0 || width < 0.4) return;
    const segs = 6 + Math.floor(rand() * 8);
    ctx.lineWidth = width;
    ctx.strokeStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < segs; i++) {
      ang += (rand() - 0.5) * 0.7;
      const len = 6 + rand() * 14;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      ctx.lineTo(x, y);
      if (rand() < 0.22) {
        ctx.stroke();
        branch(x, y, ang + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.6), width * 0.62, depth - 1);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
    branch(x, y, ang + (rand() - 0.5) * 0.8, width * 0.75, depth - 1);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < count; i++) {
    branch(rand() * w, rand() * h, rand() * Math.PI * 2, baseWidth * (0.6 + rand() * 0.8), 5);
  }
}

function makeWombTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(20260418);

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#4a1610');
  g.addColorStop(0.5, '#7a3424');
  g.addColorStop(1, '#3a120c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Mảng sáng tối mềm như mô cơ
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 20 + rand() * 90;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() < 0.5;
    rg.addColorStop(0, light ? 'rgba(220,110,110,0.18)' : 'rgba(40,0,10,0.22)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Vẽ gân lên canvas phụ rồi làm mờ một lần (filter trên từng nét rất chậm)
  const veins = document.createElement('canvas');
  veins.width = w;
  veins.height = h;
  const vctx = veins.getContext('2d')!;
  drawVeins(vctx, rand, w, h, 18, ['rgba(40,5,20,0.55)', 'rgba(90,15,40,0.5)', 'rgba(50,15,60,0.4)'], 3);
  drawVeins(vctx, rand, w, h, 24, ['rgba(220,120,120,0.14)', 'rgba(255,160,150,0.1)'], 1.4);
  ctx.filter = 'blur(1.5px)';
  ctx.drawImage(veins, 0, 0);
  ctx.filter = 'none';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makePlacentaTexture(): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(777);
  ctx.fillStyle = '#7d1f2c';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 220; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 8 + rand() * 30;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rand() < 0.5 ? 'rgba(180,60,70,0.35)' : 'rgba(50,5,15,0.35)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  drawVeins(ctx, rand, s, s, 30, ['rgba(60,15,60,0.8)', 'rgba(150,30,50,0.8)'], 3.5);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDotTexture(): THREE.CanvasTexture {
  const s = 64;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,240,230,1)');
  g.addColorStop(0.35, 'rgba(255,210,200,0.45)');
  g.addColorStop(1, 'rgba(255,200,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

/** Thêm ánh viền (rim) ấm để giả lập tán xạ dưới da (subsurface). */
function withRim(mat: THREE.MeshPhysicalMaterial, rimColor: THREE.Color, strength: number) {
  const uniforms = {
    uRimColor: { value: rimColor },
    uRimStrength: { value: strength },
  };
  mat.userData.rim = uniforms;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = uniforms.uRimColor;
    shader.uniforms.uRimStrength = uniforms.uRimStrength;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform vec3 uRimColor;\nuniform float uRimStrength;\nvoid main() {',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        totalEmissiveRadiance += uRimColor * pow(rimF, 2.2) * uRimStrength;`,
      );
  };
  mat.customProgramCacheKey = () => 'fetus-rim';
  return mat;
}

interface StageMaterials {
  skin: THREE.MeshPhysicalMaterial;
  skinDark: THREE.MeshPhysicalMaterial;
  lips: THREE.MeshPhysicalMaterial;
  heart: THREE.MeshPhysicalMaterial;
  eye: THREE.MeshStandardMaterial;
  cord: THREE.MeshPhysicalMaterial;
  vesselA: THREE.MeshStandardMaterial;
  vesselV: THREE.MeshStandardMaterial;
  yolk: THREE.MeshPhysicalMaterial;
}

function makeStageMaterials(week: number): StageMaterials {
  // Sớm: hồng đỏ trong mờ; muộn: hồng đào, đầy đặn hơn
  const k = smooth(6, 36, week);
  const skinColor = new THREE.Color('#e88f8a').lerp(new THREE.Color('#e8a088'), k);
  const sheenColor = new THREE.Color('#ffb3a8').lerp(new THREE.Color('#ffc8b0'), k);
  const rimColor = new THREE.Color('#ff5a4a').lerp(new THREE.Color('#ff8a66'), k);

  const skin = withRim(
    new THREE.MeshPhysicalMaterial({
      color: skinColor,
      roughness: lerp(0.38, 0.55, k),
      sheen: 1,
      sheenColor,
      sheenRoughness: 0.45,
      clearcoat: lerp(0.45, 0.15, k),
      clearcoatRoughness: 0.4,
      emissive: new THREE.Color('#5a1010').lerp(new THREE.Color('#3a1008'), k),
      emissiveIntensity: 0.6,
      envMapIntensity: 0.5,
    }),
    rimColor,
    lerp(0.9, 0.55, k),
  );

  const skinDark = skin.clone();
  skinDark.color = skinColor.clone().multiplyScalar(0.82);
  withRim(skinDark, rimColor, lerp(0.9, 0.55, k));

  const lips = skin.clone();
  lips.color = new THREE.Color('#d9787a');
  withRim(lips, rimColor, 0.5);

  const heart = new THREE.MeshPhysicalMaterial({
    color: '#b8323d',
    roughness: 0.35,
    emissive: '#5a0a12',
    emissiveIntensity: 0.6,
    clearcoat: 0.6,
  });

  const eye = new THREE.MeshStandardMaterial({ color: '#2b0f14', roughness: 0.4 });

  const cord = new THREE.MeshPhysicalMaterial({
    color: '#efd2d2',
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    sheen: 0.6,
    sheenColor: new THREE.Color('#ffffff'),
  });
  const vesselA = new THREE.MeshStandardMaterial({ color: '#b02a3a', roughness: 0.45 });
  const vesselV = new THREE.MeshStandardMaterial({ color: '#5a3a8a', roughness: 0.45 });

  const yolk = new THREE.MeshPhysicalMaterial({
    color: '#f2c98a',
    roughness: 0.3,
    transparent: true,
    opacity: 0.85,
    clearcoat: 0.8,
    emissive: '#5a3010',
    emissiveIntensity: 0.4,
  });

  return { skin, skinDark, lips, heart, eye, cord, vesselA, vesselV, yolk };
}

/* ------------------------------------------------------------------ */
/* Fetus builders                                                      */
/* ------------------------------------------------------------------ */

interface BuiltFetus {
  root: THREE.Group;
  /** Điểm gắn dây rốn (toạ độ local của root) */
  cordAnchor: THREE.Vector3;
  /** Nhóm dùng cho hiệu ứng xuất hiện khi đổi tuần */
  appear?: THREE.Group;
  anim: {
    head?: THREE.Object3D;
    torso?: THREE.Object3D;
    legs: THREE.Object3D[];
    arms: THREE.Object3D[];
    heart?: THREE.Object3D;
  };
  materials: StageMaterials;
  /** Thai nhi SDF: xương + shader */
  sdf?: SdfFetus;
  /** Model GLB có animation */
  mixer?: THREE.AnimationMixer | null;
  /** Khuôn mặt (toạ độ local của root) để xem cận */
  face?: { center: THREE.Vector3; forward: THREE.Vector3; up: THREE.Vector3; radius: number };
  /** Ghi đè tỉ lệ lấp đầy túi ối */
  fill?: number;
  dispose?: () => void;
}

/** Phôi thai 5–8 tuần: thân cong hình chữ C, có đuôi, mầm chi, tim nhô. */
function buildEmbryo(week: number): BuiltFetus {
  const mats = makeStageMaterials(week);
  const root = new THREE.Group();
  const g = smooth(5, 9, week); // tiến độ trong giai đoạn phôi

  // Đường cong chữ C trong mặt phẳng YZ
  const R = 0.4;
  const startA = THREE.MathUtils.degToRad(lerp(60, 75, g));
  const endA = THREE.MathUtils.degToRad(lerp(335, 290, g)); // đuôi ngắn lại
  const pts: THREE.Vector3[] = [];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const a = lerp(startA, endA, i / N);
    // xoắn nhẹ sang bên để không đối xứng tuyệt đối
    pts.push(v3(Math.sin(i / N * Math.PI) * 0.03, R * Math.sin(a), R * Math.cos(a)));
  }

  const headR = lerp(0.15, 0.19, g);
  const radius = profile([
    [0, headR],
    [0.14, headR * 1.02],
    [0.28, headR * 0.6],
    [0.48, lerp(0.1, 0.12, g)],
    [0.72, lerp(0.08, 0.1, g)],
    [0.9, 0.04],
    [1, 0.01],
  ]);
  const body = new THREE.Mesh(
    sweepGeometry(pts, radius, { tubular: 72, radial: 32, sx: 0.9, capEnd: true }),
    mats.skin,
  );
  root.add(body);

  // Tim nhô phía trước thân
  const polar = (deg: number, r: number) => {
    const a = THREE.MathUtils.degToRad(deg);
    return v3(0, r * Math.sin(a), r * Math.cos(a));
  };
  const heartPos = polar(130, R - 0.1);
  const heart = ellipsoid(mats.heart, 0.085, 0.075, 0.085, heartPos);
  heart.scale.multiplyScalar(lerp(0.9, 0.7, g));
  heart.userData.baseScale = heart.scale.clone();
  root.add(heart);

  // Mắt (chấm tối) ở hai bên đầu
  const headCenter = pts[0].clone().lerp(pts[1], 0.6);
  for (const s of [-1, 1]) {
    const eye = ellipsoid(mats.eye, 0.028, 0.028, 0.02, headCenter.clone().add(v3(s * headR * 0.78, -0.02, headR * 0.45)), 12);
    eye.scale.multiplyScalar(lerp(0.6, 1.1, g));
    root.add(eye);
  }

  // Mầm chi (tay ở trên, chân ở dưới), lớn dần thành "mái chèo"
  const limbBud = (a: number, len: number, rad: number, s: number) => {
    const p = v3(s * 0.085, R * Math.sin(a) * 0.97, R * Math.cos(a) * 0.97);
    const dir = v3(s * 0.6, -0.3, 0.8).normalize();
    const geo = sweepGeometry(
      [p, p.clone().addScaledVector(dir, len * 0.5), p.clone().addScaledVector(dir, len)],
      profile([[0, rad], [0.7, rad * 0.85], [1, rad * 1.15]]),
      { tubular: 16, radial: 14, sx: 1, sy: 0.6, hint: v3(0, 1, 0) },
    );
    return new THREE.Mesh(geo, mats.skin);
  };
  const budLen = lerp(0.05, 0.15, g);
  const budRad = lerp(0.03, 0.04, g);
  const arms: THREE.Object3D[] = [];
  const legs: THREE.Object3D[] = [];
  if (week >= 5.5) {
    for (const s of [-1, 1]) {
      const a = limbBud(THREE.MathUtils.degToRad(165), budLen, budRad, s);
      const l = limbBud(THREE.MathUtils.degToRad(250), budLen * 0.85, budRad, s);
      root.add(a, l);
      arms.push(a);
      legs.push(l);
    }
  }

  return {
    root,
    cordAnchor: polar(200, R - 0.1),
    anim: { torso: body, heart, arms, legs },
    materials: mats,
  };
}

/** Dây rốn: ống trong mờ với 2 động mạch + 1 tĩnh mạch xoắn bên trong. */
function buildCord(
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  mats: StageMaterials,
): THREE.Group {
  const group = new THREE.Group();
  const mid = from.clone().lerp(to, 0.5);
  const outward = from.clone().normalize();
  const pts = [
    from,
    from.clone().addScaledVector(outward, 0.25).add(v3(0.1, -0.2, 0.05)),
    mid.clone().add(v3(0.25, -0.35, 0.3)),
    mid.clone().lerp(to, 0.5).add(v3(-0.1, -0.05, 0.25)),
    to,
  ];
  const base = new THREE.CatmullRomCurve3(pts, false, 'centripetal');

  group.add(
    new THREE.Mesh(
      sweepGeometry(base.getPoints(24), () => radius, { tubular: 120, radial: 16, capStart: false, capEnd: false }),
      mats.cord,
    ),
  );

  // Mạch máu xoắn
  const frames = base.computeFrenetFrames(160, false);
  const turns = 9;
  const vessel = (phase: number, r: number, mat: THREE.Material) => {
    const vp: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const P = base.getPointAt(t);
      const a = phase + t * turns * Math.PI * 2;
      const off = radius * 0.45;
      vp.push(
        P.clone()
          .addScaledVector(frames.normals[i], Math.cos(a) * off)
          .addScaledVector(frames.binormals[i], Math.sin(a) * off),
      );
    }
    return new THREE.Mesh(
      sweepGeometry(vp, () => r, { tubular: 200, radial: 8, capStart: false, capEnd: false }),
      mat,
    );
  };
  group.add(vessel(0, radius * 0.3, mats.vesselA));
  group.add(vessel((Math.PI * 2) / 3, radius * 0.3, mats.vesselA));
  group.add(vessel((Math.PI * 4) / 3, radius * 0.4, mats.vesselV));
  return group;
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

/** Bán kính khối cầu bao em bé so với bán kính túi ối theo tuần (minh họa) */
function fillForWeek(week: number): number {
  const stops: [number, number][] = [
    [5, 0.3],
    [8, 0.42],
    [12, 0.6],
    [20, 0.78],
    [30, 0.88],
    [40, 0.95],
  ];
  return profile(stops)(week);
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
  });
}

export function createFetusScene(
  canvas: HTMLCanvasElement,
  initialWeek: number,
  options: FetusSceneOptions = {},
): FetusSceneController {
  const reducedMotion = !!options.reducedMotion;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x4a1810, 0.07);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 50);
  const defaultCamPos = v3(1.0, 0.4, 4.0);
  camera.position.copy(defaultCamPos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.45;
  controls.maxDistance = 5.2;
  controls.rotateSpeed = 0.7;
  controls.autoRotate = !reducedMotion && (options.autoRotate ?? true);
  controls.autoRotateSpeed = 0.55;
  controls.target.set(0, 0, 0);
  controls.update();

  /* Ánh sáng: ấm, có đèn ngược phía sau tạo cảm giác ánh sáng xuyên qua da */
  scene.add(new THREE.HemisphereLight(0xffe4d4, 0x5a2418, 0.35));
  const key = new THREE.DirectionalLight(0xfff1e6, 2.8);
  key.position.set(-1.8, 2.6, 2.8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffb59a, 0.3);
  fill.position.set(2.5, -0.5, 2);
  scene.add(fill);
  // Đèn ngược ấm phía sau: tạo viền cam rực như ánh sáng xuyên qua da
  const back = new THREE.DirectionalLight(0xff7a3c, 2.6);
  back.position.set(1.6, -0.6, -2.6);
  scene.add(back);
  const camLight = new THREE.PointLight(0xffe2d6, 0.35, 10, 1.5);
  camera.add(camLight);
  scene.add(camera);

  /* Thành tử cung */
  const wombTex = makeWombTexture();
  const womb = new THREE.Mesh(
    new THREE.SphereGeometry(7, 64, 32),
    new THREE.MeshStandardMaterial({
      map: wombTex,
      bumpMap: wombTex,
      bumpScale: 2,
      side: THREE.BackSide,
      roughness: 0.6,
      metalness: 0,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: wombTex,
      emissiveIntensity: 0.35,
      fog: false,
    }),
  );
  scene.add(womb);

  /* Túi ối: vỏ fresnel trong suốt */
  const sacMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#ffb09a') },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vP = position;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(f, 3.0);
        float ripple = 0.5 + 0.5 * sin(vP.y * 9.0 + vP.x * 6.0 + uTime * 0.6);
        float a = rim * 0.42 + 0.012 + ripple * 0.02 * rim;
        gl_FragColor = vec4(uColor * (0.6 + rim), a);
      }
    `,
  });
  const sac = new THREE.Mesh(new THREE.SphereGeometry(SAC_RADIUS, 64, 48), sacMat);
  sac.renderOrder = 10;
  scene.add(sac);

  /* Nhau thai bám thành túi ối */
  const placentaTex = makePlacentaTexture();
  const placentaDir = v3(-0.3, 0.72, -0.62).normalize();
  const placenta = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 48, 32),
    new THREE.MeshPhysicalMaterial({
      map: placentaTex,
      bumpMap: placentaTex,
      bumpScale: 3,
      roughness: 0.45,
      clearcoat: 0.5,
      emissive: new THREE.Color('#300508'),
      emissiveIntensity: 0.5,
    }),
  );
  placenta.scale.set(1, 0.32, 1);
  placenta.position.copy(placentaDir.clone().multiplyScalar(SAC_RADIUS * 1.02));
  placenta.quaternion.setFromUnitVectors(v3(0, 1, 0), placentaDir.clone().negate());
  scene.add(placenta);
  const placentaInner = placentaDir.clone().multiplyScalar(SAC_RADIUS * 0.9);

  /* Hạt lơ lửng trong nước ối */
  const dotTex = makeDotTexture();
  const PCOUNT = 260;
  const pPos = new Float32Array(PCOUNT * 3);
  const pSeed = new Float32Array(PCOUNT);
  const rand = seededRandom(42);
  for (let i = 0; i < PCOUNT; i++) {
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const r = Math.cbrt(rand()) * SAC_RADIUS * 0.95;
    const sq = Math.sqrt(1 - u * u);
    pPos[i * 3] = r * sq * Math.cos(th);
    pPos[i * 3 + 1] = r * u;
    pPos[i * 3 + 2] = r * sq * Math.sin(th);
    pSeed[i] = rand() * 100;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const basePos = pPos.slice();
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      map: dotTex,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  scene.add(particles);

  /* Nội dung theo tuần */
  const content = new THREE.Group();
  scene.add(content);

  interface Current {
    fetus: BuiltFetus;
    holder: THREE.Group;
    extras: THREE.Object3D[];
    week: number;
  }
  let current: Current | null = null;
  let appearT = 1;
  let requestedWeek = -1;
  let cancelReq: (() => void) | null = null;
  let loadToken = 0;
  const setLoading = (v: boolean) => options.onLoadingChange?.(v);

  const disposeCurrent = () => {
    if (!current) return;
    content.remove(current.holder);
    disposeObject(current.holder);
    for (const e of current.extras) {
      content.remove(e);
      disposeObject(e);
    }
    Object.values(current.fetus.materials).forEach((m) => m.dispose());
    current.fetus.dispose?.();
    current = null;
  };

  const install = (fetus: BuiltFetus, week: number, animateIn: boolean) => {
    disposeCurrent();

    // Căn giữa & scale theo khối cầu bao để em bé luôn nằm trọn trong túi ối
    fetus.root.updateMatrixWorld(true);
    // Tính bounds chỉ từ mesh visible (loại bỏ outlier đã được ẩn)
    const visibleBox = new THREE.Box3();
    fetus.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.visible) visibleBox.expandByObject(mesh);
    });
    const boundsBox = visibleBox.isEmpty() ? new THREE.Box3().setFromObject(fetus.root) : visibleBox;
    const bounds = boundsBox.getBoundingSphere(new THREE.Sphere());
    fetus.root.position.copy(bounds.center).negate();

    const holder = new THREE.Group();
    const appear = new THREE.Group();
    holder.scale.setScalar((SAC_RADIUS * (fetus.fill ?? fillForWeek(week))) / bounds.radius);
    // Phôi: nhìn nghiêng để thấy dáng chữ C; thai nhi: góc 3/4
    holder.rotation.set(0.05, week <= 8 ? -1.2 : -0.45, week <= 8 ? 0.1 : -0.06);
    holder.position.set(0.03, 0, 0.04);
    appear.add(fetus.root);
    holder.add(appear);
    content.add(holder);
    fetus.appear = appear;

    const extras: THREE.Object3D[] = [];
    holder.updateMatrixWorld(true);
    const anchorWorld = fetus.root.localToWorld(fetus.cordAnchor.clone());

    // Dây rốn
    const cordR = week <= 8 ? 0.018 : lerp(0.022, 0.045, smooth(9, 40, week));
    const cord = buildCord(anchorWorld, placentaInner, cordR, fetus.materials);
    content.add(cord);
    extras.push(cord);

    // Túi noãn hoàng (≤ 11 tuần)
    if (week <= 11) {
      const ys = lerp(0.12, 0.08, smooth(5, 11, week));
      const yolkPos = v3(0.62, -0.45, 0.35);
      const yolk = ellipsoid(fetus.materials.yolk, ys, ys, ys, yolkPos, 32);
      content.add(yolk);
      extras.push(yolk);
      const stalk = new THREE.Mesh(
        sweepGeometry(
          [anchorWorld, anchorWorld.clone().lerp(yolkPos, 0.5).add(v3(0, -0.12, 0.08)), yolkPos],
          () => 0.008,
          { tubular: 24, radial: 8, capStart: false, capEnd: false },
        ),
        fetus.materials.cord,
      );
      content.add(stalk);
      extras.push(stalk);
    }

    current = { fetus, holder, extras, week };
    appearT = animateIn ? 0 : 1;
    appear.scale.setScalar(animateIn ? 0.6 : 1);
  };

  const fromSdf = (data: Parameters<typeof buildSdfFetus>[0]): BuiltFetus => {
    const sdf = buildSdfFetus(data);
    return {
      root: sdf.root,
      cordAnchor: v3(...data.cordAnchor),
      anim: { legs: [], arms: [] },
      materials: makeStageMaterials(data.week),
      sdf,
      face: {
        center: v3(...data.headCenter),
        forward: v3(...data.faceForward),
        up: v3(...data.headUp),
        radius: data.headRadius,
      },
      dispose: sdf.dispose,
    };
  };

  const buildWeek = (weekRaw: number) => {
    const week = clamp(Math.round(weekRaw), MIN_WEEK, MAX_WEEK);
    if (week === requestedWeek) return;
    requestedWeek = week;
    cancelReq?.();
    cancelReq = null;
    const token = ++loadToken;

    setLoading(true);
    void (async () => {
      // 1) Kiểm tra manifest trước — nếu có GLB thì dùng GLB, bỏ qua embryo/SDF
      const entries = await loadFetusManifest();
      if (token !== loadToken) return;
      const entry = findGlbEntry(entries, week);
      if (entry) {
        try {
          const g = await loadGlbFetus(entry);
          if (token !== loadToken) return;
          install(
            {
              root: g.root,
              cordAnchor: g.cordAnchor,
              anim: { legs: [], arms: [] },
              materials: makeStageMaterials(week),
              mixer: g.mixer,
              fill: g.fill,
            },
            week,
            true,
          );
          setLoading(false);
          return;
        } catch (err) {
          console.warn('[fetus] Không tải được model GLB, dùng mô hình dựng sẵn', err);
        }
      }
      if (token !== loadToken) return;
      // 2) Fallback: phôi thai hoặc lưới SDF
      if (week <= 8) {
        setLoading(false);
        install(buildEmbryo(week), week, true);
        return;
      }
      let first = true;
      cancelReq = requestFetusMesh(week, (data, quality) => {
        if (token !== loadToken) return;
        install(fromSdf(data), week, first);
        first = false;
        if (quality === 'full') setLoading(false);
      });
    })();
  };

  buildWeek(initialWeek);

  /* Kích thước */
  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Màn hình hẹp: lùi camera để thấy trọn túi ối
    camera.fov = w / h < 0.9 ? 44 : 36;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  /* Camera bay (xem cận mặt / đặt lại) */
  let tween: { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; start: number } | null = null;
  const flyTo = (pos: THREE.Vector3, target: THREE.Vector3) => {
    if (reducedMotion) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      return;
    }
    tween = { p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, start: performance.now() };
  };

  /* Vòng lặp */
  let paused = false;
  let raf = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let nextKick = 4;
  let kickT = -1;
  let kickLeg = 0;
  const rots = [0, 1, 2, 3, 4].map(() => new THREE.Euler());
  const toLightWorld = new THREE.Vector3();

  const tick = () => {
    raf = 0;
    if (paused) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;
    const t = elapsed;
    const m = reducedMotion ? 0 : 1;

    sacMat.uniforms.uTime.value = t;

    if (tween) {
      // Theo thời gian thực (không phụ thuộc FPS)
      const k = Math.min(1, (now - tween.start) / 1100);
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      camera.position.lerpVectors(tween.p0, tween.p1, e);
      controls.target.lerpVectors(tween.t0, tween.t1, e);
      if (k >= 1) tween = null;
    }

    if (current) {
      const f = current.fetus;
      // Hiệu ứng xuất hiện khi đổi tuần
      if (appearT < 1) {
        appearT = Math.min(1, appearT + dt * (reducedMotion ? 10 : 2.2));
        const e = 1 - Math.pow(1 - appearT, 3);
        f.appear?.scale.setScalar(0.6 + 0.4 * e);
      }

      // Trôi lơ lửng
      content.position.y = Math.sin(t * 0.55) * 0.02 * m;
      content.rotation.z = Math.sin(t * 0.33) * 0.02 * m;

      // Đạp chân thỉnh thoảng (từ tuần 12)
      let kick = 0;
      if (m && current.week >= 12) {
        if (kickT < 0 && t > nextKick) {
          kickT = 0;
          kickLeg = Math.random() < 0.5 ? 0 : 1;
        }
        if (kickT >= 0) {
          kick = Math.sin(Math.min(1, kickT) * Math.PI);
          kickT += dt * 1.4;
          if (kickT >= 1) {
            kickT = -1;
            nextKick = t + 5 + Math.random() * 6;
          }
        }
      }

      if (f.sdf) {
        rots[0].set(Math.sin(t * 0.29) * 0.035 * m, Math.sin(t * 0.37) * 0.07 * m, Math.sin(t * 0.23 + 1) * 0.03 * m);
        rots[1].set(Math.sin(t * 0.8 + 2.1) * 0.025 * m, 0, Math.sin(t * 0.5) * 0.02 * m);
        rots[2].set(Math.sin(t * 0.7) * 0.02 * m, 0, Math.sin(t * 0.45 + 1) * 0.015 * m);
        rots[3].set(Math.sin(t * 0.6) * 0.03 * m - (kickLeg === 0 ? kick * 0.4 : 0), 0, 0);
        rots[4].set(Math.sin(t * 0.6 + 1.7) * 0.03 * m - (kickLeg === 1 ? kick * 0.4 : 0), 0, 0);
        f.sdf.setPose(rots, Math.sin(t * 1.3) * 0.004 * m);
        toLightWorld.copy(back.position).normalize().transformDirection(camera.matrixWorldInverse);
        f.sdf.uniforms.uToLight.value.copy(toLightWorld);
      } else {
        const a = f.anim;
        if (a.torso) a.torso.scale.setScalar(1 + Math.sin(t * 1.3) * 0.012 * m);
        a.arms.forEach((arm, i) => {
          arm.rotation.x = Math.sin(t * 0.8 + i * 2.1) * 0.06 * m;
        });
        if (a.heart) {
          const beat = Math.pow(Math.max(0, Math.sin(t * 9)), 8);
          const base = a.heart.userData.baseScale as THREE.Vector3;
          a.heart.scale.copy(base).multiplyScalar(1 + beat * 0.12 * m);
        }
      }
      f.mixer?.update(dt * m);
    }

    // Hạt trôi chậm
    const pa = pGeo.attributes.position as THREE.BufferAttribute;
    if (m) {
      for (let i = 0; i < PCOUNT; i++) {
        const sd = pSeed[i];
        pa.array[i * 3] = basePos[i * 3] + Math.sin(t * 0.21 + sd) * 0.05;
        pa.array[i * 3 + 1] = basePos[i * 3 + 1] + Math.sin(t * 0.17 + sd * 1.3) * 0.07;
        pa.array[i * 3 + 2] = basePos[i * 3 + 2] + Math.cos(t * 0.19 + sd * 0.7) * 0.05;
      }
      pa.needsUpdate = true;
    }

    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const start = () => {
    if (!raf && !paused) {
      lastTime = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  return {
    setWeek: (w) => buildWeek(w),
    setPaused: (p) => {
      paused = p;
      if (p) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else {
        start();
      }
    },
    resetView: () => flyTo(defaultCamPos.clone(), new THREE.Vector3()),
    setAutoRotate: (enabled) => {
      controls.autoRotate = enabled && !reducedMotion;
    },
    focusFace: () => {
      const f = current?.fetus;
      if (!current || !f) return;
      current.holder.updateMatrixWorld(true);
      const scale = current.holder.scale.x;
      let center: THREE.Vector3;
      let fwd: THREE.Vector3;
      let up: THREE.Vector3;
      let r: number;
      if (f.face) {
        center = f.root.localToWorld(f.face.center.clone());
        fwd = f.face.forward.clone().transformDirection(f.root.matrixWorld);
        up = f.face.up.clone().transformDirection(f.root.matrixWorld);
        r = f.face.radius * scale;
      } else {
        // Không có thông tin mặt (phôi/GLB): nhìn vào phần trên của khối bao
        const box = new THREE.Box3().setFromObject(f.root);
        const size = box.getSize(new THREE.Vector3());
        center = box.getCenter(new THREE.Vector3()).add(v3(0, size.y * 0.25, 0));
        fwd = v3(0, 0, 1).transformDirection(current.holder.matrixWorld);
        up = v3(0, 1, 0);
        r = size.y * 0.2;
      }
      const side = new THREE.Vector3().crossVectors(up, fwd).normalize();
      const dist = r * 5.4;
      const target = center.clone().addScaledVector(up, -r * 0.15);
      const pos = target
        .clone()
        .addScaledVector(fwd, dist)
        .addScaledVector(side, dist * 0.35)
        .addScaledVector(up, dist * 0.12);
      controls.autoRotate = false;
      flyTo(pos, target);
    },
    dispose: () => {
      paused = true;
      loadToken++;
      cancelReq?.();
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      current?.fetus.dispose?.();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      [wombTex, placentaTex, dotTex, envTex].forEach((tx) => tx.dispose());
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
