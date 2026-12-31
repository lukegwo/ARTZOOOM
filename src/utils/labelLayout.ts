import type { Artwork } from '../data/artworks';
import { clampTransformState, type CanvasMetrics, type TransformState } from './canvasMath';

export const LABEL_FONT_ZH = '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
export const LABEL_FONT_ORIG = '"Cormorant Garamond", Georgia, serif';
export const LABEL_COLOR = '#F2EBDD';
export const DEFAULT_SCRIM_PEAK_ALPHA = 0.45;

export interface ExhibitionLabelFields {
  titleZh?: string;
  titleOrig?: string;
  artist?: string;
  year?: string;
  museum?: string;
}

interface CanvasTextBlock {
  kind: 'text';
  font: string;
  fontSize: number;
  letterSpacingPx: number;
  lineHeight: number;
  opacity: number;
  lines: string[];
  yTop: number;
  height: number;
}

interface CanvasRuleBlock {
  kind: 'rule';
  width: number;
  thickness: number;
  opacity: number;
  yTop: number;
  height: number;
}

export type LabelBlock = CanvasTextBlock | CanvasRuleBlock;

export interface LabelLayoutResult {
  blocks: LabelBlock[];
  totalHeight: number;
  topY: number;
  bottomY: number;
  centerY: number;
}

const fontLoadCache = new Map<string, Promise<void>>();

/**
 * Ensures Noto Serif SC (including exact CJK unicode-range subsets for the
 * given artwork) and Cormorant Garamond italic are loaded before painting the
 * exhibition label onto a Canvas context.
 * Resolves safely even on offline/timeout environments so exports never hang.
 */
export function ensureLabelFontsLoaded(
  artwork?: ExhibitionLabelFields,
  timeoutMs = 2800,
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts?.load) {
    return Promise.resolve();
  }

  const zhSample = artwork
    ? [artwork.titleZh, artwork.artist, artwork.year, artwork.museum, '·', '…']
        .filter(Boolean)
        .join('')
    : '星月夜梵高·1889…';
  const origSample = artwork?.titleOrig?.trim() || 'AaBbCc';
  const cacheKey = `${zhSample}||${origSample}`;

  const existing = fontLoadCache.get(cacheKey);
  if (existing) return existing;

  const loads = Promise.all([
    document.fonts.load('400 40px "Noto Serif SC"', zhSample),
    document.fonts.load('500 48px "Noto Serif SC"', zhSample),
    document.fonts.load('italic 400 40px "Cormorant Garamond"', origSample),
    document.fonts.load('italic 500 48px "Cormorant Garamond"', origSample),
  ]).then(
    () => undefined,
    () => undefined,
  );

  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, timeoutMs);
  });

  const promise = Promise.race([loads, timeout]).then(() => undefined);
  fontLoadCache.set(cacheKey, promise);
  return promise;
}

/**
 * Reset native ctx.letterSpacing if the browser supports it so manual
 * per-glyph tracking never gets double-applied on Chromium/Firefox.
 */
function resetNativeLetterSpacing(ctx: CanvasRenderingContext2D): void {
  const anyCtx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in anyCtx) {
    try {
      anyCtx.letterSpacing = '0px';
    } catch {
      // Ignore read-only implementations
    }
  }
}

/**
 * Measure exact rendered width of a string with cross-browser letter spacing.
 */
export function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacingPx: number,
): number {
  if (!text) return 0;
  resetNativeLetterSpacing(ctx);
  if (letterSpacingPx === 0) {
    return ctx.measureText(text).width;
  }
  const chars = Array.from(text);
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) {
      total += letterSpacingPx;
    }
  }
  return total;
}

/**
 * Draw centered text with cross-browser letter spacing (compatible with
 * Safari/iOS WebKit where ctx.letterSpacing may be ignored or unsupported).
 */
export function drawTrackedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  middleY: number,
  letterSpacingPx: number,
): void {
  if (!text) return;
  resetNativeLetterSpacing(ctx);
  ctx.textBaseline = 'middle';

  if (letterSpacingPx === 0) {
    ctx.textAlign = 'center';
    ctx.fillText(text, centerX, middleY);
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * letterSpacingPx;

  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, middleY);
    cursorX += widths[i] + letterSpacingPx;
  }
}

function isCJKChar(ch: string): boolean {
  return /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\u3000-\u303F\uFF00-\uFFEF]/.test(ch);
}

