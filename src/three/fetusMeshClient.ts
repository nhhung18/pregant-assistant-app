/**
 * Điều phối việc tạo lưới thai nhi trong Web Worker + cache (bộ nhớ & IndexedDB).
 * Với tuần chưa có cache: trả bản "preview" nhanh trước, rồi bản "full" chi tiết.
 */
import { get, set, del } from 'idb-keyval';
import { buildFetusMeshData, FetusMeshData, FetusQuality, FETUS_MODEL_VERSION } from './fetusSdf';

const CACHE_VERSION = `fetus-mesh-v${FETUS_MODEL_VERSION}`;
const IDB_INDEX_KEY = `${CACHE_VERSION}:index`;
const MAX_IDB_WEEKS = 3;
const MAX_MEM_WEEKS = 4;

type Callback = (data: FetusMeshData, quality: FetusQuality) => void;

interface Job {
  week: number;
  quality: FetusQuality;
  cb: Callback;
  cancelled: boolean;
}

const memCache = new Map<number, FetusMeshData>();
let worker: Worker | null = null;
let workerFailed = false;
let busy = false;
let pending: Job | null = null;
let jobId = 0;
const inflight = new Map<number, Job>();

function rememberMem(week: number, data: FetusMeshData) {
  memCache.delete(week);
  memCache.set(week, data);
  while (memCache.size > MAX_MEM_WEEKS) memCache.delete(memCache.keys().next().value as number);
}

async function storeIdb(week: number, data: FetusMeshData) {
  try {
    const index: number[] = (await get(IDB_INDEX_KEY)) ?? [];
    const next = [week, ...index.filter((w) => w !== week)];
    const evicted = next.splice(MAX_IDB_WEEKS);
    await set(`${CACHE_VERSION}:${week}`, data);
    await set(IDB_INDEX_KEY, next);
    await Promise.all(evicted.map((w) => del(`${CACHE_VERSION}:${w}`)));
  } catch {
    /* bỏ qua: IndexedDB có thể bị chặn (chế độ riêng tư) */
  }
}

async function loadIdb(week: number): Promise<FetusMeshData | null> {
  try {
    const d = (await get(`${CACHE_VERSION}:${week}`)) as FetusMeshData | undefined;
    return d && d.positions ? d : null;
  } catch {
    return null;
  }
}

function getWorker(): Worker | null {
  if (worker || workerFailed) return worker;
  try {
    worker = new Worker(new URL('./fetusSdf.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; quality: FetusQuality; data?: FetusMeshData; error?: string }>) => {
      const job = inflight.get(e.data.id);
      inflight.delete(e.data.id);
      busy = false;
      if (job && e.data.data) {
        finish(job, e.data.data);
      } else if (job && e.data.error) {
        console.warn('[fetus] worker error', e.data.error);
      }
      pump();
    };
    worker.onerror = (e) => {
      console.warn('[fetus] worker failed, fallback to main thread', e.message);
      workerFailed = true;
      worker?.terminate();
      worker = null;
      busy = false;
      const jobs = [...inflight.values()];
      inflight.clear();
      jobs.forEach((j) => runSync(j));
      pump();
    };
  } catch {
    workerFailed = true;
    worker = null;
  }
  return worker;
}

function finish(job: Job, data: FetusMeshData) {
  if (job.quality === 'full') {
    rememberMem(job.week, data);
    void storeIdb(job.week, data);
  }
  if (!job.cancelled) job.cb(data, job.quality);
}

function runSync(job: Job) {
  if (job.cancelled) return;
  const data = buildFetusMeshData(job.week, job.quality);
  finish(job, data);
}

function pump() {
  if (busy || !pending) return;
  const job = pending;
  pending = null;
  if (job.cancelled) return pump();
  const w = getWorker();
  if (!w) {
    // Chạy trên luồng chính, nhường 1 frame để UI kịp vẽ trạng thái "đang tải"
    busy = true;
    setTimeout(() => {
      busy = false;
      runSync(job);
      pump();
    }, 16);
    return;
  }
  busy = true;
  const id = ++jobId;
  inflight.set(id, job);
  w.postMessage({ id, week: job.week, quality: job.quality });
}

function enqueue(job: Job) {
  if (pending) pending.cancelled = true;
  pending = job;
  pump();
}

/**
 * Yêu cầu lưới cho một tuần. Callback có thể được gọi 2 lần (preview rồi full).
 * Trả về hàm huỷ.
 */
export function requestFetusMesh(week: number, cb: Callback): () => void {
  let cancelled = false;
  const jobs: Job[] = [];
  const mem = memCache.get(week);
  if (mem) {
    queueMicrotask(() => !cancelled && cb(mem, 'full'));
    return () => {
      cancelled = true;
    };
  }

  void (async () => {
    const cached = await loadIdb(week);
    if (cancelled) return;
    if (cached) {
      rememberMem(week, cached);
      cb(cached, 'full');
      return;
    }
    const full: Job = { week, quality: 'full', cb, cancelled: false };
    const preview: Job = {
      week,
      quality: 'preview',
      cancelled: false,
      cb: (d, q) => {
        cb(d, q);
        if (!full.cancelled) enqueue(full);
      },
    };
    jobs.push(preview, full);
    enqueue(preview);
  })();

  return () => {
    cancelled = true;
    jobs.forEach((j) => (j.cancelled = true));
  };
}
