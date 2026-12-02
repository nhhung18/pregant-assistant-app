/**
 * Nạp model thai nhi chuyên nghiệp (.glb) nếu có.
 *
 * Đặt file vào `public/models/fetus/` và khai báo trong `public/models/fetus/manifest.json`:
 *
 * {
 *   "models": [
 *     { "fromWeek": 9,  "toWeek": 19, "url": "/models/fetus/fetus-12w.glb" },
 *     { "fromWeek": 20, "toWeek": 40, "url": "/models/fetus/fetus-30w.glb",
 *       "rotation": [0, -0.5, 0], "cordAnchor": [0, -0.2, 0.15], "fill": 0.95 }
 *   ]
 * }
 *
 * - Tuần không nằm trong manifest (hoặc không có manifest) → dùng mô hình dựng bằng code.
 * - Hỗ trợ glTF nén Meshopt (gltfpack -cc). Nếu model có animation, clip đầu tiên sẽ tự chạy.
 */
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface FetusGlbEntry {
  fromWeek: number;
  toWeek: number;
  url: string;
  /** Xoay thêm (radian) để em bé đúng tư thế: đầu +Y, mặt hướng +Z */
  rotation?: [number, number, number];
  /** Điểm gắn dây rốn trong toạ độ model (sau khi xoay) */
  cordAnchor?: [number, number, number];
  /** Tỉ lệ khối cầu bao so với túi ối (mặc định theo tuần) */
  fill?: number;
  /** Giữ nguyên vật liệu của model (mặc định true) */
  keepMaterials?: boolean;
}

const MANIFEST_URL = '/models/fetus/manifest.json';
let manifestPromise: Promise<FetusGlbEntry[]> | null = null;
const gltfCache = new Map<string, Promise<GLTF>>();

export function loadFetusManifest(): Promise<FetusGlbEntry[]> {
  if (!manifestPromise) {
    manifestPromise = fetch(MANIFEST_URL, { cache: 'no-cache' })
      .then(async (r) => {
        console.log('[fetusGlb] manifest status:', r.status, 'content-type:', r.headers.get('content-type'));
        if (!r.ok) { console.warn('[fetusGlb] manifest not ok'); return []; }
        const ct = r.headers.get('content-type') ?? '';
        if (!ct.includes('json')) { console.warn('[fetusGlb] manifest wrong content-type:', ct); return []; }
        const j = await r.json();
        console.log('[fetusGlb] manifest loaded:', j);
        return Array.isArray(j?.models) ? (j.models as FetusGlbEntry[]) : [];
      })
      .catch((err) => { console.error('[fetusGlb] manifest fetch error:', err); return []; });
  }
  return manifestPromise;
}

export function findGlbEntry(entries: FetusGlbEntry[], week: number): FetusGlbEntry | undefined {
  return entries.find((e) => week >= e.fromWeek && week <= e.toWeek);
}

function loadGltf(url: string): Promise<GLTF> {
  let p = gltfCache.get(url);
  if (!p) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(url);
    p.catch(() => gltfCache.delete(url));
    gltfCache.set(url, p);
  }
  return p;
}

export interface LoadedGlbFetus {
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  cordAnchor: THREE.Vector3;
  fill?: number;
}

export async function loadGlbFetus(entry: FetusGlbEntry): Promise<LoadedGlbFetus> {
  const gltf = await loadGltf(entry.url);
  const model = cloneSkinned(gltf.scene) as THREE.Object3D;
  const root = new THREE.Group();
  if (entry.rotation) model.rotation.set(...entry.rotation);
  root.add(model);

  // Thu thập tâm của từng mesh để tính median, loại bỏ outlier
  const meshBoxes: { mesh: THREE.Mesh; box: THREE.Box3; center: THREE.Vector3 }[] = [];
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const box = new THREE.Box3().setFromObject(mesh);
    if (!box.isEmpty()) {
      meshBoxes.push({ mesh, box, center: box.getCenter(new THREE.Vector3()) });
    }
  });

  // Tính median center để phát hiện outlier
  if (meshBoxes.length > 1) {
    const xs = meshBoxes.map(m => m.center.x).sort((a, b) => a - b);
    const ys = meshBoxes.map(m => m.center.y).sort((a, b) => a - b);
    const zs = meshBoxes.map(m => m.center.z).sort((a, b) => a - b);
    const mid = Math.floor(meshBoxes.length / 2);
    const medianCenter = new THREE.Vector3(xs[mid], ys[mid], zs[mid]);

    // Tính khoảng cách trung bình từ median
    const dists = meshBoxes.map(m => m.center.distanceTo(medianCenter));
    const avgDist = dists.reduce((a, b) => a + b, 0) / dists.length || 1;

    // Ẩn mesh nằm quá xa (5× trung bình) — đèn/camera/môi trường bị xuất nhầm
    meshBoxes.forEach(({ mesh, center }, i) => {
      if (center.distanceTo(medianCenter) > avgDist * 5) {
        console.warn('[fetusGlb] ẩn mesh ngoại lệ:', mesh.name, 'center:', center.toArray().map(v => v.toFixed(1)));
        mesh.visible = false;
      }
    });
  }

  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    if (entry.keepMaterials === false) {
      mesh.material = new THREE.MeshPhysicalMaterial({
        color: '#d9967a',
        roughness: 0.5,
        sheen: 0.6,
        sheenColor: new THREE.Color('#ffd2c0'),
      });
    }
  });

  let mixer: THREE.AnimationMixer | null = null;
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(gltf.animations[0]).play();
  }

  root.updateMatrixWorld(true);
  // Tính bounds chỉ từ mesh visible (đã lọc outlier)
  const box = new THREE.Box3();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.visible) box.expandByObject(mesh);
  });
  if (box.isEmpty()) new THREE.Box3().setFromObject(root); // fallback
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const cordAnchor = entry.cordAnchor
    ? new THREE.Vector3(...entry.cordAnchor)
    : new THREE.Vector3(center.x, center.y - size.y * 0.15, box.max.z - size.z * 0.1);

  return { root, mixer, cordAnchor, fill: entry.fill };
}