/**
 * Wrap text into at most `maxLines` lines fitting `maxWidth`.
 * Supports both CJK character breaking and Latin word breaking, appending `…`
 * when content exceeds `maxLines`.
 */
export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  letterSpacingPx: number,
  maxLines = 2,
): string[] {
  const text = rawText.trim().replace(/\s+/g, ' ');
  if (!text) return [];
  if (measureTrackedWidth(ctx, text, letterSpacingPx) <= maxWidth) {
    return [text];
  }

  const chars = Array.from(text);
  const hasSpaces = text.includes(' ');
  const tokens: string[] = [];

  if (!hasSpaces) {
    // Pure CJK or spaceless title: break by character
    for (const ch of chars) tokens.push(ch);
  } else {
    // Mixed/Latin: preserve word boundaries while allowing CJK chars to break individually
    let buffer = '';
    for (const ch of chars) {
      if (isCJKChar(ch)) {
        if (buffer) {
          tokens.push(buffer);
          buffer = '';
        }
        tokens.push(ch);
      } else if (ch === ' ') {
        if (buffer) {
          tokens.push(buffer);
          buffer = '';
        }
        tokens.push(' ');
      } else {
        buffer += ch;
      }
    }
    if (buffer) tokens.push(buffer);
  }

  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (current === '' && token === ' ') continue;

    const candidate = current + token;
    if (measureTrackedWidth(ctx, candidate, letterSpacingPx) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current === '') {
      // Single long word exceeds line width: break by character
      let sub = '';
      for (const ch of Array.from(token)) {
        if (measureTrackedWidth(ctx, sub + ch, letterSpacingPx) <= maxWidth || sub === '') {
          sub += ch;
        } else {
          lines.push(sub.trimEnd());
          if (lines.length === maxLines) {
            truncated = true;
            current = '';
            break;
          }
          sub = ch;
        }
      }
      if (truncated) break;
      current = sub;
    } else {
      lines.push(current.trimEnd());
      if (lines.length === maxLines) {
        truncated = true;
        current = '';
        break;
      }
      current = token === ' ' ? '' : token;
    }
  }

  if (current.trim() && lines.length < maxLines) {
    lines.push(current.trimEnd());
  }

  if (truncated && lines.length > 0) {
    const ellipsis = '…';
    let last = lines[lines.length - 1].replace(/[\s,.;:、，。；：·—–-]+$/, '');
    while (
      last.length > 0 &&
      measureTrackedWidth(ctx, last + ellipsis, letterSpacingPx) > maxWidth
    ) {
      last = Array.from(last).slice(0, -1).join('');
    }
    lines[lines.length - 1] = last.trimEnd() + ellipsis;
  }

  return lines.slice(0, maxLines);
}

/**
 * Shared layout engine used identically by BOTH live preview Canvas and
 * offscreen 1179 × 2556 export Canvas so typography, wrapping, spacing, and
 * vertical positioning remain 100% WYSIWYG.
 */
