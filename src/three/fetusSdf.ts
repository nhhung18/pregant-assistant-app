/**
 * Dựng lưới da liền mạch của thai nhi (≥ 9 tuần) từ hàm khoảng cách có dấu (SDF).
 *
 * - Cơ thể được mô tả bằng các khối cơ bản (ellipsoid, round-cone, torus) trộn mềm
 *   (smooth-min) theo từng "nhóm" (đầu, thân, cánh tay, cẳng tay + bàn tay, đùi, cẳng chân + bàn chân).
 *   Các nhóm chỉ trộn mềm tại khớp nối, nên tay chạm má không bị dính màng.
 * - Lưới được tạo bằng Surface Nets trong dải hẹp quanh bề mặt, rồi chiếu đỉnh lên bề mặt.
 * - Mỗi đỉnh có: màu da (má hồng, môi, đầu ngón...), độ che khuất (AO), độ mỏng (cho ánh sáng
 *   xuyên da), trọng số xương (đầu/tay/chân) để chuyển động nhẹ.
 * - Kèm tóc từng sợi, lông mi, lông mày (line segments) và vị trí móng tay.
 *
 * Module thuần tính toán (không dùng DOM/three) để chạy được trong Web Worker.
 */

export interface FetusMeshData {
  week: number;
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  ao: Float32Array;
  thin: Float32Array;
  /** Trọng số: head, armL, armR, legL */
  w1: Float32Array;
  /** Trọng số: legR, belly (thở) */
  w2: Float32Array;
  indices: Uint32Array;
  /** Tóc + lông mày: cặp điểm (line segments) */
  hair: Float32Array;
  hairColors: Float32Array;
  /** Lông mi */
  lashes: Float32Array;
  /** Mỗi móng 13 số: pos(3) dir(3) up(3) size(3) bone(1) */
  nails: Float32Array;
  pivots: { head: V3; armL: V3; armR: V3; legL: V3; legR: V3 };
  cordAnchor: V3;
  headCenter: V3;
  faceForward: V3;
  headUp: V3;
  headRadius: number;
  bounds: { center: V3; radius: number };
  stats: { ms: number; verts: number; tris: number };
}

export type V3 = [number, number, number];

/** Tăng khi thay đổi hình dạng/thuật toán để làm mới cache IndexedDB */
export const FETUS_MODEL_VERSION = 2;

/* ------------------------------------------------------------------ */
/* Vector helpers                                                      */
/* ------------------------------------------------------------------ */

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a: V3) => Math.sqrt(dot(a, a));
const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerpV = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
/** Thành phần của v vuông góc với n (n đơn vị) */
const orth = (v: V3, n: V3): V3 => norm(sub(v, mul(n, dot(v, n))));
/** Quay v quanh trục k (đơn vị) một góc a (Rodrigues) */
const rotAxis = (v: V3, k: V3, a: number): V3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const kv = cross(k, v);
  const kd = dot(k, v) * (1 - c);
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Hệ trục trực chuẩn (x, y, z) đặt tại o */
class Frame {
  constructor(
    public o: V3,
    public x: V3,
    public y: V3,
    public z: V3,
  ) {}
  p(lx: number, ly: number, lz: number): V3 {
    return [
      this.o[0] + this.x[0] * lx + this.y[0] * ly + this.z[0] * lz,
      this.o[1] + this.x[1] * lx + this.y[1] * ly + this.z[1] * lz,
      this.o[2] + this.x[2] * lx + this.y[2] * ly + this.z[2] * lz,
    ];
  }
  d(lx: number, ly: number, lz: number): V3 {
    return norm([
      this.x[0] * lx + this.y[0] * ly + this.z[0] * lz,
      this.x[1] * lx + this.y[1] * ly + this.z[1] * lz,
      this.x[2] * lx + this.y[2] * ly + this.z[2] * lz,
    ]);
  }
  toLocal(p: V3): V3 {
    const q = sub(p, this.o);
    return [dot(q, this.x), dot(q, this.y), dot(q, this.z)];
  }
  axes(): [V3, V3, V3] {
    return [this.x, this.y, this.z];
  }
  /** Hệ trục với z = dir, y gần với upHint */
  static look(o: V3, dir: V3, upHint: V3): Frame {
    const z = norm(dir);
    const y = orth(upHint, z);
    const x = cross(y, z);
    return new Frame(o, x, y, z);
  }
}

/* ------------------------------------------------------------------ */
/* SDF primitives                                                      */
/* ------------------------------------------------------------------ */

const BIG = 1e3;
const T_ELL = 0;
const T_CONE = 1;
const T_TORUS = 2;

class Prim {
  t = 0;
  g = 0;
  k = 0;
  sub = false;
  // ellipsoid
  cx = 0;
  cy = 0;
  cz = 0;
  m0 = 1;
  m1 = 0;
  m2 = 0;
  m3 = 0;
  m4 = 1;
  m5 = 0;
  m6 = 0;
  m7 = 0;
  m8 = 1;
  rx = 1;
  ry = 1;
  rz = 1;
  // round cone
  ax = 0;
  ay = 0;
  az = 0;
  bax = 0;
  bay = 0;
  baz = 0;
  l2 = 1;
  rr = 0;
  a2 = 1;
  il2 = 1;
  r1 = 0;
  r2 = 0;
  // torus
  nx = 0;
  ny = 1;
  nz = 0;
  R = 0;
  r = 0;
  // aabb
  min: V3 = [0, 0, 0];
  max: V3 = [0, 0, 0];
}

function primDist(p: Prim, x: number, y: number, z: number): number {
  if (p.t === T_ELL) {
    const px = x - p.cx;
    const py = y - p.cy;
    const pz = z - p.cz;
    const lx = p.m0 * px + p.m1 * py + p.m2 * pz;
    const ly = p.m3 * px + p.m4 * py + p.m5 * pz;
    const lz = p.m6 * px + p.m7 * py + p.m8 * pz;
    const ux = lx / p.rx;
    const uy = ly / p.ry;
    const uz = lz / p.rz;
    const k0 = Math.sqrt(ux * ux + uy * uy + uz * uz);
    const vx = ux / p.rx;
    const vy = uy / p.ry;
    const vz = uz / p.rz;
    const k1 = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (k1 < 1e-12) return -Math.min(p.rx, p.ry, p.rz);
    return (k0 * (k0 - 1)) / k1;
  }
  if (p.t === T_CONE) {
    // iq: sdRoundCone (a, b, r1, r2)
    const pax = x - p.ax;
    const pay = y - p.ay;
    const paz = z - p.az;
    const yv = pax * p.bax + pay * p.bay + paz * p.baz;
    const zv = yv - p.l2;
    const qx = pax * p.l2 - p.bax * yv;
    const qy = pay * p.l2 - p.bay * yv;
    const qz = paz * p.l2 - p.baz * yv;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yv * yv * p.l2;
    const z2 = zv * zv * p.l2;
    const k = Math.sign(p.rr) * p.rr * p.rr * x2;
    if (Math.sign(zv) * p.a2 * z2 > k) return Math.sqrt(x2 + z2) * p.il2 - p.r2;
    if (Math.sign(yv) * p.a2 * y2 < k) return Math.sqrt(x2 + y2) * p.il2 - p.r1;
    return (Math.sqrt(x2 * p.a2 * p.il2) + yv * p.rr) * p.il2 - p.r1;
  }
  // torus
  const px = x - p.cx;
  const py = y - p.cy;
  const pz = z - p.cz;
  const h = px * p.nx + py * p.ny + pz * p.nz;
  const ex = px - p.nx * h;
  const ey = py - p.ny * h;
  const ez = pz - p.nz * h;
  const q = Math.sqrt(ex * ex + ey * ey + ez * ez) - p.R;
  return Math.sqrt(q * q + h * h) - p.r;
}

