import {
  BUNNY_IMAGE_URL,
  LEFT_EYE_SPEC,
  RIGHT_EYE_SPEC,
  type IrisSpec,
} from './bunnyRigConfig';

export interface BunnyPreparedAssets {
  sourceCanvas: HTMLCanvasElement;
  leftIrisCanvas: HTMLCanvasElement;
  rightIrisCanvas: HTMLCanvasElement;
  eyeMaskCanvas: HTMLCanvasElement;
}

const CLEAN_SRC_W = 2048;
const CLEAN_SRC_H = 1152;

function buildCleanBunnySourceCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CLEAN_SRC_W;
  canvas.height = CLEAN_SRC_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.fillStyle = '#fdedf0';
  ctx.fillRect(0, 0, CLEAN_SRC_W, CLEAN_SRC_H);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, CLEAN_SRC_W, CLEAN_SRC_H);

  return canvas;
}

export async function prepareBunnyAssets(): Promise<BunnyPreparedAssets> {
  const sourceImage = await loadImage(BUNNY_IMAGE_URL);
  const sourceCanvas = buildCleanBunnySourceCanvas(sourceImage);
  const leftIrisCanvas = extractIrisCanvas(sourceImage, LEFT_EYE_SPEC);
  const rightIrisCanvas = extractIrisCanvas(sourceImage, RIGHT_EYE_SPEC);
  const eyeMaskCanvas = buildEyeMaskCanvas();

  return {
    sourceCanvas,
    leftIrisCanvas,
    rightIrisCanvas,
    eyeMaskCanvas,
  };
}

