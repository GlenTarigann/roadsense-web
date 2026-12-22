import * as ort from "onnxruntime-web";
import { CLASS_META } from "./scoring";
import { DamageCounts, DetectionBox } from "./types";

const MODEL_PATH = "/models/best.onnx";
const INPUT_SIZE = 640;
const NMS_IOU_THRESHOLD = 0.45;
const BASE_CANDIDATE_THRESHOLD = 0.15;

// Gunakan CDN WASM resmi versi persis sama dengan package.json (1.31.1) agar bebas error versi & CORS di Vercel
if (typeof window !== "undefined") {
  ort.env.wasm.wasmPaths =
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
}

let cachedSession: ort.InferenceSession | null = null;
let sessionPromise: Promise<ort.InferenceSession | null> | null = null;
let modelAvailability: "unknown" | "ready" | "missing" = "unknown";

// Antrean async (mutex) agar tidak pernah ada dua session.run() paralel pada WASM session yang sama
let inferenceQueue: Promise<void> = Promise.resolve();

function runSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = inferenceQueue.then(fn, fn);
  inferenceQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function isOnnxSessionLoaded(): boolean {
  return cachedSession !== null;
}

export async function checkOnnxModelStatus(): Promise<"ready" | "missing"> {
  if (modelAvailability !== "unknown") return modelAvailability;
  try {
    const res = await fetch(MODEL_PATH, { method: "HEAD" });
    if (res.ok) {
      modelAvailability = "ready";
      return "ready";
    }
    modelAvailability = "missing";
    return "missing";
  } catch {
    modelAvailability = "missing";
    return "missing";
  }
}

async function getSession(): Promise<ort.InferenceSession | null> {
  if (cachedSession) return cachedSession;
  if (sessionPromise) return sessionPromise;

  sessionPromise = (async () => {
    const status = await checkOnnxModelStatus();
    if (status === "missing") return null;

    const session = await ort.InferenceSession.create(MODEL_PATH, {
      executionProviders: ["wasm"],
    });
    cachedSession = session;
    return session;
  })().catch((err) => {
    sessionPromise = null;
    throw err;
  });

  return sessionPromise;
}

function computeIoU(a: DetectionBox, b: DetectionBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const inter = interW * interH;
  const union = a.width * a.height + b.width * b.height - inter;
  return union <= 0 ? 0 : inter / union;
}

function applyNms(boxes: DetectionBox[], iouThreshold: number): DetectionBox[] {
  const sorted = [...boxes].sort((a, b) => b.confidence - a.confidence);
  const kept: DetectionBox[] = [];
  for (const cand of sorted) {
    let overlap = false;
    for (const k of kept) {
      if (cand.classId === k.classId && computeIoU(cand, k) > iouThreshold) {
        overlap = true;
        break;
      }
    }
    if (!overlap) kept.push(cand);
  }
  return kept;
}

/**
 * Fallback simulasi deterministik khusus saat file public/models/best.onnx
 * belum dimasukkan (agar UI, Peta, MySQL TiDB, & CSV bisa langsung diuji hari ini).
 */
function simulateDetections(
  imgW: number,
  imgH: number,
  fileHint: string,
  confThreshold: number
): DetectionBox[] {
  const hint = fileHint.toLowerCase();
  const candidates: DetectionBox[] = [];

  if (hint.includes("mulus") || hint.includes("baik") || hint.includes("clean")) {
    return [];
  } else if (hint.includes("retak") || hint.includes("crack")) {
    candidates.push(
      {
        classId: 2,
        code: "D20",
        label: CLASS_META[2].name,
        confidence: 0.84,
        x: imgW * 0.16,
        y: imgH * 0.42,
        width: imgW * 0.34,
        height: imgH * 0.36,
      },
      {
        classId: 1,
        code: "D10",
        label: CLASS_META[1].name,
        confidence: 0.72,
        x: imgW * 0.56,
        y: imgH * 0.32,
        width: imgW * 0.3,
        height: imgH * 0.14,
      },
      {
        classId: 0,
        code: "D00",
        label: CLASS_META[0].name,
        confidence: 0.68,
        x: imgW * 0.62,
        y: imgH * 0.54,
        width: imgW * 0.14,
        height: imgH * 0.34,
      }
    );
  } else {
    // Default demo: 2 lubang + 1 retak buaya
    candidates.push(
      {
        classId: 3,
        code: "D40",
        label: CLASS_META[3].name,
        confidence: 0.91,
        x: imgW * 0.22,
        y: imgH * 0.48,
        width: imgW * 0.26,
        height: imgH * 0.22,
      },
      {
        classId: 3,
        code: "D40",
        label: CLASS_META[3].name,
        confidence: 0.83,
        x: imgW * 0.56,
        y: imgH * 0.55,
        width: imgW * 0.22,
        height: imgH * 0.19,
      },
      {
        classId: 2,
        code: "D20",
        label: CLASS_META[2].name,
        confidence: 0.76,
        x: imgW * 0.38,
        y: imgH * 0.24,
        width: imgW * 0.3,
        height: imgH * 0.2,
      }
    );
  }

  return candidates.filter((b) => b.confidence >= confThreshold);
}

