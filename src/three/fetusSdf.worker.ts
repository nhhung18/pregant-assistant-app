/// <reference lib="webworker" />
import { buildFetusMeshData, transferables, FetusQuality } from './fetusSdf';

interface Req {
  id: number;
  week: number;
  quality: FetusQuality;
}

self.onmessage = (e: MessageEvent<Req>) => {
  const { id, week, quality } = e.data;
  try {
    const data = buildFetusMeshData(week, quality);
    (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, quality, data }, transferables(data));
  } catch (err) {
    (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, quality, error: String(err) });
  }
};
