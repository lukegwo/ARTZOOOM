import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyRubberBand,
  CanvasMetrics,
  clampTransformState,
  computeCanvasMetrics,
  TransformState,
} from '../utils/canvasMath';

interface Point {
  x: number;
  y: number;
}

interface UseWallpaperCanvasOptions {
  artworkKey: string;
  naturalWidth: number;
  naturalHeight: number;
  onReachMaxScale?: () => void;
  onFirstInteract?: () => void;
}

const DEFAULT_STATE: TransformState = { scale: 1, x: 0, y: 0 };

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function useWallpaperCanvas({
  artworkKey,
  naturalWidth,
  naturalHeight,
  onReachMaxScale,
  onFirstInteract,
}: UseWallpaperCanvasOptions) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number }>({
    width: 390,
    height: 845,
  });

  const metricsRef = useRef<CanvasMetrics>(
    computeCanvasMetrics(390, 845, naturalWidth || 1, naturalHeight || 1),
  );

  // Visually rendered controlled state (may momentarily sit outside bounds during drag/pinch)
  const [transform, setTransform] = useState<TransformState>(DEFAULT_STATE);
  const [isInteracting, setIsInteracting] = useState(false);

  // Raw (un-damped) gesture state & visual ref for zero-stale pointer callbacks
  const rawStateRef = useRef<TransformState>(DEFAULT_STATE);
  const visualStateRef = useRef<TransformState>(DEFAULT_STATE);

  // Active pointers map (coordinates in viewport client space)
  const pointersRef = useRef<Map<number, Point>>(new Map());
  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startPointer: Point;
    startRaw: TransformState;
    startMidpoint: Point;
    startDistance: number;
    startAnchor: Point; // Image-space offset from image center under startMidpoint
  }>({
    mode: 'none',
    startPointer: { x: 0, y: 0 },
    startRaw: DEFAULT_STATE,
    startMidpoint: { x: 0, y: 0 },
    startDistance: 1,
    startAnchor: { x: 0, y: 0 },
  });

  const rafRef = useRef<number | null>(null);
  const wheelTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const downPosRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const maxHintCooldownRef = useRef<number>(0);

  const onReachMaxScaleRef = useRef(onReachMaxScale);
  onReachMaxScaleRef.current = onReachMaxScale;
  const onFirstInteractRef = useRef(onFirstInteract);
  onFirstInteractRef.current = onFirstInteract;
  const firstInteractFiredRef = useRef(false);

  const notifyFirstInteract = useCallback(() => {
    if (firstInteractFiredRef.current) return;
    firstInteractFiredRef.current = true;
    onFirstInteractRef.current?.();
  }, []);

  const triggerMaxHint = useCallback(() => {
    const now = performance.now();
    if (now - maxHintCooldownRef.current < 900) return;
    maxHintCooldownRef.current = now;
    onReachMaxScaleRef.current?.();
  }, []);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const setVisualState = useCallback((next: TransformState) => {
    visualStateRef.current = next;
    setTransform(next);
  }, []);

  const animateTo = useCallback(
    (target: TransformState, duration = 280) => {
      stopAnimation();
      const start = { ...visualStateRef.current };
      const deltaScale = target.scale - start.scale;
      const deltaX = target.x - start.x;
      const deltaY = target.y - start.y;

      if (
        Math.abs(deltaScale) < 0.0001 &&
        Math.abs(deltaX) < 0.25 &&
        Math.abs(deltaY) < 0.25
      ) {
        rawStateRef.current = target;
        setVisualState(target);
        return;
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        rawStateRef.current = target;
        setVisualState(target);
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Smooth museum-grade settling curve (quintic ease-out)
        const ease = 1 - Math.pow(1 - t, 4);
        const current: TransformState = {
          scale: start.scale + deltaScale * ease,
          x: start.x + deltaX * ease,
          y: start.y + deltaY * ease,
        };
        rawStateRef.current = current;
        setVisualState(current);

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          rawStateRef.current = target;
          setVisualState(target);
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [setVisualState, stopAnimation],
  );

  // Measure preview frame continuously via ResizeObserver
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Recompute metrics when frame size or natural image dimensions change
  useEffect(() => {
    const safeNatW = naturalWidth > 0 ? naturalWidth : 1;
    const safeNatH = naturalHeight > 0 ? naturalHeight : 1;
    const nextMetrics = computeCanvasMetrics(
      frameSize.width,
      frameSize.height,
      safeNatW,
      safeNatH,
    );
    const prevMetrics = metricsRef.current;
    metricsRef.current = nextMetrics;

    if (naturalWidth === 0 || naturalHeight === 0) return;

    // Preserve relative zoom level when viewport resizes, clamped strictly
    const ratio = prevMetrics.coverScale > 0 ? nextMetrics.coverScale / prevMetrics.coverScale : 1;
    const current = rawStateRef.current;
    const adapted: TransformState =
      current.scale === DEFAULT_STATE.scale && current.x === 0 && current.y === 0
        ? { scale: nextMetrics.coverScale, x: 0, y: 0 }
        : {
            scale: current.scale * ratio,
            x: current.x * (nextMetrics.frameW / Math.max(prevMetrics.frameW, 1)),
            y: current.y * (nextMetrics.frameH / Math.max(prevMetrics.frameH, 1)),
          };
    const clamped = clampTransformState(adapted, nextMetrics);
    rawStateRef.current = clamped;
    setVisualState(clamped);
  }, [frameSize.width, frameSize.height, naturalWidth, naturalHeight, setVisualState]);

  // Reset transform cleanly whenever artwork changes
  useEffect(() => {
    stopAnimation();
    pointersRef.current.clear();
    gestureRef.current.mode = 'none';
    setIsInteracting(false);
    if (wheelTimerRef.current !== null) {
      window.clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = null;
    }

    if (naturalWidth > 0 && naturalHeight > 0) {
      const m = computeCanvasMetrics(
        frameSize.width,
        frameSize.height,
        naturalWidth,
        naturalHeight,
      );
      metricsRef.current = m;
      const initial: TransformState = { scale: m.coverScale, x: 0, y: 0 };
      rawStateRef.current = initial;
      setVisualState(initial);
    } else {
      rawStateRef.current = DEFAULT_STATE;
      setVisualState(DEFAULT_STATE);
    }
  }, [artworkKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Helper to convert viewport client point into frame-center-relative point
  const toFrameRelative = useCallback((clientPt: Point): Point => {
    const el = frameRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: clientPt.x - (rect.left + rect.width / 2),
      y: clientPt.y - (rect.top + rect.height / 2),
    };
  }, []);

  const beginGestureFromActivePointers = useCallback(() => {
    const pts = Array.from(pointersRef.current.values());
    const currentRaw = { ...rawStateRef.current };

    if (pts.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startPointer: pts[0],
        startRaw: currentRaw,
        startMidpoint: pts[0],
        startDistance: 1,
        startAnchor: { x: 0, y: 0 },
      };
    } else if (pts.length >= 2) {
      const [p1, p2] = pts;
      const mid = midpoint(p1, p2);
      const dist = Math.max(10, distance(p1, p2));
      const relMid = toFrameRelative(mid);
      // Anchor point in image natural pixel coordinates relative to image center
      const anchor: Point = {
        x: (relMid.x - currentRaw.x) / Math.max(currentRaw.scale, 1e-6),
        y: (relMid.y - currentRaw.y) / Math.max(currentRaw.scale, 1e-6),
      };

      gestureRef.current = {
        mode: 'pinch',
        startPointer: mid,
        startRaw: currentRaw,
        startMidpoint: relMid,
        startDistance: dist,
        startAnchor: anchor,
      };
    } else {
      gestureRef.current.mode = 'none';
    }
  }, [toFrameRelative]);

  const springBackIfNeeded = useCallback(() => {
    const m = metricsRef.current;
    const clamped = clampTransformState(rawStateRef.current, m);
    const visual = visualStateRef.current;
    const needsBounce =
      Math.abs(visual.scale - clamped.scale) > 0.0001 ||
      Math.abs(visual.x - clamped.x) > 0.4 ||
      Math.abs(visual.y - clamped.y) > 0.4;
    if (needsBounce) {
      animateTo(clamped, 300);
    } else {
      rawStateRef.current = clamped;
    }
  }, [animateTo]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (naturalWidth === 0 || naturalHeight === 0) return;
      // Only handle primary mouse button or touch/pen
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      stopAnimation();
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }

      // Sync rawState to current visual state so resuming mid-rubber-band feels continuous
      rawStateRef.current = { ...visualStateRef.current };
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      setIsInteracting(true);
      beginGestureFromActivePointers();

      if (pointersRef.current.size === 1) {
        downPosRef.current = { time: performance.now(), x: e.clientX, y: e.clientY };
      } else {
        downPosRef.current = null;
      }
    },
    [beginGestureFromActivePointers, naturalHeight, naturalWidth, stopAnimation],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      notifyFirstInteract();
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const m = metricsRef.current;
      const pts = Array.from(pointersRef.current.values());
      const g = gestureRef.current;

      if (g.mode === 'pan' && pts.length === 1) {
        const dx = pts[0].x - g.startPointer.x;
        const dy = pts[0].y - g.startPointer.y;
        const candidate: TransformState = {
          scale: g.startRaw.scale,
          x: g.startRaw.x + dx,
          y: g.startRaw.y + dy,
        };
        rawStateRef.current = candidate;
        const { visual } = applyRubberBand(candidate, m);
        setVisualState(visual);
      } else if (g.mode === 'pinch' && pts.length >= 2) {
        const [p1, p2] = pts;
        const mid = toFrameRelative(midpoint(p1, p2));
        const dist = Math.max(10, distance(p1, p2));
        const rawScale = g.startRaw.scale * (dist / g.startDistance);

        // Compute candidate raw state keeping anchored natural pixel beneath pinch midpoint
        const candidate: TransformState = {
          scale: rawScale,
          x: mid.x - g.startAnchor.x * rawScale,
          y: mid.y - g.startAnchor.y * rawScale,
        };
        rawStateRef.current = candidate;
        const { visual, hitMaxLimit } = applyRubberBand(candidate, m);
        // Re-anchor smoothly when damped so image doesn't drift wildly when hitting limits
        if (Math.abs(visual.scale - rawScale) > 1e-5) {
          const dampedCandidate: TransformState = {
            scale: visual.scale,
            x: mid.x - g.startAnchor.x * visual.scale,
            y: mid.y - g.startAnchor.y * visual.scale,
          };
          const reband = applyRubberBand(dampedCandidate, m);
          setVisualState({
            scale: visual.scale,
            x: reband.visual.x,
            y: reband.visual.y,
          });
        } else {
          setVisualState(visual);
        }

        if (hitMaxLimit) {
          triggerMaxHint();
        }
      }
    },
    [notifyFirstInteract, setVisualState, toFrameRelative, triggerMaxHint],
  );

  const handlePointerRelease = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.delete(e.pointerId);

      // Subtle double-tap / double-click zoom toggle
      if (pointersRef.current.size === 0 && downPosRef.current && e.type === 'pointerup') {
        const now = performance.now();
        const moved = Math.hypot(
          e.clientX - downPosRef.current.x,
          e.clientY - downPosRef.current.y,
        );
        const dt = now - downPosRef.current.time;
        if (moved < 8 && dt < 280) {
          const prev = lastTapRef.current;
          if (
            prev &&
            now - prev.time < 300 &&
            Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 30
          ) {
            lastTapRef.current = null;
            const m = metricsRef.current;
            const rel = toFrameRelative({ x: e.clientX, y: e.clientY });
            const cur = clampTransformState(rawStateRef.current, m);
            const hasHeadroom = m.maxScale > m.coverScale * 1.015;

            if (!hasHeadroom) {
              notifyFirstInteract();
              triggerMaxHint();
            } else if (cur.scale > m.coverScale * 1.05) {
              notifyFirstInteract();
              animateTo({ scale: m.coverScale, x: 0, y: 0 }, 300);
              setIsInteracting(false);
              gestureRef.current.mode = 'none';
              return;
            } else {
              notifyFirstInteract();
              const targetScale = m.maxScale;
              const anchorX = (rel.x - cur.x) / cur.scale;
              const anchorY = (rel.y - cur.y) / cur.scale;
              const next = clampTransformState(
                {
                  scale: targetScale,
                  x: rel.x - anchorX * targetScale,
                  y: rel.y - anchorY * targetScale,
                },
                m,
              );
              animateTo(next, 320);
              setIsInteracting(false);
              gestureRef.current.mode = 'none';
              return;
            }
          } else {
            lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
          }
        }
      }

      if (pointersRef.current.size > 0) {
        // Transition cleanly from pinch back to single-finger pan
        rawStateRef.current = { ...visualStateRef.current };
        beginGestureFromActivePointers();
      } else {
        setIsInteracting(false);
        gestureRef.current.mode = 'none';
        springBackIfNeeded();
      }
    },
    [
      animateTo,
      beginGestureFromActivePointers,
      notifyFirstInteract,
      springBackIfNeeded,
      toFrameRelative,
      triggerMaxHint,
    ],
  );

  // Desktop mouse wheel / trackpad zoom listener (non-passive to prevent page zoom)
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (naturalWidth === 0 || naturalHeight === 0) return;
      e.preventDefault();
      notifyFirstInteract();
      stopAnimation();

      const m = metricsRef.current;
      const relCursor = toFrameRelative({ x: e.clientX, y: e.clientY });
      const curRaw = rawStateRef.current;

      // Support both trackpad pinch (ctrlKey) and standard mouse wheel scrolling
      const intensity = e.ctrlKey ? 0.009 : 0.0018;
      const zoomFactor = Math.exp(-e.deltaY * intensity);
      const anchorX = (relCursor.x - curRaw.x) / Math.max(curRaw.scale, 1e-6);
      const anchorY = (relCursor.y - curRaw.y) / Math.max(curRaw.scale, 1e-6);

      const nextScale = curRaw.scale * zoomFactor;
      // Gently bound raw wheel overshoot so rapid scrolling bounces back promptly
      const boundedRawScale = Math.max(
        m.coverScale * 0.62,
        Math.min(m.maxScale * 1.18, nextScale),
      );

      const candidate: TransformState = {
        scale: boundedRawScale,
        x: relCursor.x - anchorX * boundedRawScale,
        y: relCursor.y - anchorY * boundedRawScale,
      };
      rawStateRef.current = candidate;
      const { visual, hitMaxLimit } = applyRubberBand(candidate, m);
      const dampedReanchor = applyRubberBand(
        {
          scale: visual.scale,
          x: relCursor.x - anchorX * visual.scale,
          y: relCursor.y - anchorY * visual.scale,
        },
        m,
      );
      setVisualState({
        scale: visual.scale,
        x: dampedReanchor.visual.x,
        y: dampedReanchor.visual.y,
      });

      if (hitMaxLimit && zoomFactor > 1) {
        triggerMaxHint();
      }

      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
      }
      wheelTimerRef.current = window.setTimeout(() => {
        wheelTimerRef.current = null;
        springBackIfNeeded();
      }, 150);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }
    };
  }, [
    naturalHeight,
    naturalWidth,
    notifyFirstInteract,
    setVisualState,
    springBackIfNeeded,
    stopAnimation,
    toFrameRelative,
    triggerMaxHint,
  ]);

  // Atomically sync transform & metrics to a newly promoted artwork's cover state
  const syncTransformImmediate = useCallback(
    (natW: number, natH: number) => {
      stopAnimation();
      pointersRef.current.clear();
      gestureRef.current.mode = 'none';
      setIsInteracting(false);
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }
      const el = frameRef.current;
      const rect = el?.getBoundingClientRect();
      const fw = rect && rect.width > 0 ? rect.width : frameSize.width;
      const fh = rect && rect.height > 0 ? rect.height : frameSize.height;
      const m = computeCanvasMetrics(fw, fh, natW, natH);
      metricsRef.current = m;
      const initial: TransformState = { scale: m.coverScale, x: 0, y: 0 };
      rawStateRef.current = initial;
      setVisualState(initial);
    },
    [frameSize.height, frameSize.width, setVisualState, stopAnimation],
  );

  // Guaranteed clamped state for WYSIWYG export even if called mid-bounce
  const getCommittedExportState = useCallback(() => {
    const m = metricsRef.current;
    return {
      metrics: m,
      state: clampTransformState(rawStateRef.current, m),
    };
  }, []);

  const hasZoomHeadroom =
    naturalWidth > 0 &&
    naturalHeight > 0 &&
    metricsRef.current.maxScale > metricsRef.current.coverScale * 1.015;

  const isAtCover =
    naturalWidth > 0 &&
    Math.abs(transform.scale - metricsRef.current.coverScale) < 0.002;

  return {
    frameRef,
    transform,
    isInteracting,
    metrics: metricsRef.current,
    hasZoomHeadroom,
    isAtCover,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: handlePointerRelease,
      onPointerCancel: handlePointerRelease,
    },
    getCommittedExportState,
    syncTransformImmediate,
  };
}