export interface InferenceOutcome {
  mode: "onnx" | "simulation";
  boxes: DetectionBox[];
  /** Semua kandidat pasca-NMS (>= 0.15) untuk filter slider instan tanpa session.run ulang */
  allBoxes: DetectionBox[];
  counts: DamageCounts;
  avgConfidence: number;
  inferenceMs: number;
  imageWidth: number;
  imageHeight: number;
}

export type InferenceStage = "loading-model" | "running-inference";

function summarizeBoxes(boxes: DetectionBox[]): {
  counts: DamageCounts;
  avgConfidence: number;
} {
  const counts: DamageCounts = { D00: 0, D10: 0, D20: 0, D40: 0 };
  let confSum = 0;
  for (const b of boxes) {
    counts[b.code] += 1;
    confSum += b.confidence;
  }
  const avgConfidence = boxes.length > 0 ? Number((confSum / boxes.length).toFixed(3)) : 0;
  return { counts, avgConfidence };
}

export function filterOutcomeByThreshold(
  outcome: InferenceOutcome,
  confThreshold: number
): InferenceOutcome {
  const boxes = outcome.allBoxes.filter((b) => b.confidence >= confThreshold);
  const { counts, avgConfidence } = summarizeBoxes(boxes);
  return {
    ...outcome,
    boxes,
    counts,
    avgConfidence,
  };
}

export async function runRoadDamageDetection(
  image: HTMLImageElement,
  confThreshold = 0.4,
  fileHint = "",
  onStage?: (stage: InferenceStage) => void
): Promise<InferenceOutcome> {
  const imgW = image.naturalWidth || image.width;
  const imgH = image.naturalHeight || image.height;
  const minDecodeThreshold = Math.min(BASE_CANDIDATE_THRESHOLD, confThreshold);

  if (!cachedSession) {
    onStage?.("loading-model");
  }
  const session = await getSession();

  onStage?.("running-inference");
  const t0 = performance.now();

  let allBoxes: DetectionBox[] = [];
  let mode: "onnx" | "simulation" = "simulation";

  if (!session) {
    // Mode simulasi UI sementara hingga best.onnx tersedia di public/models/
    await new Promise((r) => setTimeout(r, 260));
    allBoxes = simulateDetections(imgW, imgH, fileHint, minDecodeThreshold);
  } else {
    mode = "onnx";
    // 1. Letterbox preprocessing ke 640x640 (menjaga rasio aspek)
    const scale = Math.min(INPUT_SIZE / imgW, INPUT_SIZE / imgH);
    const newW = Math.round(imgW * scale);
    const newH = Math.round(imgH * scale);
    const padX = Math.floor((INPUT_SIZE - newW) / 2);
    const padY = Math.floor((INPUT_SIZE - newH) / 2);

    const offscreen = document.createElement("canvas");
    offscreen.width = INPUT_SIZE;
    offscreen.height = INPUT_SIZE;
    const ctx = offscreen.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context tidak tersedia.");

    ctx.fillStyle = "#727272";
    ctx.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE);
    ctx.drawImage(image, 0, 0, imgW, imgH, padX, padY, newW, newH);

    const imgData = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE).data;
    const planeSize = INPUT_SIZE * INPUT_SIZE;
    const floatInput = new Float32Array(3 * planeSize);

    for (let i = 0; i < planeSize; i++) {
      floatInput[i] = imgData[i * 4] / 255.0; // R
      floatInput[planeSize + i] = imgData[i * 4 + 1] / 255.0; // G
      floatInput[2 * planeSize + i] = imgData[i * 4 + 2] / 255.0; // B
    }

    const inputName = session.inputNames[0];

    // 2. Serialisasi session.run via mutex + dispose tensor di finally agar aman di WASM
    const rawBoxes = await runSerialized(async () => {
      const tensor = new ort.Tensor("float32", floatInput, [1, 3, INPUT_SIZE, INPUT_SIZE]);
      let outputs: ort.InferenceSession.OnnxValueMapType | null = null;
      try {
        outputs = await session.run({ [inputName]: tensor });
        const outTensor = outputs[session.outputNames[0]];
        const data = outTensor.data as Float32Array;
        const dims = outTensor.dims; // Umumnya [1, 8, 8400] atau [1, 8400, 8]

        const decoded: DetectionBox[] = [];
        const isChannelsFirst = dims.length === 3 && dims[1] < dims[2];
        const numAttrs = isChannelsFirst ? dims[1] : dims[2];
        const numAnchors = isChannelsFirst ? dims[2] : dims[1];
        const numClasses = Math.min(4, numAttrs - 4);

        for (let i = 0; i < numAnchors; i++) {
          let bestClass = -1;
          let bestScore = 0;

          for (let c = 0; c < numClasses; c++) {
            const score = isChannelsFirst
              ? data[(4 + c) * numAnchors + i]
              : data[i * numAttrs + (4 + c)];
            if (score > bestScore) {
              bestScore = score;
              bestClass = c;
            }
          }

          if (bestScore < minDecodeThreshold || bestClass < 0 || !CLASS_META[bestClass]) {
            continue;
          }

          const cx = isChannelsFirst ? data[0 * numAnchors + i] : data[i * numAttrs + 0];
          const cy = isChannelsFirst ? data[1 * numAnchors + i] : data[i * numAttrs + 1];
          const bw = isChannelsFirst ? data[2 * numAnchors + i] : data[i * numAttrs + 2];
          const bh = isChannelsFirst ? data[3 * numAnchors + i] : data[i * numAttrs + 3];

          const x1 = Math.max(0, (cx - bw / 2 - padX) / scale);
          const y1 = Math.max(0, (cy - bh / 2 - padY) / scale);
          const x2 = Math.min(imgW, (cx + bw / 2 - padX) / scale);
          const y2 = Math.min(imgH, (cy + bh / 2 - padY) / scale);

          if (x2 - x1 < 4 || y2 - y1 < 4) continue;

          decoded.push({
            classId: bestClass,
            code: CLASS_META[bestClass].code,
            label: CLASS_META[bestClass].name,
            confidence: bestScore,
            x: x1,
            y: y1,
            width: x2 - x1,
            height: y2 - y1,
          });
        }

        return decoded;
      } finally {
        tensor.dispose?.();
        if (outputs) {
          for (const val of Object.values(outputs)) {
            val?.dispose?.();
          }
        }
      }
    });

    allBoxes = applyNms(rawBoxes, NMS_IOU_THRESHOLD);
  }

  const inferenceMs = Math.max(1, Math.round(performance.now() - t0));
  const boxes = allBoxes.filter((b) => b.confidence >= confThreshold);
  const { counts, avgConfidence } = summarizeBoxes(boxes);

  return {
    mode,
    boxes,
    allBoxes,
    counts,
    avgConfidence,
    inferenceMs,
    imageWidth: imgW,
    imageHeight: imgH,
  };
}

