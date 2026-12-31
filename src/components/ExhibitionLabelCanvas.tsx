import { useEffect, useRef } from 'react';
import type { Artwork } from '../data/artworks';
import { ensureLabelFontsLoaded, renderExhibitionLabel } from '../utils/labelLayout';

interface ExhibitionLabelCanvasProps {
  artwork: Artwork;
  visible: boolean;
  scrimPeakAlpha: number;
}

/**
 * DPR-scaled Canvas overlay rendering the exact same exhibition label layout
 * and scrim as the exported 1179 × 2556 JPEG for guaranteed WYSIWYG parity.
 */
export function ExhibitionLabelCanvas({
  artwork,
  visible,
  scrimPeakAlpha,
}: ExhibitionLabelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const paint = () => {
      if (cancelled || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (width <= 0 || height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const pixelW = Math.round(width * dpr);
      const pixelH = Math.round(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!visible) return;
      renderExhibitionLabel(ctx, artwork, width, height, scrimPeakAlpha);
    };

    // Draw immediately with available fonts, then redraw once exact CJK/italic subsets load
    paint();
    void ensureLabelFontsLoaded(artwork).then(() => {
      paint();
    });

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            paint();
          })
        : null;
    observer?.observe(canvas);

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [artwork, visible, scrimPeakAlpha]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 h-full w-full transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
