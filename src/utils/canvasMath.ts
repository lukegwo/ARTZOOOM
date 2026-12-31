export const TARGET_EXPORT_WIDTH = 1179;
export const TARGET_EXPORT_HEIGHT = 2556;
export const PREVIEW_ASPECT_RATIO = TARGET_EXPORT_WIDTH / TARGET_EXPORT_HEIGHT;

export interface TransformState {
  /** CSS pixels per natural image pixel */
  scale: number;
  /** Offset in CSS pixels of the image center from the frame center */
  x: number;
  y: number;
}

export interface CanvasMetrics {
  frameW: number;
  frameH: number;
  natW: number;
  natH: number;
  coverScale: number;
  maxScale: number;
}

export function computeCanvasMetrics(
  frameW: number,
  frameH: number,
  natW: number,
  natH: number,
): CanvasMetrics {
  const safeFrameW = Math.max(1, frameW);
  const safeFrameH = Math.max(1, frameH);
  const safeNatW = Math.max(1, natW);
  const safeNatH = Math.max(1, natH);

  const coverScale = Math.max(safeFrameW / safeNatW, safeFrameH / safeNatH);
  // Strict 1:1 physical pixel ceiling relative to the 1179x2556 export target.
  // Never interpolate beyond natural pixels; if the source is slightly smaller
  // than 1179x2556 at cover, lock maxScale to coverScale.
  const nativeScaleLimit = Math.min(
    safeFrameW / TARGET_EXPORT_WIDTH,
    safeFrameH / TARGET_EXPORT_HEIGHT,
  );
  const maxScale = Math.max(coverScale, nativeScaleLimit);

  return {
    frameW: safeFrameW,
    frameH: safeFrameH,
    natW: safeNatW,
    natH: safeNatH,
    coverScale,
    maxScale,
  };
}

export function getPanBounds(
  scale: number,
  metrics: CanvasMetrics,
): { maxX: number; maxY: number } {
  const dispW = metrics.natW * scale;
  const dispH = metrics.natH * scale;
  return {
    maxX: Math.max(0, (dispW - metrics.frameW) / 2),
    maxY: Math.max(0, (dispH - metrics.frameH) / 2),
  };
}

export function clampTransformState(
  state: TransformState,
  metrics: CanvasMetrics,
): TransformState {
  const scale = Math.min(metrics.maxScale, Math.max(metrics.coverScale, state.scale));
  const { maxX, maxY } = getPanBounds(scale, metrics);
  const x = Math.min(maxX, Math.max(-maxX, state.x));
  const y = Math.min(maxY, Math.max(-maxY, state.y));
  return { scale, x, y };
}

/**
 * Nonlinear asymptotic rubber-band damping:
 * overshoot / (1 + k * |overshoot|)
 */
export function rubberBand(overshoot: number, k: number): number {
  if (overshoot === 0) return 0;
  return overshoot / (1 + k * Math.abs(overshoot));
}

/**
 * Map an unconstrained (raw) gesture transform to its visually damped transform.
 * - Under-zoom (< coverScale): noticeable elastic resistance exposing themeColor frame.
 * - Over-zoom (> maxScale): crisp tight resistance signaling native pixel limit.
 * - Pan outside image edges: smooth four-way elastic resistance.
 */