const IRIS_TEX_SIZE = 256;
const IRIS_TEX_RADIUS_PX = 114;
const MASK_W = 1024;
const MASK_H = 576;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function extractIrisCanvas(
  img: HTMLImageElement,
  spec: IrisSpec
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = IRIS_TEX_SIZE;
  canvas.height = IRIS_TEX_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;

  const halfSpan = IRIS_TEX_SIZE * 0.5;
  const scaleFactor = halfSpan / IRIS_TEX_RADIUS_PX;
  const srcHalfW = spec.rx * imgW * scaleFactor;
  const srcHalfH = spec.ry * imgH * scaleFactor;
  const srcCx = spec.center.x * imgW;
  const srcCy = spec.center.y * imgH;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    srcCx - srcHalfW,
    srcCy - srcHalfH,
    srcHalfW * 2,
    srcHalfH * 2,
    0,
    0,
    IRIS_TEX_SIZE,
    IRIS_TEX_SIZE
  );

  const imageData = ctx.getImageData(0, 0, IRIS_TEX_SIZE, IRIS_TEX_SIZE);
  const srcData = new Uint8ClampedArray(imageData.data);
  const out = imageData.data;

  const sampleBilinear = (px: number, py: number): [number, number, number] => {
    const cx = clamp(px, 0, IRIS_TEX_SIZE - 1.001);
    const cy = clamp(py, 0, IRIS_TEX_SIZE - 1.001);
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const fx = cx - x0;
    const fy = cy - y0;

    const i00 = (y0 * IRIS_TEX_SIZE + x0) * 4;
    const i10 = (y0 * IRIS_TEX_SIZE + (x0 + 1)) * 4;
    const i01 = ((y0 + 1) * IRIS_TEX_SIZE + x0) * 4;
    const i11 = ((y0 + 1) * IRIS_TEX_SIZE + (x0 + 1)) * 4;

    const w00 = (1 - fx) * (1 - fy);
    const w10 = fx * (1 - fy);
    const w01 = (1 - fx) * fy;
    const w11 = fx * fy;

    return [
      srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11,
      srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11,
      srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11,
    ];
  };

  for (let y = 0; y < IRIS_TEX_SIZE; y++) {
    for (let x = 0; x < IRIS_TEX_SIZE; x++) {
      const idx = (y * IRIS_TEX_SIZE + x) * 4;
      const nx = (x - halfSpan) / IRIS_TEX_RADIUS_PX;
      const ny = (y - halfSpan) / IRIS_TEX_RADIUS_PX;
      const r = Math.hypot(nx, ny);

      let R = srcData[idx];
      let G = srcData[idx + 1];
      let B = srcData[idx + 2];

      if (ny > 0.58 && r > 0.66 && r < 1.06) {
        const lum = (R + G + B) / 3;
        const warmBias = R - B;
        const furScore =
          smoothstep(105, 162, lum) *
          smoothstep(-16, 4, warmBias) *
          smoothstep(0.58, 0.78, ny) *
          smoothstep(0.66, 0.8, r);

        const rimHeal =
          smoothstep(0.84, 0.96, r) *
          smoothstep(0.72, 0.86, ny) *
          smoothstep(85, 130, lum);

        const healWeight = clamp(Math.max(furScore, rimHeal), 0, 1);

        if (healWeight > 0.001) {
          const rClamped = Math.min(r, 0.99);
          const sideSign = nx >= 0 ? 1 : -1;
          const refAngle = sideSign > 0 ? 0.56 : Math.PI - 0.56;
          const sx = halfSpan + Math.cos(refAngle) * rClamped * IRIS_TEX_RADIUS_PX;
          const sy = halfSpan + Math.sin(refAngle) * rClamped * IRIS_TEX_RADIUS_PX;
          const [cR, cG, cB] = sampleBilinear(sx, sy);

          const shade = 0.86;
          R = R * (1 - healWeight) + cR * shade * healWeight;
          G = G * (1 - healWeight) + cG * shade * healWeight;
          B = B * (1 - healWeight) + cB * shade * healWeight;
        }
      }

      const alpha = smoothstep(1.015, 0.935, r);

      out[idx] = Math.round(clamp(R, 0, 255));
      out[idx + 1] = Math.round(clamp(G, 0, 255));
      out[idx + 2] = Math.round(clamp(B, 0, 255));
      out[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function traceSmoothClosedSpline(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  w: number,
  h: number
): void {
  const n = pts.length;
  if (n < 3) return;
  const startX = (pts[n - 1][0] + pts[0][0]) * 0.5 * w;
  const startY = (pts[n - 1][1] + pts[0][1]) * 0.5 * h;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const midX = (curr[0] + next[0]) * 0.5 * w;
    const midY = (curr[1] + next[1]) * 0.5 * h;
    ctx.quadraticCurveTo(curr[0] * w, curr[1] * h, midX, midY);
  }
  ctx.closePath();
}

function buildEyeMaskCanvas(): HTMLCanvasElement {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = MASK_W;
  outCanvas.height = MASK_H;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx) return outCanvas;

  const renderChannel = (drawFn: (ctx: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = MASK_W;
    c.height = MASK_H;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, MASK_W, MASK_H);
    drawFn(ctx);
    return ctx.getImageData(0, 0, MASK_W, MASK_H).data;
  };

  const leftData = renderChannel((ctx) => {
    ctx.save();
    ctx.filter = 'blur(2.0px)';
    traceSmoothClosedSpline(ctx, LEFT_EYE_SPEC.socketPoints, MASK_W, MASK_H);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });

  const rightData = renderChannel((ctx) => {
    ctx.save();
    ctx.filter = 'blur(2.0px)';
    traceSmoothClosedSpline(ctx, RIGHT_EYE_SPEC.socketPoints, MASK_W, MASK_H);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });

  const aoData = renderChannel((ctx) => {
    const drawSocketAO = (spec: IrisSpec) => {
      ctx.save();
      traceSmoothClosedSpline(ctx, spec.socketPoints, MASK_W, MASK_H);
      ctx.clip();

      ctx.filter = 'blur(7px)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 10;
      ctx.translate(0, 4.5);
      traceSmoothClosedSpline(ctx, spec.socketPoints, MASK_W, MASK_H);
      ctx.stroke();
      ctx.restore();
    };
    drawSocketAO(LEFT_EYE_SPEC);
    drawSocketAO(RIGHT_EYE_SPEC);
  });

  const packed = outCtx.createImageData(MASK_W, MASK_H);
  const d = packed.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = leftData[i];
    d[i + 1] = rightData[i];
    d[i + 2] = aoData[i];
    d[i + 3] = 255;
  }
  outCtx.putImageData(packed, 0, 0);
  return outCanvas;
}