export function computeLabelLayout(
  ctx: CanvasRenderingContext2D,
  artwork: ExhibitionLabelFields,
  canvasW: number,
  canvasH: number,
): LabelLayoutResult {
  const maxTextWidth = canvasW * 0.82;
  const rawBlocks: Array<{ block: LabelBlock; gapAfter: number }> = [];

  const titleZh = artwork.titleZh?.trim() ?? '';
  const titleOrig = artwork.titleOrig?.trim() ?? '';
  const artist = artwork.artist?.trim() ?? '';
  const year = artwork.year?.trim() ?? '';
  const museum = artwork.museum?.trim() ?? '';

  const artistYear =
    artist && year ? `${artist} · ${year}` : artist || year;

  // 1. 中文画名: 思源宋体, 4.6% width, 0.2em tracking, max 2 lines
  if (titleZh) {
    const fontSize = canvasW * 0.046;
    const letterSpacingPx = fontSize * 0.2;
    const lineHeight = fontSize * 1.38;
    const font = `500 ${fontSize}px ${LABEL_FONT_ZH}`;
    ctx.font = font;
    const lines = wrapTextLines(ctx, titleZh, maxTextWidth, letterSpacingPx, 2);
    if (lines.length > 0) {
      rawBlocks.push({
        block: {
          kind: 'text',
          font,
          fontSize,
          letterSpacingPx,
          lineHeight,
          opacity: 1,
          lines,
          yTop: 0,
          height: lines.length * lineHeight,
        },
        gapAfter: titleOrig ? canvasW * 0.014 : canvasW * 0.024,
      });
    }
  }

  // 2. 原文画名: Cormorant Garamond italic, 3.6% width, max 2 lines
  if (titleOrig) {
    const fontSize = canvasW * 0.036;
    const letterSpacingPx = 0;
    const lineHeight = fontSize * 1.24;
    const font = `italic 400 ${fontSize}px ${LABEL_FONT_ORIG}`;
    ctx.font = font;
    const lines = wrapTextLines(ctx, titleOrig, maxTextWidth, letterSpacingPx, 2);
    if (lines.length > 0) {
      rawBlocks.push({
        block: {
          kind: 'text',
          font,
          fontSize,
          letterSpacingPx,
          lineHeight,
          opacity: 0.9,
          lines,
          yTop: 0,
          height: lines.length * lineHeight,
        },
        gapAfter: canvasW * 0.026,
      });
    }
  }

  // 3. 短横线: 8% width, thin hairline, 50% opacity (only when content exists on both sides)
  const hasAbove = rawBlocks.length > 0;
  const hasBelow = Boolean(artistYear || museum);
  if (hasAbove && hasBelow) {
    const thickness = Math.max(1, canvasW * 0.0014);
    rawBlocks.push({
      block: {
        kind: 'rule',
        width: canvasW * 0.08,
        thickness,
        opacity: 0.5,
        yTop: 0,
        height: thickness,
      },
      gapAfter: canvasW * 0.025,
    });
  }

  // 4. 作者 · 年代: 思源宋体, 2.8% width, 0.08em tracking
  if (artistYear) {
    const fontSize = canvasW * 0.028;
    const letterSpacingPx = fontSize * 0.08;
    const lineHeight = fontSize * 1.38;
    const font = `400 ${fontSize}px ${LABEL_FONT_ZH}`;
    ctx.font = font;
    const lines = wrapTextLines(ctx, artistYear, maxTextWidth, letterSpacingPx, 1);
    if (lines.length > 0) {
      rawBlocks.push({
        block: {
          kind: 'text',
          font,
          fontSize,
          letterSpacingPx,
          lineHeight,
          opacity: 0.94,
          lines,
          yTop: 0,
          height: lines.length * lineHeight,
        },
        gapAfter: museum ? canvasW * 0.011 : 0,
      });
    }
  }

  // 5. 收藏机构: 2.4% width, 70% opacity
  if (museum) {
    const fontSize = canvasW * 0.024;
    const letterSpacingPx = fontSize * 0.06;
    const lineHeight = fontSize * 1.38;
    const font = `400 ${fontSize}px ${LABEL_FONT_ZH}`;
    ctx.font = font;
    const lines = wrapTextLines(ctx, museum, maxTextWidth, letterSpacingPx, 1);
    if (lines.length > 0) {
      rawBlocks.push({
        block: {
          kind: 'text',
          font,
          fontSize,
          letterSpacingPx,
          lineHeight,
          opacity: 0.7,
          lines,
          yTop: 0,
          height: lines.length * lineHeight,
        },
        gapAfter: 0,
      });
    }
  }

  if (rawBlocks.length === 0) {
    return {
      blocks: [],
      totalHeight: 0,
      topY: canvasH * 0.8,
      bottomY: canvasH * 0.8,
      centerY: canvasH * 0.8,
    };
  }

  // Strip trailing gap from last visible block
  rawBlocks[rawBlocks.length - 1].gapAfter = 0;

  let totalHeight = 0;
  for (const item of rawBlocks) {
    totalHeight += item.block.height + item.gapAfter;
  }

  // Overall center sits near 80% height; bottom edge never goes below 86% height
  const desiredTopY = canvasH * 0.8 - totalHeight / 2;
  const maxTopY = canvasH * 0.86 - totalHeight;
  const topY = Math.min(desiredTopY, maxTopY);

  let cursorY = topY;
  const blocks: LabelBlock[] = rawBlocks.map((item) => {
    const placed: LabelBlock = { ...item.block, yTop: cursorY };
    cursorY += item.block.height + item.gapAfter;
    return placed;
  });

  return {
    blocks,
    totalHeight,
    topY,
    bottomY: topY + totalHeight,
    centerY: topY + totalHeight / 2,
  };
}

/**
 * Samples the actual perceived brightness (0..1) of the bottom text region
 * inside the current cropped frame and returns a tuned peak black scrim alpha
 * centered around 0.45. Safely falls back to 0.45 on CORS/tainted canvas errors.
 */