/** true nếu khoảng cách từ điểm tới AABB của khối > t (khối chắc chắn không ảnh hưởng) */
function aabbFar(p: Prim, x: number, y: number, z: number, t: number): boolean {
  if (t < 0) return true;
  const dx = Math.max(p.min[0] - x, 0, x - p.max[0]);
  const dy = Math.max(p.min[1] - y, 0, y - p.max[1]);
  const dz = Math.max(p.min[2] - z, 0, z - p.max[2]);
  return dx * dx + dy * dy + dz * dz > t * t;
}

function smin(a: number, b: number, k: number): number {
  if (k <= 0) return a < b ? a : b;
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/* Nhóm */
const G_TORSO = 0;
const G_HEAD = 1;
const G_UARM_L = 2;
const G_LARM_L = 3;
const G_UARM_R = 4;
const G_LARM_R = 5;
const G_THIGH_L = 6;
const G_SHIN_L = 7;
const G_THIGH_R = 8;
const G_SHIN_R = 9;
const NG = 10;

interface Tint {
  c: V3;
  r: number;
  col: V3;
  s: number;
}

class SdfModel {
  prims: Prim[] = [];
  joints: [number, number, number][] = [];
  tints: Tint[] = [];

  ell(g: number, c: V3, r: V3, axes: [V3, V3, V3] | null, k: number, isSub = false) {
    const p = new Prim();
    p.t = T_ELL;
    p.g = g;
    p.k = k;
    p.sub = isSub;
    [p.cx, p.cy, p.cz] = c;
    const [ax, ay, az] = axes ?? [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    p.m0 = ax[0];
    p.m1 = ax[1];
    p.m2 = ax[2];
    p.m3 = ay[0];
    p.m4 = ay[1];
    p.m5 = ay[2];
    p.m6 = az[0];
    p.m7 = az[1];
    p.m8 = az[2];
    [p.rx, p.ry, p.rz] = r;
    const m = Math.max(r[0], r[1], r[2]);
    p.min = [c[0] - m, c[1] - m, c[2] - m];
    p.max = [c[0] + m, c[1] + m, c[2] + m];
    this.prims.push(p);
  }

  cone(g: number, a: V3, b: V3, r1: number, r2: number, k: number, isSub = false) {
    const p = new Prim();
    p.t = T_CONE;
    p.g = g;
    p.k = k;
    p.sub = isSub;
    [p.ax, p.ay, p.az] = a;
    const ba = sub(b, a);
    [p.bax, p.bay, p.baz] = ba;
    p.l2 = Math.max(dot(ba, ba), 1e-10);
    p.rr = r1 - r2;
    p.a2 = p.l2 - p.rr * p.rr;
    p.il2 = 1 / p.l2;
    p.r1 = r1;
    p.r2 = r2;
    const m = Math.max(r1, r2);
    p.min = [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.min(a[2], b[2]) - m];
    p.max = [Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, Math.max(a[2], b[2]) + m];
    this.prims.push(p);
  }

  /** Chuỗi round-cone qua nhiều điểm */
  chain(g: number, pts: V3[], radii: number[], k: number) {
    for (let i = 0; i < pts.length - 1; i++) this.cone(g, pts[i], pts[i + 1], radii[i], radii[i + 1], k);
  }

  torus(g: number, c: V3, n: V3, R: number, r: number, k: number, isSub = true) {
    const p = new Prim();
    p.t = T_TORUS;
    p.g = g;
    p.k = k;
    p.sub = isSub;
    [p.cx, p.cy, p.cz] = c;
    [p.nx, p.ny, p.nz] = norm(n);
    p.R = R;
    p.r = r;
    const m = R + r;
    p.min = [c[0] - m, c[1] - m, c[2] - m];
    p.max = [c[0] + m, c[1] + m, c[2] + m];
    this.prims.push(p);
  }

  joint(a: number, b: number, k: number) {
    this.joints.push([a, b, k]);
  }

  tint(c: V3, r: number, hex: string, s: number) {
    this.tints.push({ c, r, col: hexToLinear(hex), s });
  }
}

function hexToLinear(hex: string): V3 {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
}

/* ------------------------------------------------------------------ */
/* Spatial hash + evaluator                                            */
/* ------------------------------------------------------------------ */

class Evaluator {
  private cellSize: number;
  private gmin: V3;
  private dims: V3;
  private unions: Int32Array[] = [];
  private subs: Int32Array[] = [];
  readonly gd = new Float64Array(NG);

  constructor(
    private model: SdfModel,
    domainMin: V3,
    domainMax: V3,
    margin: number,
  ) {
    this.cellSize = 0.022;
    this.gmin = domainMin;
    this.dims = [
      Math.max(1, Math.ceil((domainMax[0] - domainMin[0]) / this.cellSize)),
      Math.max(1, Math.ceil((domainMax[1] - domainMin[1]) / this.cellSize)),
      Math.max(1, Math.ceil((domainMax[2] - domainMin[2]) / this.cellSize)),
    ];
    const n = this.dims[0] * this.dims[1] * this.dims[2];
    const uLists: number[][] = Array.from({ length: n }, () => []);
    const sLists: number[][] = Array.from({ length: n }, () => []);
    model.prims.forEach((p, idx) => {
      const e = margin + p.k;
      const i0 = this.ci(p.min[0] - e, 0);
      const i1 = this.ci(p.max[0] + e, 0);
      const j0 = this.ci(p.min[1] - e, 1);
      const j1 = this.ci(p.max[1] + e, 1);
      const k0 = this.ci(p.min[2] - e, 2);
      const k1 = this.ci(p.max[2] + e, 2);
      for (let k = k0; k <= k1; k++)
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const c = i + this.dims[0] * (j + this.dims[1] * k);
            (p.sub ? sLists : uLists)[c].push(idx);
          }
    });
    this.unions = uLists.map((l) => Int32Array.from(l));
    this.subs = sLists.map((l) => Int32Array.from(l));
  }

  private ci(v: number, axis: number) {
    return clamp(Math.floor((v - this.gmin[axis]) / this.cellSize), 0, this.dims[axis] - 1);
  }

  /** Khoảng cách có dấu; đồng thời ghi khoảng cách từng nhóm vào this.gd */
  eval(x: number, y: number, z: number): number {
    const gd = this.gd;
    gd.fill(BIG);
    const fx = (x - this.gmin[0]) / this.cellSize;
    const fy = (y - this.gmin[1]) / this.cellSize;
    const fz = (z - this.gmin[2]) / this.cellSize;
    if (fx < 0 || fy < 0 || fz < 0 || fx >= this.dims[0] || fy >= this.dims[1] || fz >= this.dims[2]) return BIG;
    const c = (fx | 0) + this.dims[0] * ((fy | 0) + this.dims[1] * (fz | 0));
    const prims = this.model.prims;
    const ul = this.unions[c];
    for (let i = 0; i < ul.length; i++) {
      const p = prims[ul[i]];
      const cur = gd[p.g];
      // Chặn dưới bằng AABB: khối ở xa không ảnh hưởng smooth-min
      if (cur < BIG && aabbFar(p, x, y, z, cur + p.k)) continue;
      const d = primDist(p, x, y, z);
      gd[p.g] = smin(cur, d, p.k);
    }
    const sl = this.subs[c];
    for (let i = 0; i < sl.length; i++) {
      const p = prims[sl[i]];
      const cur = gd[p.g];
      if (cur >= BIG) continue;
      if (aabbFar(p, x, y, z, p.k - cur)) continue;
      const d = primDist(p, x, y, z);
      gd[p.g] = -smin(-cur, d, p.k);
    }
    let d = BIG;
    for (let g = 0; g < NG; g++) if (gd[g] < d) d = gd[g];
    const joints = this.model.joints;
    for (let i = 0; i < joints.length; i++) {
      const j = joints[i];
      const v = smin(gd[j[0]], gd[j[1]], j[2]);
      if (v < d) d = v;
    }
    return d;
  }

  grad(x: number, y: number, z: number, e: number): V3 {
    // Tetrahedron technique
    const a = this.eval(x + e, y - e, z - e);
    const b = this.eval(x - e, y - e, z + e);
    const c = this.eval(x - e, y + e, z - e);
    const d = this.eval(x + e, y + e, z + e);
    return norm([a - b - c + d, -a - b + c + d, -a + b - c + d]);
  }
}

/* ------------------------------------------------------------------ */
/* Surface nets (dải hẹp)                                              */
/* ------------------------------------------------------------------ */

interface RawMesh {
  pos: number[];
  idx: number[];
}

function surfaceNets(ev: Evaluator, bmin: V3, bmax: V3, h: number): RawMesh {
  const nx = Math.ceil((bmax[0] - bmin[0]) / h);
  const ny = Math.ceil((bmax[1] - bmin[1]) / h);
  const nz = Math.ceil((bmax[2] - bmin[2]) / h);
  const sx = nx + 1;
  const sy = ny + 1;
  const sz = nz + 1;
  const vals = new Float32Array(sx * sy * sz).fill(NaN);
  const sIdx = (i: number, j: number, k: number) => i + sx * (j + sy * k);

  const B = 4;
  const bx = Math.ceil(nx / B);
  const by = Math.ceil(ny / B);
  const bz = Math.ceil(nz / B);
  const cx = bx + 1;
  const cy = by + 1;
  const coarse = new Float32Array(cx * cy * (bz + 1));
  for (let k = 0; k <= bz; k++)
    for (let j = 0; j <= by; j++)
      for (let i = 0; i <= bx; i++) {
        const gi = Math.min(i * B, nx);
        const gj = Math.min(j * B, ny);
        const gk = Math.min(k * B, nz);
        const v = ev.eval(bmin[0] + gi * h, bmin[1] + gj * h, bmin[2] + gk * h);
        coarse[i + cx * (j + cy * k)] = v;
        vals[sIdx(gi, gj, gk)] = v;
      }

  // Mọi điểm trong block cách góc gần nhất ≤ 0.87·B·h → chừa biên an toàn
  const thr = B * h * 1.25;
  const active: number[] = [];
  for (let k = 0; k < bz; k++)
    for (let j = 0; j < by; j++)
      for (let i = 0; i < bx; i++) {
        let mn = Infinity;
        let neg = false;
        let pos = false;
        for (let c = 0; c < 8; c++) {
          const v = coarse[i + (c & 1) + cx * (j + ((c >> 1) & 1) + cy * (k + ((c >> 2) & 1)))];
          mn = Math.min(mn, Math.abs(v));
          if (v < 0) neg = true;
          else pos = true;
        }
        if ((neg && pos) || mn < thr) active.push(i, j, k);
      }

  // Lấy mẫu mịn trong các block hoạt động
  for (let a = 0; a < active.length; a += 3) {
    const i0 = active[a] * B;
    const j0 = active[a + 1] * B;
    const k0 = active[a + 2] * B;
    const i1 = Math.min(i0 + B, nx);
    const j1 = Math.min(j0 + B, ny);
    const k1 = Math.min(k0 + B, nz);
    for (let k = k0; k <= k1; k++)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const s = sIdx(i, j, k);
          if (Number.isNaN(vals[s])) vals[s] = ev.eval(bmin[0] + i * h, bmin[1] + j * h, bmin[2] + k * h);
        }
  }

  const pos: number[] = [];
  const idx: number[] = [];
  const cellVert = new Map<number, number>();
  const cIdx = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const corner = new Float64Array(8);
  const EDGES = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  // Đỉnh cho từng ô cắt bề mặt
  for (let a = 0; a < active.length; a += 3) {
    const i0 = active[a] * B;
    const j0 = active[a + 1] * B;
    const k0 = active[a + 2] * B;
    const i1 = Math.min(i0 + B, nx);
    const j1 = Math.min(j0 + B, ny);
    const k1 = Math.min(k0 + B, nz);
    for (let k = k0; k < k1; k++)
      for (let j = j0; j < j1; j++)
        for (let i = i0; i < i1; i++) {
          let mask = 0;
          let ok = true;
          for (let c = 0; c < 8; c++) {
            const v = vals[sIdx(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
            if (Number.isNaN(v)) {
              ok = false;
              break;
            }
            corner[c] = v;
            if (v < 0) mask |= 1 << c;
          }
          if (!ok || mask === 0 || mask === 255) continue;
          let px = 0;
          let py = 0;
          let pz = 0;
          let n = 0;
          for (const [e0, e1] of EDGES) {
            const v0 = corner[e0];
            const v1 = corner[e1];
            if (v0 < 0 === v1 < 0) continue;
            const t = v0 / (v0 - v1);
            px += (e0 & 1) + ((e1 & 1) - (e0 & 1)) * t;
            py += ((e0 >> 1) & 1) + (((e1 >> 1) & 1) - ((e0 >> 1) & 1)) * t;
            pz += ((e0 >> 2) & 1) + (((e1 >> 2) & 1) - ((e0 >> 2) & 1)) * t;
            n++;
          }
          cellVert.set(cIdx(i, j, k), pos.length / 3);
          pos.push(bmin[0] + (i + px / n) * h, bmin[1] + (j + py / n) * h, bmin[2] + (k + pz / n) * h);
        }
  }

  // Mặt: mỗi cạnh lưới đổi dấu nối 4 ô xung quanh
  const quad = (a: number, b: number, c: number, d: number) => {
    const va = cellVert.get(a);
    const vb = cellVert.get(b);
    const vc = cellVert.get(c);
    const vd = cellVert.get(d);
    if (va === undefined || vb === undefined || vc === undefined || vd === undefined) return;
    idx.push(va, vb, vc, vd);
  };
  for (let a = 0; a < active.length; a += 3) {
    const i0 = active[a] * B;
    const j0 = active[a + 1] * B;
    const k0 = active[a + 2] * B;
    const i1 = Math.min(i0 + B, nx);
    const j1 = Math.min(j0 + B, ny);
    const k1 = Math.min(k0 + B, nz);
    for (let k = k0; k < k1; k++)
      for (let j = j0; j < j1; j++)
        for (let i = i0; i < i1; i++) {
          const v = vals[sIdx(i, j, k)];
          if (Number.isNaN(v)) continue;
          // cạnh theo x
          if (j > 0 && k > 0) {
            const w = vals[sIdx(i + 1, j, k)];
            if (!Number.isNaN(w) && v < 0 !== w < 0)
              quad(cIdx(i, j - 1, k - 1), cIdx(i, j, k - 1), cIdx(i, j, k), cIdx(i, j - 1, k));
          }
          // cạnh theo y
          if (i > 0 && k > 0) {
            const w = vals[sIdx(i, j + 1, k)];
            if (!Number.isNaN(w) && v < 0 !== w < 0)
              quad(cIdx(i - 1, j, k - 1), cIdx(i - 1, j, k), cIdx(i, j, k), cIdx(i, j, k - 1));
          }
          // cạnh theo z
          if (i > 0 && j > 0) {
            const w = vals[sIdx(i, j, k + 1)];
            if (!Number.isNaN(w) && v < 0 !== w < 0)
              quad(cIdx(i - 1, j - 1, k), cIdx(i, j - 1, k), cIdx(i, j, k), cIdx(i - 1, j, k));
          }
        }
  }
  return { pos, idx };
}

/* ------------------------------------------------------------------ */
/* Giải phẫu theo tuần                                                 */
/* ------------------------------------------------------------------ */

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** IK 2 khớp: trả về vị trí khuỷu/gối */
function ik2(a: V3, c: V3, l1: number, l2: number, pole: V3): V3 {
  const ac = sub(c, a);
  let d = len(ac);
  d = clamp(d, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  const dir = norm(ac);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const hgt = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const pd = orth(pole, dir);
  return add(add(a, mul(dir, x)), mul(pd, hgt));
}

interface NailDef {
  pos: V3;
  dir: V3;
  up: V3;
  size: V3;
  bone: number;
}

interface Anatomy {
  model: SdfModel;
  head: Frame;
  H: number;
  hairDensity: number;
  hairLen: number;
  lashDensity: number;
  browDensity: number;
  lidLines: V3[][];
  browLines: V3[][];
  nails: NailDef[];
  pivots: FetusMeshData['pivots'];
  cordAnchor: V3;
  bellyC: V3;
  skin: V3;
  scalp: V3;
  crown: V3;
}

function buildAnatomy(week: number): Anatomy {
  const m = new SdfModel();
  const k = smooth(9, 40, week);
  const H = lerp(0.235, 0.165, k);
  const wf = lerp(0.74, 1.0, smooth(12, 40, week)); // độ mũm mĩm
  const limb = lerp(0.66, 1.0, smooth(9, 30, week));
  const face = smooth(10, 24, week);
  const cheek = lerp(0.72, 1.12, smooth(16, 40, week));
  const hs = lerp(0.82, 1.0, k) * lerp(0.85, 1, wf); // cỡ bàn tay
  const fingerFat = lerp(1.35, 1.0, smooth(9, 24, week));

  const skin = hexToLinear(week < 20 ? lerpHex('#d97a72', '#d68a72', smooth(9, 20, week)) : lerpHex('#d68a72', '#cc8668', smooth(20, 40, week)));

  /* ---- Khung xương chính ---- */
  const crownY = 0.5;
  const headC: V3 = [0, crownY - H * 1.3, 0.05 + H * 0.35];
  const neckTop: V3 = [0, headC[1] - H * 0.55, headC[2] - H * 0.5];
  const chest: V3 = [0, neckTop[1] - 0.13, -0.035];
  const belly: V3 = [0, chest[1] - 0.2, 0.0];
  const rump: V3 = [0, -0.46, -0.04];

  // Đầu: cúi (pitch), nghiêng nhẹ và quay về phía phải
  const pitch = 0.42;
  const yaw = 0.18;
  const roll = -0.12;
  let hx: V3 = [1, 0, 0];
  let hy: V3 = [0, 1, 0];
  let hz: V3 = [0, 0, 1];
  const rotAll = (axis: V3, a: number) => {
    hx = rotAxis(hx, axis, a);
    hy = rotAxis(hy, axis, a);
    hz = rotAxis(hz, axis, a);
  };
  rotAll([0, 0, 1], roll);
  rotAll([1, 0, 0], pitch);
  rotAll([0, 1, 0], yaw);
  const head = new Frame(headC, hx, hy, hz);
  const hp = (x: number, y: number, z: number) => head.p(x * H, y * H, z * H);
  const HA = head.axes();

  /* ---- Đầu ---- */
  m.ell(G_HEAD, hp(0, 0.1, -0.1), [0.9 * H, 0.96 * H, 1.1 * H], HA, 0);
  m.ell(G_HEAD, hp(0, -0.32, 0.2), [0.68 * H, 0.68 * H, 0.8 * H], HA, 0.18 * H);
  for (const s of [-1, 1]) {
    // Má phúng phính
    m.ell(G_HEAD, hp(s * 0.4, -0.5, 0.52), [0.36 * H * cheek, 0.33 * H * cheek, 0.36 * H * cheek], HA, 0.16 * H);
    // Gờ mày
    m.ell(G_HEAD, hp(s * 0.32, 0.17, 0.8), [0.24 * H, 0.09 * H, 0.12 * H], HA, 0.12 * H);
  }
  // Hàm, cằm
  m.ell(G_HEAD, hp(0, -0.8, 0.45), [0.32 * H, 0.22 * H, 0.28 * H], HA, 0.14 * H);
  m.ell(G_HEAD, hp(0, -0.85, 0.7), [0.2 * H, 0.15 * H, 0.14 * H], HA, 0.09 * H);
  // Cằm đôi (cuối thai kỳ)
  if (week >= 28) m.ell(G_HEAD, hp(0, -1.0, 0.35), [0.34 * H, 0.16 * H, 0.26 * H], HA, 0.1 * H);

  // Mũi
  const nf = lerp(0.75, 1, face);
  m.cone(G_HEAD, hp(0, 0.0, 0.9), hp(0, -0.3, 1.0), 0.07 * H, 0.1 * H * nf, 0.07 * H);
  m.ell(G_HEAD, hp(0, -0.32, 1.01), [0.12 * H * nf, 0.1 * H * nf, 0.1 * H * nf], HA, 0.05 * H);
  for (const s of [-1, 1]) {
    m.ell(G_HEAD, hp(s * 0.11, -0.37, 0.95), [0.075 * H, 0.065 * H, 0.07 * H], HA, 0.04 * H);
    m.ell(G_HEAD, hp(s * 0.062, -0.445, 0.975), [0.024 * H, 0.016 * H, 0.026 * H], HA, 0.014 * H, true);
  }

  // Môi
  // Vùng nhân trung đầy đặn nối mũi với môi trên
  m.ell(G_HEAD, hp(0, -0.47, 0.93), [0.21 * H, 0.11 * H, 0.1 * H], HA, 0.07 * H);
  m.ell(G_HEAD, hp(0, -0.535, 0.955), [0.17 * H, 0.055 * H, 0.08 * H], HA, 0.05 * H);
  for (const s of [-1, 1]) m.ell(G_HEAD, hp(s * 0.05, -0.53, 0.985), [0.06 * H, 0.045 * H, 0.055 * H], HA, 0.03 * H);
  m.ell(G_HEAD, hp(0, -0.635, 0.92), [0.14 * H, 0.065 * H, 0.075 * H], HA, 0.05 * H);
  // Đệm dưới môi dưới → cằm
  m.ell(G_HEAD, hp(0, -0.73, 0.84), [0.18 * H, 0.09 * H, 0.09 * H], HA, 0.07 * H);
  // Đường khép miệng: tô màu (rãnh hình học sẽ mảnh hơn voxel → răng cưa)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.045;
    m.tint(hp(x, -0.585 + Math.abs(i) * 0.004, 0.99 - x * x * 1.6), 0.035 * H, '#8e4040', 0.55);
  }
  for (const s of [-1, 1]) m.tint(hp(s * 0.16, -0.585, 0.9), 0.05 * H, '#9a4a46', 0.4);

  // Mắt nhắm: hốc mắt, mí, đường khép mi
  const lidLines: V3[][] = [];
  const browLines: V3[][] = [];
  for (const s of [-1, 1]) {
    m.ell(G_HEAD, hp(s * 0.33, -0.07, 1.03), [0.2 * H, 0.14 * H, 0.14 * H], HA, 0.09 * H, true);
    m.ell(G_HEAD, hp(s * 0.33, -0.05, 0.85), [0.17 * H, 0.11 * H, 0.09 * H], HA, 0.06 * H);
    const l0 = hp(s * 0.17, -0.1, 0.9);
    const l1 = hp(s * 0.33, -0.135, 0.935);
    const l2 = hp(s * 0.49, -0.07, 0.82);
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const c = t < 0.5 ? lerpV(l0, l1, t * 2) : lerpV(l1, l2, (t - 0.5) * 2);
      m.tint(c, 0.035 * H, '#8a5048', 0.5);
    }
    lidLines.push([l0, l1, l2]);
    browLines.push([hp(s * 0.16, 0.2, 0.92), hp(s * 0.34, 0.25, 0.9), hp(s * 0.52, 0.18, 0.74)]);
  }

  // Tai
  for (const s of [-1, 1]) {
    const ex = rotAxis(HA[0], HA[1], s * 0.25);
    const ez = rotAxis(HA[2], HA[1], s * 0.25);
    const EA: [V3, V3, V3] = [ex, HA[1], ez];
    const ef = lerp(0.8, 1, face);
    m.ell(G_HEAD, hp(s * 0.9, -0.22, -0.12), [0.07 * H, 0.3 * H * ef, 0.2 * H * ef], EA, 0.03 * H);
    m.torus(G_HEAD, hp(s * 0.95, -0.2, -0.14), ex, 0.18 * H * ef, 0.045 * H, 0.03 * H, false);
    m.ell(G_HEAD, hp(s * 0.92, -0.48, -0.08), [0.06 * H, 0.09 * H * ef, 0.08 * H], EA, 0.03 * H);
    m.ell(G_HEAD, hp(s * 1.01, -0.24, -0.08), [0.06 * H, 0.13 * H * ef, 0.1 * H * ef], EA, 0.02 * H, true);
    m.tint(hp(s * 0.95, -0.25, -0.1), 0.3 * H, '#d0675f', 0.35);
  }

  /* ---- Thân ---- */
  m.cone(G_TORSO, head.p(0, -0.55 * H, -0.3 * H), add(chest, [0, 0.07, -0.005]), 0.42 * H * lerp(1.1, 1, k), 0.085 * wf, 0.05);
  m.ell(G_TORSO, chest, [0.145 * wf, 0.14, 0.125 * wf], null, 0.06);
  m.ell(G_TORSO, add(belly, [0, 0, 0.025]), [0.15 * wf, 0.16, 0.145 * wf], null, 0.08);
  m.cone(G_TORSO, add(chest, [0, 0.04, -0.045]), add(rump, [0, 0.08, -0.03]), 0.115 * wf, 0.12 * wf, 0.08);
  for (const s of [-1, 1]) m.ell(G_TORSO, add(rump, [s * 0.065 * wf, 0.05, -0.03]), [0.1 * wf, 0.1 * wf, 0.1 * wf], null, 0.05);
  m.joint(G_HEAD, G_TORSO, 0.06);

  const nails: NailDef[] = [];
  const pivots = {} as FetusMeshData['pivots'];

  /* ---- Tay ---- */
  for (const s of [-1, 1]) {
    const gU = s < 0 ? G_UARM_L : G_UARM_R;
    const gL = s < 0 ? G_LARM_L : G_LARM_R;
    const S: V3 = [s * 0.135 * wf, chest[1] + 0.045, -0.015];
    m.ell(G_TORSO, S, [0.075 * wf, 0.075 * wf, 0.075 * wf], null, 0.06);

    // Tay phải (s=+1) áp má, tay trái (s=-1) đỡ dưới cằm
    let W: V3;
    let F: V3;
    let D: V3;
    let curl: number;
    if (s > 0) {
      W = hp(1.02, -0.92, 0.28);
      F = head.d(-0.12, 1, 0.3);
      D = orth(head.d(1, 0, 0.15), F);
      curl = 0.55;
    } else {
      W = hp(-0.42, -1.55, 0.5);
      F = head.d(0.6, 0.32, 0.55);
      D = orth(head.d(-0.25, -0.7, 0.7), F);
      curl = 1.55;
    }
    const L1 = 0.165 * limb;
    const L2 = 0.155 * limb;
    const E = ik2(S, W, L1, L2, [s * 0.55, -1, 0.05]);
    pivots[s < 0 ? 'armL' : 'armR'] = S;

    m.cone(gU, S, E, 0.058 * wf, 0.046 * wf, 0.03);
    m.ell(gU, lerpV(S, E, 0.45), [0.06 * wf, 0.06 * wf, L1 * 0.42], Frame.look(S, sub(E, S), [0, 0, 1]).axes(), 0.03);
    m.cone(gL, E, W, 0.046 * wf, 0.033 * wf, 0.03);
    m.ell(gL, lerpV(E, W, 0.38), [0.05 * wf, 0.05 * wf, L2 * 0.4], Frame.look(E, sub(W, E), [0, 0, 1]).axes(), 0.03);
    m.joint(gU, G_TORSO, 0.035);
    m.joint(gU, gL, 0.025);
    // Nếp gấp cổ tay
    const fa = norm(sub(W, E));
    m.torus(gL, add(W, mul(fa, -0.004)), norm(add(fa, F)), 0.036 * wf, 0.0065, 0.01);
    m.tint(E, 0.05, '#e08a7e', 0.15);

    // Bàn tay
    const hf = new Frame(W, cross(D, F), D, F);
    const HF = hf.axes();
    const ts = 1; // phía ngón cái theo trục x của bàn tay
    m.ell(gL, hf.p(0, 0, 0.04 * hs), [0.043 * hs, 0.019 * hs, 0.047 * hs], HF, 0.016);
    m.ell(gL, hf.p(ts * 0.022 * hs, -0.006 * hs, 0.022 * hs), [0.024 * hs, 0.017 * hs, 0.03 * hs], HF, 0.012);
    m.tint(hf.p(0, -0.02 * hs, 0.04 * hs), 0.04 * hs, '#ef9f90', 0.25);

    const fLen = [0.92, 1.0, 0.95, 0.76];
    const sp = 0.0215 * hs;
    for (let f = 0; f < 4; f++) {
      const x = ts * (1.5 - f) * sp;
      let p = hf.p(x, 0.002 * hs, (0.083 - Math.abs(f - 1.5) * 0.006) * hs);
      let dir = rotAxis(F, D, -ts * (f - 1.5) * 0.09);
      const segL = [0.03, 0.021, 0.017].map((v) => v * hs * fLen[f] * lerp(0.8, 1, face));
      const rad = [0.0118, 0.0108, 0.01, 0.0093].map((v) => v * hs * fingerFat);
      const axisX = norm(cross(D, dir));
      const pts: V3[] = [p];
      let up: V3 = D;
      for (let j = 0; j < 3; j++) {
        const c = [0.22, 0.38, 0.3][j] * curl + (f === 3 ? 0.1 : 0);
        dir = rotAxis(dir, axisX, c);
        up = rotAxis(up, axisX, c);
        p = add(p, mul(dir, segL[j]));
        pts.push(p);
      }
      m.chain(gL, pts, rad, 0.0065);
      m.cone(gL, pts[0], pts[0], rad[0], rad[0], 0.01); // gốc ngón hòa vào lòng bàn tay
      // Móng tay
      const tip = pts[3];
      nails.push({
        pos: add(add(tip, mul(dir, -segL[2] * 0.42)), mul(up, rad[3] * 0.78)),
        dir,
        up,
        size: [rad[3] * 0.85, rad[3] * 0.22, segL[2] * 0.42],
        bone: s < 0 ? 1 : 2,
      });
      m.tint(tip, rad[3] * 2.2, '#e57f74', 0.35);
      m.tint(pts[1], rad[1] * 1.6, '#e48c80', 0.18);
    }
    // Ngón cái
    {
      let p = hf.p(ts * 0.036 * hs, -0.009 * hs, 0.03 * hs);
      let dir = norm(add(add(mul(HF[0], ts * 0.55), mul(HF[1], -0.35)), mul(HF[2], 0.75)));
      const axisX = norm(cross(dir, HF[1]));
      let up = orth(add(HF[1], mul(HF[0], ts * 0.6)), dir);
      const pts: V3[] = [p];
      const segL = [0.026, 0.021].map((v) => v * hs);
      const rad = [0.0135, 0.012, 0.0108].map((v) => v * hs * fingerFat);
      for (let j = 0; j < 2; j++) {
        const c = 0.25 * curl;
        dir = rotAxis(dir, axisX, -ts * c);
        up = rotAxis(up, axisX, -ts * c);
        p = add(p, mul(dir, segL[j]));
        pts.push(p);
      }
      m.chain(gL, pts, rad, 0.008);
      nails.push({
        pos: add(add(pts[2], mul(dir, -segL[1] * 0.4)), mul(up, rad[2] * 0.78)),
        dir,
        up,
        size: [rad[2] * 0.85, rad[2] * 0.22, segL[1] * 0.42],
        bone: s < 0 ? 1 : 2,
      });
      m.tint(pts[2], rad[2] * 2.2, '#e57f74', 0.35);
    }
  }

  /* ---- Chân ---- */
  for (const s of [-1, 1]) {
    const gT = s < 0 ? G_THIGH_L : G_THIGH_R;
    const gS = s < 0 ? G_SHIN_L : G_SHIN_R;
    const Hp: V3 = [s * 0.085 * wf, rump[1] + 0.1, 0.02];
    const K: V3 = add(Hp, [s * 0.065, 0.24 * limb, 0.22 * limb]);
    const A: V3 = add(Hp, [-s * 0.025 * limb, -0.02 * limb, 0.25 * limb + (s > 0 ? 0.03 : 0)]);
    pivots[s < 0 ? 'legL' : 'legR'] = Hp;

    m.cone(gT, Hp, K, 0.088 * wf, 0.058 * wf, 0.04);
    m.ell(gT, lerpV(Hp, K, 0.38), [0.096 * wf, 0.096 * wf, len(sub(K, Hp)) * 0.45], Frame.look(Hp, sub(K, Hp), [0, 0, 1]).axes(), 0.04);
    m.cone(gS, K, A, 0.056 * wf, 0.035 * wf, 0.03);
    m.ell(gS, lerpV(K, A, 0.33), [0.06 * wf, 0.06 * wf, len(sub(A, K)) * 0.38], Frame.look(K, sub(A, K), [1, 0, 0]).axes(), 0.03);
    m.joint(gT, G_TORSO, 0.03);
    m.joint(gT, gS, 0.025);
    // Nếp gấp mắt cá + đùi
    const sd = norm(sub(A, K));
    m.torus(gS, add(A, mul(sd, -0.004)), sd, 0.038 * wf, 0.0065, 0.01);
    if (week >= 24) {
      const td = norm(sub(K, Hp));
      m.torus(gT, add(Hp, mul(td, 0.07)), td, 0.095 * wf, 0.007, 0.012);
    }
    m.tint(K, 0.06, '#e08a7e', 0.15);

    // Bàn chân
    const fd = norm([-s * 0.72, -0.28, 0.62]);
    const dors = orth(sub(K, A), fd);
    const ff = new Frame(A, cross(dors, fd), dors, fd);
    const FF = ff.axes();
    const fs = lerp(0.8, 1, k) * wf;
    m.ell(gS, ff.p(0, -0.016 * fs, -0.006 * fs), [0.03 * fs, 0.028 * fs, 0.034 * fs], FF, 0.02);
    m.ell(gS, ff.p(0, -0.01 * fs, 0.042 * fs), [0.036 * fs, 0.023 * fs, 0.06 * fs], FF, 0.02);
    const toeR = [0.0145, 0.011, 0.0102, 0.0095, 0.0088];
    for (let t = 0; t < 5; t++) {
      const side = -s * (t - 1.6) * 0.0135 * fs; // ngón cái phía trong
      const fwd = (0.098 - Math.abs(t - 0.6) * 0.008 - t * 0.003) * fs;
      const tp = ff.p(side, -0.006 * fs, fwd);
      m.ell(gS, tp, [toeR[t] * fs, toeR[t] * fs * 0.85, toeR[t] * fs * 1.15], FF, 0.006);
      m.tint(tp, toeR[t] * fs * 1.6, '#e57f74', 0.3);
    }
    m.tint(ff.p(0, -0.03 * fs, 0.04 * fs), 0.05 * fs, '#ee9e90', 0.2);
  }

  /* ---- Màu vùng mặt ---- */
  for (const s of [-1, 1]) {
    m.tint(hp(s * 0.45, -0.4, 0.75), 0.33 * H, '#e3786e', 0.32);
    m.tint(hp(s * 0.33, -0.06, 0.9), 0.16 * H, '#bf7f78', 0.25);
  }
  m.tint(hp(0, -0.56, 0.98), 0.13 * H, '#c25e5c', 0.7);
  m.tint(hp(0, -0.64, 0.96), 0.12 * H, '#c86662', 0.6);
  m.tint(hp(0, -0.32, 1.05), 0.12 * H, '#e48478', 0.22);

  const pv = pivots;
  pv.head = head.p(0, -0.7 * H, -0.35 * H);

  return {
    model: m,
    head,
    H,
    hairDensity: smooth(25, 38, week),
    hairLen: H * lerp(0.08, 0.2, smooth(26, 40, week)),
    lashDensity: smooth(23, 32, week),
    browDensity: smooth(24, 36, week),
    lidLines,
    browLines,
    nails,
    pivots: pv,
    cordAnchor: add(belly, [0, -0.03, 0.15 * wf]),
    bellyC: add(belly, [0, 0, 0.06]),
    skin,
    scalp: hexToLinear('#6e4232'),
    crown: hp(0.15, 0.7, -0.55),
  };
}

function lerpHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, t));
  return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0');
}