export function applyRubberBand(
  raw: TransformState,
  metrics: CanvasMetrics,
): { visual: TransformState; hitMaxLimit: boolean } {
  let scale = raw.scale;
  let hitMaxLimit = false;

  if (raw.scale < metrics.coverScale) {
    const deficit = raw.scale - metrics.coverScale;
    // Normalized relative scale overshoot so feel is consistent across image resolutions
    const ratio = deficit / metrics.coverScale;
    const dampedRatio = rubberBand(ratio, 3.2);
    scale = metrics.coverScale * Math.max(0.72, 1 + dampedRatio);
  } else if (raw.scale > metrics.maxScale) {
    hitMaxLimit = true;
    const excess = raw.scale - metrics.maxScale;
    const ratio = excess / metrics.maxScale;
    const dampedRatio = rubberBand(ratio, 18);
    scale = metrics.maxScale * (1 + Math.min(0.035, dampedRatio));
  }

  // Pan bounds computed against the damped visual scale (clamped at coverScale minimum
  // so shrinking below cover gently centers the artwork while still permitting tactile pull)
  const { maxX, maxY } = getPanBounds(scale, metrics);
  const panK = 2.4 / Math.max(metrics.frameW, 200);

  let x = raw.x;
  if (raw.x > maxX) {
    x = maxX + rubberBand(raw.x - maxX, panK);
  } else if (raw.x < -maxX) {
    x = -maxX + rubberBand(raw.x + maxX, panK);
  }

  let y = raw.y;
  if (raw.y > maxY) {
    y = maxY + rubberBand(raw.y - maxY, panK);
  } else if (raw.y < -maxY) {
    y = -maxY + rubberBand(raw.y + maxY, panK);
  }

  return {
    visual: { scale, x, y },
    hitMaxLimit,
  };
}

export interface ExportResult {
  ok: true;
  dataUrl: string;
  width: number;
  height: number;
}

export interface ExportFailure {
  ok: false;
  reason: 'cors' | 'not-ready' | 'error';
  message: string;
}

/**
 * Renders the exact full-bleed cropped region of the artwork into an offscreen
 * 1179 × 2556 canvas. Always clamps the state first so mid-bounce exports never
 * capture borders, whitespace, or black seams.
 */
export function exportWallpaperDataUrl(
  img: HTMLImageElement,
  metrics: CanvasMetrics,
  state: TransformState,
  drawOverlay?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
): ExportResult | ExportFailure {
  if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
    return {
      ok: false,
      reason: 'not-ready',
      message: '画作仍在加载中，请稍候再试。',
    };
  }

  const clamped = clampTransformState(state, metrics);
  const { frameW, frameH, natW, natH } = metrics;

  // Frame corners mapped back into natural image pixel space
  const imgCenterX = frameW / 2 + clamped.x;
  const imgCenterY = frameH / 2 + clamped.y;

  const rawSx = (0 - imgCenterX) / clamped.scale + natW / 2;
  const rawSy = (0 - imgCenterY) / clamped.scale + natH / 2;
  const rawSw = frameW / clamped.scale;
  const rawSh = frameH / clamped.scale;

  // Guard against floating-point overshoot beyond image boundaries
  const sw = Math.min(natW, rawSw);
  const sh = Math.min(natH, rawSh);
  const sx = Math.max(0, Math.min(natW - sw, rawSx));
  const sy = Math.max(0, Math.min(natH - sh, rawSy));

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_EXPORT_WIDTH;
  canvas.height = TARGET_EXPORT_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      ok: false,
      reason: 'error',
      message: '当前浏览器不支持离屏画布导出。',
    };
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  try {
    ctx.drawImage(
      img,
      sx,
      sy,
      sw,
      sh,
      0,
      0,
      TARGET_EXPORT_WIDTH,
      TARGET_EXPORT_HEIGHT,
    );
    if (drawOverlay) {
      drawOverlay(ctx, TARGET_EXPORT_WIDTH, TARGET_EXPORT_HEIGHT);
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    return {
      ok: true,
      dataUrl,
      width: TARGET_EXPORT_WIDTH,
      height: TARGET_EXPORT_HEIGHT,
    };
  } catch (err) {
    const isSecurity =
      err instanceof DOMException &&
      (err.name === 'SecurityError' || err.message.toLowerCase().includes('tainted'));
    if (isSecurity) {
      return {
        ok: false,
        reason: 'cors',
        message: '该在线图源不支持跨域导出，请长按保存或更换图源。',
      };
    }
    return {
      ok: false,
      reason: 'error',
      message: '生成壁纸时发生异常，请稍后重试。',
    };
  }
}