export function drawDetectionsOnCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  boxes: DetectionBox[]
): void {
  const imgW = image.naturalWidth || image.width;
  const imgH = image.naturalHeight || image.height;
  canvas.width = imgW;
  canvas.height = imgH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, imgW, imgH);
  ctx.drawImage(image, 0, 0, imgW, imgH);

  const strokeW = Math.max(2, Math.round(Math.min(imgW, imgH) / 220));
  const fontSize = Math.max(13, Math.round(Math.min(imgW, imgH) / 36));
  ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;

  for (const box of boxes) {
    const meta = CLASS_META[box.classId];
    const color = meta?.color || "#DC2626";

    // Kotak bounding box + isian transparan tipis
    ctx.fillStyle = `${color}22`;
    ctx.fillRect(box.x, box.y, box.width, box.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeW;
    ctx.strokeRect(box.x, box.y, box.width, box.height);

    // Label kode + confidence (clamp X agar tidak terpotong di foto portrait/tepi kanan)
    const text = `${box.code} ${box.label} ${Math.round(box.confidence * 100)}%`;
    const pad = 6;
    const textW = ctx.measureText(text).width;
    const labelW = textW + pad * 2;
    const textH = fontSize + 8;
    const labelX = Math.max(0, Math.min(box.x, imgW - labelW));
    const labelY = box.y > textH + 4 ? box.y - textH : box.y;

    ctx.fillStyle = color;
    ctx.fillRect(labelX, labelY, labelW, textH);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(text, labelX + pad, labelY + fontSize + 1);
  }
}

/**
 * Buat thumbnail JPEG kecil (<80 KB) dari canvas ber-kotak deteksi untuk disimpan ke MySQL TiDB
 */
export function createCompressedThumbnail(canvas: HTMLCanvasElement, maxWidth = 420): string {
  const scale = Math.min(1, maxWidth / Math.max(1, canvas.width));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(canvas.width * scale));
  out.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = out.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.68);
}