export function measureScrimAlpha(
  img: HTMLImageElement,
  metrics: CanvasMetrics,
  state: TransformState,
): number {
  if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
    return DEFAULT_SCRIM_PEAK_ALPHA;
  }

  try {
    const clamped = clampTransformState(state, metrics);
    const { frameW, frameH, natW, natH } = metrics;

    const imgCenterX = frameW / 2 + clamped.x;
    const imgCenterY = frameH / 2 + clamped.y;

    const rawSx = (0 - imgCenterX) / clamped.scale + natW / 2;
    const rawSy = (0 - imgCenterY) / clamped.scale + natH / 2;
    const rawSw = frameW / clamped.scale;
    const rawSh = frameH / clamped.scale;

    const sw = Math.min(natW, rawSw);
    const sh = Math.min(natH, rawSh);
    const sx = Math.max(0, Math.min(natW - sw, rawSx));
    const sy = Math.max(0, Math.min(natH - sh, rawSy));

    // Sample the vertical band behind the exhibition label (64%..92% of cropped height)
    const bandSy = sy + sh * 0.64;
    const bandSh = Math.max(1, sh * 0.28);

    const sampleW = 32;
    const sampleH = 16;
    const probe = document.createElement('canvas');
    probe.width = sampleW;
    probe.height = sampleH;
    const pCtx = probe.getContext('2d', { willReadFrequently: true });
    if (!pCtx) return DEFAULT_SCRIM_PEAK_ALPHA;

    pCtx.drawImage(img, sx, bandSy, sw, bandSh, 0, 0, sampleW, sampleH);
    const { data } = pCtx.getImageData(0, 0, sampleW, sampleH);

    let lumSum = 0;
    const pixelCount = sampleW * sampleH;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      lumSum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    const avgLum = lumSum / pixelCount;
    // Map luminance smoothly around 0.45:
    // dark painting (0.08) -> ~0.30, mid (0.40) -> ~0.45, bright (0.85) -> ~0.58
    const tuned = 0.28 + avgLum * 0.36;
    return Math.max(0.28, Math.min(0.6, tuned));
  } catch {
    return DEFAULT_SCRIM_PEAK_ALPHA;
  }
}

/**
 * Renders the soft bottom gradient scrim and the museum exhibition label onto
 * any 2D Canvas context (live preview or full-resolution export).
 */
export function renderExhibitionLabel(
  ctx: CanvasRenderingContext2D,
  artwork: Artwork,
  canvasW: number,
  canvasH: number,
  scrimPeakAlpha = DEFAULT_SCRIM_PEAK_ALPHA,
): LabelLayoutResult {
  const layout = computeLabelLayout(ctx, artwork, canvasW, canvasH);
  if (layout.blocks.length === 0) return layout;

  const alpha = Math.max(0.26, Math.min(0.62, scrimPeakAlpha));

  ctx.save();

  // Soft vertical gradient scrim from transparent to black behind the text area
  // No hard edges: starts generously above topY and eases softly down to bottom
  const gradStartY = Math.max(canvasH * 0.46, layout.topY - canvasH * 0.16);
  const grad = ctx.createLinearGradient(0, gradStartY, 0, canvasH);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.28, `rgba(0, 0, 0, ${(alpha * 0.24).toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(0, 0, 0, ${(alpha * 0.68).toFixed(3)})`);
  grad.addColorStop(0.76, `rgba(0, 0, 0, ${alpha.toFixed(3)})`);
  grad.addColorStop(1, `rgba(0, 0, 0, ${(alpha * 0.92).toFixed(3)})`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, gradStartY, canvasW, canvasH - gradStartY);

  // Subtle ambient shadow behind light cream serif text for delicate micro-contrast
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = Math.max(2, canvasW * 0.012);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(0.5, canvasW * 0.0015);

  const centerX = canvasW / 2;

  for (const block of layout.blocks) {
    ctx.fillStyle = LABEL_COLOR;
    ctx.globalAlpha = block.opacity;

    if (block.kind === 'rule') {
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillRect(centerX - block.width / 2, block.yTop, block.width, block.thickness);
      ctx.restore();
      continue;
    }

    ctx.font = block.font;
    for (let i = 0; i < block.lines.length; i++) {
      const lineMiddleY = block.yTop + (i + 0.5) * block.lineHeight;
      drawTrackedCenteredText(
        ctx,
        block.lines[i],
        centerX,
        lineMiddleY,
        block.letterSpacingPx,
      );
    }
  }

  ctx.restore();
  return layout;
}