/** Mặt nạ vùng tóc theo toạ độ đầu (đơn vị bán kính đầu) */
function hairMask(u: V3): number {
  const front = Math.max(0, u[2]);
  let m = smooth(-0.02, 0.22, u[1] + 0.3 - front * 0.88);
  m *= smooth(-0.7, -0.42, u[1]);
  // Tránh vùng tai
  if (Math.abs(u[0]) > 0.75 && u[1] < 0.05 && u[1] > -0.6 && u[2] > -0.35) m *= smooth(0.05, -0.15, u[1]);
  return m;
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

export type FetusQuality = 'preview' | 'full';

export function buildFetusMeshData(week: number, quality: FetusQuality = 'full'): FetusMeshData {
  const full = quality === 'full';
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const an = buildAnatomy(week);
  const { model } = an;

  // Miền tính toán
  const bmin: V3 = [Infinity, Infinity, Infinity];
  const bmax: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of model.prims) {
    if (p.sub) continue;
    for (let a = 0; a < 3; a++) {
      bmin[a] = Math.min(bmin[a], p.min[a]);
      bmax[a] = Math.max(bmax[a], p.max[a]);
    }
  }
  const h = full ? 0.0054 : 0.0095;
  const pad = h * 6;
  for (let a = 0; a < 3; a++) {
    bmin[a] -= pad;
    bmax[a] += pad;
  }
  const ev = new Evaluator(model, bmin, bmax, h * 4 * 1.25 + 0.006);
  const raw = surfaceNets(ev, bmin, bmax, h);

  const nv = raw.pos.length / 3;
  const positions = new Float32Array(nv * 3);
  const normals = new Float32Array(nv * 3);
  const colors = new Float32Array(nv * 3);
  const ao = new Float32Array(nv);
  const thin = new Float32Array(nv);
  const w1 = new Float32Array(nv * 4);
  const w2 = new Float32Array(nv * 2);

  const eps = h * 0.5;
  const aoSteps = full ? [0.01, 0.024, 0.042] : [0.012, 0.035];
  let aoMax = 0;
  for (let i = 0; i < aoSteps.length; i++) aoMax += aoSteps[i] * Math.pow(0.6, i);
  const T = 0.045;
  const tau = 0.01;

  for (let v = 0; v < nv; v++) {
    let x = raw.pos[v * 3];
    let y = raw.pos[v * 3 + 1];
    let z = raw.pos[v * 3 + 2];
    // Chiếu lên bề mặt
    const n = ev.grad(x, y, z, eps);
    positions[v * 3] = x;
    positions[v * 3 + 1] = y;
    positions[v * 3 + 2] = z;
    normals[v * 3] = n[0];
    normals[v * 3 + 1] = n[1];
    normals[v * 3 + 2] = n[2];

    // Trọng số nhóm (dùng gd của lần eval tại bề mặt)
    ev.eval(x, y, z);
    const gd = ev.gd;
    let dmin = Infinity;
    for (let g = 0; g < NG; g++) dmin = Math.min(dmin, gd[g]);
    const wg = new Array<number>(NG);
    let ws = 0;
    for (let g = 0; g < NG; g++) {
      wg[g] = gd[g] >= BIG ? 0 : Math.exp(-(gd[g] - dmin) / tau);
      ws += wg[g];
    }
    for (let g = 0; g < NG; g++) wg[g] /= ws || 1;
    const wHead = wg[G_HEAD];
    const wArmL = wg[G_UARM_L] * 0.6 + wg[G_LARM_L];
    const wArmR = wg[G_UARM_R] * 0.6 + wg[G_LARM_R];
    const wLegL = wg[G_THIGH_L] * 0.85 + wg[G_SHIN_L];
    const wLegR = wg[G_THIGH_R] * 0.85 + wg[G_SHIN_R];
    const bd = len(sub([x, y, z], an.bellyC));
    const wBelly = wg[G_TORSO] * Math.exp(-(bd * bd) / (0.13 * 0.13));
    w1.set([wHead, wArmL, wArmR, wLegL], v * 4);
    w2.set([wLegR, wBelly], v * 2);

    // AO
    let occ = 0;
    for (let i = 0; i < aoSteps.length; i++) {
      const s = aoSteps[i];
      const d = ev.eval(x + n[0] * s, y + n[1] * s, z + n[2] * s);
      occ += Math.max(0, s - d) * Math.pow(0.6, i);
    }
    ao[v] = clamp(1 - (occ / aoMax) * 1.6, 0, 1);

    // Độ mỏng (ánh sáng xuyên qua)
    const dq = ev.eval(x - n[0] * T, y - n[1] * T, z - n[2] * T);
    thin[v] = smooth(-0.55 * T, 0.35 * T, dq);

    // Màu
    let r = an.skin[0];
    let gg = an.skin[1];
    let b = an.skin[2];
    for (let ti2 = 0; ti2 < model.tints.length; ti2++) {
      const tn = model.tints[ti2];
      const ddx = x - tn.c[0];
      const ddy = y - tn.c[1];
      const ddz = z - tn.c[2];
      const dd2 = ddx * ddx + ddy * ddy + ddz * ddz;
      if (dd2 > tn.r * tn.r) continue;
      const dd = Math.sqrt(dd2);
      const w = tn.s * smooth(tn.r, tn.r * 0.25, dd);
      r = lerp(r, tn.col[0], w);
      gg = lerp(gg, tn.col[1], w);
      b = lerp(b, tn.col[2], w);
    }
    if (an.hairDensity > 0 && wHead > 0.5) {
      const u = mul(an.head.toLocal([x, y, z]), 1 / an.H);
      const hm = hairMask(u) * an.hairDensity * 0.7;
      r = lerp(r, an.scalp[0], hm);
      gg = lerp(gg, an.scalp[1], hm);
      b = lerp(b, an.scalp[2], hm);
    }
    colors[v * 3] = r;
    colors[v * 3 + 1] = gg;
    colors[v * 3 + 2] = b;
  }

  // Tam giác: chia quad theo đường chéo ngắn, sửa chiều theo pháp tuyến
  const qi = raw.idx;
  const indices = new Uint32Array((qi.length / 4) * 6);
  let ti = 0;
  const P = (i: number): V3 => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
  const N = (i: number): V3 => [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
  for (let q = 0; q < qi.length; q += 4) {
    let a = qi[q];
    let b = qi[q + 1];
    let c = qi[q + 2];
    let d = qi[q + 3];
    const fn = cross(sub(P(b), P(a)), sub(P(c), P(a)));
    const vn = add(add(N(a), N(b)), add(N(c), N(d)));
    if (dot(fn, vn) < 0) {
      const t = b;
      b = d;
      d = t;
    }
    const d1 = len(sub(P(a), P(c)));
    const d2 = len(sub(P(b), P(d)));
    if (d1 <= d2) {
      indices.set([a, b, c, a, c, d], ti);
    } else {
      indices.set([a, b, d, b, c, d], ti);
    }
    ti += 6;
    void a;
    void c;
  }

  // Bao
  let cx = 0;
  let cy = 0;
  let cz = 0;
  const lo: V3 = [Infinity, Infinity, Infinity];
  const hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < nv; v++) {
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], positions[v * 3 + a]);
      hi[a] = Math.max(hi[a], positions[v * 3 + a]);
    }
  }
  cx = (lo[0] + hi[0]) / 2;
  cy = (lo[1] + hi[1]) / 2;
  cz = (lo[2] + hi[2]) / 2;
  let rad = 0;
  for (let v = 0; v < nv; v++) {
    const dx = positions[v * 3] - cx;
    const dy = positions[v * 3 + 1] - cy;
    const dz = positions[v * 3 + 2] - cz;
    rad = Math.max(rad, Math.sqrt(dx * dx + dy * dy + dz * dz));
  }

  /* ---- Tóc ---- */
  const rand = seeded(1000 + Math.round(week));
  const hair: number[] = [];
  const hairCol: number[] = [];
  const project = (p: V3, offset: number, iters = 1): V3 => {
    let q = p;
    for (let it = 0; it < iters; it++) {
      const d = ev.eval(q[0], q[1], q[2]);
      if (d >= BIG) break;
      const g = ev.grad(q[0], q[1], q[2], eps);
      q = sub(q, mul(g, d - offset));
    }
    return q;
  };
  const rootCol = hexToLinear('#2e1c12');
  const tipCol = hexToLinear('#6a4a34');
  const pushStrand = (pts: V3[], c0: V3, c1: V3) => {
    for (let i = 0; i < pts.length - 1; i++) {
      hair.push(...pts[i], ...pts[i + 1]);
      const ta = i / (pts.length - 1);
      const tb = (i + 1) / (pts.length - 1);
      hairCol.push(...lerpV(c0, c1, ta), ...lerpV(c0, c1, tb));
    }
  };

  if (full && an.hairDensity > 0.02) {
    const candidates: number[] = [];
    for (let v = 0; v < nv; v++) {
      if (w1[v * 4] < 0.7) continue;
      const u = mul(an.head.toLocal(P(v)), 1 / an.H);
      const hm = hairMask(u);
      if (hm > 0.05) candidates.push(v, hm);
    }
    const target = Math.round(4200 * an.hairDensity);
    const per = candidates.length / 2 > 0 ? target / (candidates.length / 2) : 0;
    const crown = an.crown;
    for (let c = 0; c < candidates.length; c += 2) {
      const v = candidates[c];
      const hm = candidates[c + 1];
      let count = per * hm;
      while (count > 0) {
        if (rand() > count) break;
        count -= 1;
        const n0 = N(v);
        // Gốc tóc: lệch ngẫu nhiên trên mặt tiếp tuyến
        const t1 = orth([rand() - 0.5, rand() - 0.5, rand() - 0.5], n0);
        let p = project(add(P(v), mul(t1, h * rand())), 0.0012, 2);
        const L = an.hairLen * (0.55 + rand() * 0.7);
        const steps = 6;
        const pts: V3[] = [p];
        const wav = (rand() - 0.5) * 2;
        const jitter: V3 = [rand() - 0.5, rand() - 0.5, rand() - 0.5];
        let bend = (rand() - 0.5) * 0.9;
        for (let sIdx = 0; sIdx < steps; sIdx++) {
          const g = ev.grad(p[0], p[1], p[2], eps);
          const away = sub(p, crown);
          let dir = orth(away, g);
          const swirl = orth(cross(g, away), g);
          dir = norm(add(add(dir, mul(swirl, 0.3 + bend)), mul(orth(jitter, g), 0.35)));
          bend += (rand() - 0.5) * 0.25;
          const lift = 0.0009 + 0.0009 * (sIdx / steps) + wav * 0.0004;
          p = project(add(p, mul(dir, L / steps)), lift);
          pts.push(p);
        }
        pushStrand(pts, rootCol, tipCol);
      }
    }
  }

  // Lông mày
  if (full && an.browDensity > 0.02) {
    const browCol = hexToLinear('#a27a62');
    for (const line of an.browLines) {
      const nB = Math.round(40 * an.browDensity);
      for (let i = 0; i < nB; i++) {
        const t = rand();
        const base = t < 0.5 ? lerpV(line[0], line[1], t * 2) : lerpV(line[1], line[2], (t - 0.5) * 2);
        let p = project(add(base, mul([rand() - 0.5, rand() - 0.5, rand() - 0.5], an.H * 0.06)), 0.0008);
        const outward = norm(sub(line[2], line[0]));
        const pts: V3[] = [p];
        for (let sIdx = 0; sIdx < 3; sIdx++) {
          const g = ev.grad(p[0], p[1], p[2], eps);
          const dir = orth(add(outward, mul(an.head.y, 0.25)), g);
          p = project(add(p, mul(dir, an.H * 0.014)), 0.0006);
          pts.push(p);
        }
        pushStrand(pts, browCol, browCol);
      }
    }
  }

  // Lông mi
  const lashes: number[] = [];
  if (full && an.lashDensity > 0.02) {
    for (const line of an.lidLines) {
      const nL = Math.round(24 * an.lashDensity);
      for (let i = 0; i < nL; i++) {
        const t = (i + rand() * 0.6) / nL;
        const base = t < 0.5 ? lerpV(line[0], line[1], t * 2) : lerpV(line[1], line[2], (t - 0.5) * 2);
        let p = project(base, 0.0005);
        const g = ev.grad(p[0], p[1], p[2], eps);
        let dir = norm(add(add(mul(an.head.y, -0.75), mul(an.head.z, 0.55)), mul(g, 0.4)));
        const outward = norm(sub(line[2], line[0]));
        dir = norm(add(dir, mul(outward, (t - 0.45) * 0.6)));
        const Ll = an.H * lerp(0.035, 0.065, Math.sin(t * Math.PI)) * an.lashDensity;
        const pts: V3[] = [p];
        for (let sIdx = 0; sIdx < 3; sIdx++) {
          dir = norm(add(dir, mul(an.head.z, 0.25 + sIdx * 0.1)));
          p = add(p, mul(dir, Ll / 3));
          pts.push(p);
        }
        for (let j = 0; j < pts.length - 1; j++) lashes.push(...pts[j], ...pts[j + 1]);
      }
    }
  }

  // Móng
  const nails = new Float32Array(an.nails.length * 13);
  an.nails.forEach((nl, i) => {
    nails.set([...nl.pos, ...nl.dir, ...nl.up, ...nl.size, nl.bone], i * 13);
  });

  const hc = an.head.o;
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    week,
    positions,
    normals,
    colors,
    ao,
    thin,
    w1,
    w2,
    indices: indices.subarray(0, ti),
    hair: new Float32Array(hair),
    hairColors: new Float32Array(hairCol),
    lashes: new Float32Array(lashes),
    nails,
    pivots: an.pivots,
    cordAnchor: an.cordAnchor,
    headCenter: [hc[0], hc[1], hc[2]],
    faceForward: an.head.z,
    headUp: an.head.y,
    headRadius: an.H,
    bounds: { center: [cx, cy, cz], radius: rad },
    stats: { ms: Math.round(t1 - t0), verts: nv, tris: ti / 3 },
  };
}

/** Danh sách buffer để chuyển (transfer) qua postMessage */
export function transferables(d: FetusMeshData): ArrayBuffer[] {
  return [
    d.positions,
    d.normals,
    d.colors,
    d.ao,
    d.thin,
    d.w1,
    d.w2,
    d.indices,
    d.hair,
    d.hairColors,
    d.lashes,
    d.nails,
  ].map((a) => a.buffer as ArrayBuffer);
}
