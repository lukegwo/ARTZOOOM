import { Download, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Artwork } from '../data/artworks';
import type { TransformState } from '../utils/canvasMath';
import { ArtzooomLoader } from './ArtzooomLoader';
import { ExhibitionLabelCanvas } from './ExhibitionLabelCanvas';

export type ExportStage = 'entering' | 'open' | 'exiting';

export interface ExportCropSnapshot {
  fromRect: DOMRect;
  naturalWidth: number;
  naturalHeight: number;
  transform: TransformState;
  showLabel: boolean;
  scrimPeakAlpha: number;
}

interface ExportModalProps {
  artwork: Artwork;
  stage: ExportStage;
  crop: ExportCropSnapshot;
  dataUrl: string | null;
  reducedMotion: boolean;
  showSlowLoader: boolean;
  getHomeFrameRect: () => DOMRect | null;
  onDecodedReady: () => void;
  onDecodeError: () => void;
  onEnterComplete: () => void;
  onRequestClose: () => void;
  onExitComplete: () => void;
}

const MOBILE_BREAKPOINT_QUERY = '(max-width: 767px)';
const ENTER_FLIP_DURATION_MS = 450;
const EXIT_FLIP_DURATION_MS = 320;
const PRESS_CUE_DELAY_MS = 650;
const FLIP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const REDUCED_FADE_MS = 200;

function detectMobileUA(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const maxTouch = navigator.maxTouchPoints || 0;

  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobileUA = /Mobile|Tablet|Silk|Kindle|Opera Mini|IEMobile/i.test(ua);

  return isIOS || isAndroid || isMobileUA;
}

function getIsMobileLayout(): boolean {
  if (detectMobileUA()) return true;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia(MOBILE_BREAKPOINT_QUERY).matches;
  }
  return false;
}

function computeFlipTransform(fromRect: DOMRect, toRect: DOMRect): string {
  const fromCx = fromRect.left + fromRect.width / 2;
  const fromCy = fromRect.top + fromRect.height / 2;
  const toCx = toRect.left + toRect.width / 2;
  const toCy = toRect.top + toRect.height / 2;

  const dx = fromCx - toCx;
  const dy = fromCy - toCy;
  const sx = fromRect.width / Math.max(1, toRect.width);
  const sy = fromRect.height / Math.max(1, toRect.height);
  // Uniform scale preserves exact 9:19.5 aspect ratio with zero stretching
  const scale = Math.min(sx, sy);

  return `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;
}

export function ExportModal({
  artwork,
  stage,
  crop,
  dataUrl,
  reducedMotion,
  showSlowLoader,
  getHomeFrameRect,
  onDecodedReady,
  onDecodeError,
  onEnterComplete,
  onRequestClose,
  onExitComplete,
}: ExportModalProps) {
  const [isMobile, setIsMobile] = useState<boolean>(getIsMobileLayout);
  const [decodedReady, setDecodedReady] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(false);
  const [pressCueVisible, setPressCueVisible] = useState(false);
  const [saveNotice, setSaveNotice] = useState<'none' | 'longpress' | 'download'>('none');
  const [slotBaseWidth, setSlotBaseWidth] = useState<number>(0);

  const slotRef = useRef<HTMLDivElement | null>(null);
  const restingRectRef = useRef<DOMRect | null>(null);
  const finishedImgRef = useRef<HTMLImageElement | null>(null);
  const overlayOpacityRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const hasPlayedEnterRef = useRef(false);
  const hasPlayedExitRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const saveNoticeDelayRef = useRef<number | null>(null);
  const saveNoticeClearRef = useRef<number | null>(null);

  // Track responsive mobile/desktop layout live
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(MOBILE_BREAKPOINT_QUERY);
    const update = () => {
      setIsMobile(detectMobileUA() || mq.matches);
    };
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  // Measure natural resting target frame width cleanly (kept in sync on resize)
  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    const measure = () => {
      setSlotBaseWidth(slot.offsetWidth);
      if (stage === 'open') {
        restingRectRef.current = slot.getBoundingClientRect();
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [stage]);

  // Enter transition: FLIP transform-only flight (450ms) OR 200ms opacity fade when reduced-motion
  useLayoutEffect(() => {
    if (stage !== 'entering' || hasPlayedEnterRef.current) return;
    hasPlayedEnterRef.current = true;

    const slot = slotRef.current;
    const overlay = overlayOpacityRef.current;
    if (!slot || !overlay) {
      onEnterComplete();
      return;
    }

    if (reducedMotion) {
      overlay.style.transition = 'none';
      overlay.style.opacity = '0';
      slot.style.transition = 'none';
      slot.style.transform = 'translate3d(0px, 0px, 0) scale(1)';

      const raf = window.requestAnimationFrame(() => {
        overlay.style.transition = `opacity ${REDUCED_FADE_MS}ms ease-out`;
        overlay.style.opacity = '1';
        setChromeVisible(true);
      });

      const timer = window.setTimeout(() => {
        onEnterComplete();
      }, REDUCED_FADE_MS);

      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }

    // Measure un-transformed target resting rect before first painted frame
    slot.style.transition = 'none';
    slot.style.transform = 'none';
    const toRect = slot.getBoundingClientRect();
    restingRectRef.current = toRect;
    setSlotBaseWidth(toRect.width);

    const initialTransform = computeFlipTransform(crop.fromRect, toRect);
    slot.style.transform = initialTransform;
    void slot.getBoundingClientRect();

    let chromeTimer: number | null = null;
    const raf = window.requestAnimationFrame(() => {
      slot.style.transition = `transform ${ENTER_FLIP_DURATION_MS}ms ${FLIP_EASING}`;
      slot.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      chromeTimer = window.setTimeout(() => {
        setChromeVisible(true);
      }, 160);
    });

    const timer = window.setTimeout(() => {
      slot.style.transition = '';
      slot.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      setChromeVisible(true);
      onEnterComplete();
    }, ENTER_FLIP_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(raf);
      if (chromeTimer !== null) window.clearTimeout(chromeTimer);
      window.clearTimeout(timer);
    };
  }, [crop.fromRect, onEnterComplete, reducedMotion, stage]);

  // Exit transition: snappier 320ms reverse FLIP while backdrop fades immediately so home controls reappear together
  useLayoutEffect(() => {
    if (stage !== 'exiting' || hasPlayedExitRef.current) return;
    hasPlayedExitRef.current = true;
    setChromeVisible(false);
    setPressCueVisible(false);
    setSaveNotice('none');
    if (saveNoticeDelayRef.current !== null) {
      window.clearTimeout(saveNoticeDelayRef.current);
      saveNoticeDelayRef.current = null;
    }
    if (saveNoticeClearRef.current !== null) {
      window.clearTimeout(saveNoticeClearRef.current);
      saveNoticeClearRef.current = null;
    }

    const slot = slotRef.current;
    const overlay = overlayOpacityRef.current;
    const backdrop = backdropRef.current;
    if (!slot || !overlay) {
      onExitComplete();
      return;
    }

    if (reducedMotion) {
      overlay.style.transition = `opacity ${REDUCED_FADE_MS}ms ease-in`;
      overlay.style.opacity = '0';
      const timer = window.setTimeout(() => {
        onExitComplete();
      }, REDUCED_FADE_MS);
      return () => window.clearTimeout(timer);
    }

    const homeRect = getHomeFrameRect() ?? crop.fromRect;
    const currentRestRect =
      restingRectRef.current &&
      slot.style.transform === 'translate3d(0px, 0px, 0) scale(1)'
        ? slot.getBoundingClientRect()
        : (() => {
            slot.style.transition = 'none';
            slot.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
            const r = slot.getBoundingClientRect();
            void slot.getBoundingClientRect();
            return r;
          })();

    const reverseTransform = computeFlipTransform(homeRect, currentRestRect);

    // Fade modal background veil out immediately so returning home controls show through during flight
    if (backdrop) {
      backdrop.style.transition = `opacity 200ms ease-out`;
      backdrop.style.opacity = '0';
    }

    slot.style.transition = `transform ${EXIT_FLIP_DURATION_MS}ms ${FLIP_EASING}`;
    slot.style.transform = reverseTransform;

    const timer = window.setTimeout(() => {
      onExitComplete();
    }, EXIT_FLIP_DURATION_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [crop.fromRect, getHomeFrameRect, onExitComplete, reducedMotion, stage]);

  // Decode finished JPEG off-thread before cross-fading it in (200ms) over transition base layer
  useEffect(() => {
    if (!dataUrl) {
      setDecodedReady(false);
      return;
    }
    let cancelled = false;
    const img = finishedImgRef.current;

    const markReady = () => {
      if (cancelled) return;
      setDecodedReady(true);
      onDecodedReady();
    };

    const markError = () => {
      if (cancelled) return;
      onDecodeError();
    };

    if (img) {
      const decodeNow = () => {
        if (typeof img.decode === 'function') {
          img
            .decode()
            .then(markReady)
            .catch(() => {
              if (img.complete && img.naturalWidth > 0) {
                markReady();
              } else {
                markError();
              }
            });
        } else {
          markReady();
        }
      };

      if (img.complete && img.naturalWidth > 0) {
        decodeNow();
      } else {
        img.onload = decodeNow;
        img.onerror = markError;
      }
    }

    return () => {
      cancelled = true;
      if (img) {
        img.onload = null;
        img.onerror = null;
      }
    };
  }, [dataUrl, onDecodeError, onDecodedReady]);

  const clearSaveNoticeTimers = useCallback(() => {
    if (saveNoticeDelayRef.current !== null) {
      window.clearTimeout(saveNoticeDelayRef.current);
      saveNoticeDelayRef.current = null;
    }
    if (saveNoticeClearRef.current !== null) {
      window.clearTimeout(saveNoticeClearRef.current);
      saveNoticeClearRef.current = null;
    }
  }, []);

  useEffect(() => clearSaveNoticeTimers, [clearSaveNoticeTimers]);

  const triggerSaveNotice = useCallback(
    (kind: 'longpress' | 'download') => {
      if (!isMobile || stage !== 'open') return;
      clearSaveNoticeTimers();
      try {
        navigator.vibrate?.(12);
      } catch {
        // Silently ignore unsupported vibration API
      }
      setSaveNotice(kind);
      saveNoticeClearRef.current = window.setTimeout(() => {
        saveNoticeClearRef.current = null;
        setSaveNotice('none');
      }, 4200);
    },
    [clearSaveNoticeTimers, isMobile, stage],
  );

  // Passive long-press listeners on the finished JPEG (never call preventDefault so native Save menu works)
  const handleImgTouchStart = useCallback(
    (e: React.TouchEvent<HTMLImageElement>) => {
      if (!isMobile || stage !== 'open' || e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartRef.current = { x: t.clientX, y: t.clientY, time: performance.now() };
    },
    [isMobile, stage],
  );

  const handleImgTouchMove = useCallback((e: React.TouchEvent<HTMLImageElement>) => {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    if (Math.hypot(t.clientX - start.x, t.clientY - start.y) > 14) {
      touchStartRef.current = null;
    }
  }, []);

  const handleImgTouchEnd = useCallback(() => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !isMobile || stage !== 'open') return;
    if (performance.now() - start.time >= 480) {
      if (saveNoticeDelayRef.current !== null) {
        window.clearTimeout(saveNoticeDelayRef.current);
      }
      saveNoticeDelayRef.current = window.setTimeout(() => {
        saveNoticeDelayRef.current = null;
        triggerSaveNotice('longpress');
      }, 280);
    }
  }, [isMobile, stage, triggerSaveNotice]);

  const handleImgContextMenu = useCallback(() => {
    if (!isMobile || stage !== 'open') return;
    touchStartRef.current = null;
    if (saveNoticeDelayRef.current !== null) {
      window.clearTimeout(saveNoticeDelayRef.current);
    }
    saveNoticeDelayRef.current = window.setTimeout(() => {
      saveNoticeDelayRef.current = null;
      triggerSaveNotice('longpress');
    }, 360);
  }, [isMobile, stage, triggerSaveNotice]);

  const canShowPressCue = isMobile && stage === 'open' && decodedReady;
  useEffect(() => {
    if (!canShowPressCue) {
      setPressCueVisible(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPressCueVisible(true);
    }, PRESS_CUE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [canShowPressCue]);

  // Keyboard Escape only closes when fully open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'open') {
        onRequestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onRequestClose, stage]);

  const handleDownload = useCallback(() => {
    if (!dataUrl || stage !== 'open') return;
    const cleanTitle = artwork.titleZh.replace(/[《》]/g, '').trim() || 'artzooom';
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `ARTZOOOM-${cleanTitle}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (isMobile) {
      triggerSaveNotice('download');
    }
  }, [artwork.titleZh, dataUrl, isMobile, stage, triggerSaveNotice]);

  const handleBackdropClick = useCallback(() => {
    if (stage === 'open') onRequestClose();
  }, [onRequestClose, stage]);

  // Exact proportional crop scale mapping main frame pixels into save-page slot pixels
  const cropRatio =
    slotBaseWidth > 0 && crop.fromRect.width > 0
      ? slotBaseWidth / crop.fromRect.width
      : 1;

  const isInteractiveChrome = stage === 'open' && chromeVisible;

  return (
    <div
      ref={overlayOpacityRef}
      role="dialog"
      aria-modal="true"
      aria-label="壁纸预览与保存"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between px-4 pb-6 text-[#F5F2EC] sm:px-7"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'max(26px, env(safe-area-inset-bottom))',
      }}
      onClick={handleBackdropClick}
    >
      {/* Matching themeColor + vignette backdrop layer (fades out immediately on exit) */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundColor: artwork.themeColor,
          backgroundImage:
            'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.0) 42%, rgba(0,0,0,0.34) 100%)',
        }}
      />

      {/* Top bar aligned identically to home header; BrandLogo stays visible on the left */}
      <div
        className={`relative flex h-13 w-full shrink-0 items-center justify-end transition-opacity duration-200 ease-out sm:h-14 ${
          chromeVisible ? 'opacity-100' : 'opacity-0'
        } ${isInteractiveChrome ? '' : 'pointer-events-none'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <p
          className={`no-touch-callout max-w-[58%] truncate text-[11px] tracking-[0.08em] text-[#F2EBDD]/62 sm:pointer-events-none sm:absolute sm:left-1/2 sm:max-w-[46%] sm:-translate-x-1/2 sm:text-[12px]`}
        >
          {artwork.titleZh} · {artwork.artist}
        </p>
        {!isMobile && (
          <button
            type="button"
            onClick={onRequestClose}
            aria-label="关闭预览"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[#F2EBDD]/62 transition-all hover:text-[#F2EBDD] active:scale-95 focus-visible:outline-2 focus-visible:outline-white/70"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.25} />
          </button>
        )}
      </div>

      {/* Shared-element target frame slot (strictly 9:19.5 so uniform FLIP never stretches) */}
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          ref={slotRef}
          className="relative aspect-[9/19.5] w-[min(calc(100vw-72px),calc(min(60dvh,560px)*9/19.5))] overflow-hidden rounded-[22px] shadow-[0_28px_80px_-20px_rgba(0,0,0,0.68)] ring-1 ring-[#F2EBDD]/14 will-change-transform sm:w-[min(calc(100vw-96px),calc(min(64dvh,620px)*9/19.5))] sm:rounded-[26px]"
          style={{
            backgroundColor: artwork.themeColor,
            transformOrigin: 'center center',
          }}
        >
          {/* Base live transition layer: keeps exact crop + label visible with zero white flash */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          >
            <img
              src={artwork.imageUrl}
              alt=""
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute top-1/2 left-1/2 max-w-none max-h-none select-none"
              style={{
                width: `${crop.naturalWidth}px`,
                height: `${crop.naturalHeight}px`,
                transform: `translate3d(calc(-50% + ${crop.transform.x * cropRatio}px), calc(-50% + ${crop.transform.y * cropRatio}px), 0) scale(${crop.transform.scale * cropRatio})`,
                transformOrigin: 'center center',
              }}
            />
            <ExhibitionLabelCanvas
              artwork={artwork}
              visible={crop.showLabel}
              scrimPeakAlpha={crop.scrimPeakAlpha}
            />
          </div>

          {/* Finished exported JPEG sits directly on top (z-10) so long-press targets this exact image */}
          {dataUrl && (
            <img
              ref={finishedImgRef}
              src={dataUrl}
              alt={`${artwork.titleZh} 裁切壁纸预览`}
              onTouchStart={handleImgTouchStart}
              onTouchMove={handleImgTouchMove}
              onTouchEnd={handleImgTouchEnd}
              onTouchCancel={handleImgTouchEnd}
              onContextMenu={handleImgContextMenu}
              className={`wallpaper-preview-img absolute inset-0 z-10 h-full w-full object-cover transition-opacity duration-200 ease-out ${
                decodedReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* 3-ring breathing loader shown ONLY if generation + decode exceeds 300ms */}
          {showSlowLoader && !decodedReady && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/24">
              <ArtzooomLoader visible />
            </div>
          )}

          {/* Persistent subtle breathing press-ring cue, softened while save acknowledgement shows */}
          {canShowPressCue && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-650 ease-out ${
                pressCueVisible && saveNotice === 'none' ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <span className="press-hint-ring absolute top-1/2 left-1/2 h-14 w-14 rounded-full border border-[#F2EBDD]/55" />
              <span className="press-hint-dot absolute top-1/2 left-1/2 h-7 w-7 rounded-full bg-[#F2EBDD]/16" />
            </div>
          )}
        </div>

        {/* Mobile-only quiet anchored instruction / gentle save acknowledgement */}
        {isMobile && (
          <p
            role="status"
            aria-live="polite"
            className={`no-touch-callout pointer-events-none mt-3.5 text-center text-[11px] font-normal tracking-[0.1em] transition-all duration-300 ease-out ${
              chromeVisible ? 'opacity-100' : 'opacity-0'
            } ${saveNotice !== 'none' ? 'text-[#F2EBDD]/84' : 'text-[#F2EBDD]/60'}`}
          >
            {saveNotice === 'longpress'
              ? '✓ 如已保存，可前往相册设为壁纸'
              : saveNotice === 'download'
                ? '✓ 已发起下载，请查看相册或下载项'
                : '↑ 长按上方图片保存至相册'}
          </p>
        )}
      </div>

      {/* Bottom controls: cleanly separated, fade in/out over 200ms */}
      <div
        className={`flex w-full max-w-[360px] flex-col items-center gap-2.5 pt-2 transition-opacity duration-200 ease-out ${
          chromeVisible ? 'opacity-100' : 'opacity-0'
        } ${isInteractiveChrome ? '' : 'pointer-events-none'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile ? (
          <>
            <button
              type="button"
              onClick={onRequestClose}
              className="hairline-capsule inline-flex min-h-[38px] items-center justify-center rounded-full px-8 py-2 text-[12px] font-normal tracking-[0.16em] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
            >
              返回展厅
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!decodedReady}
              className="min-h-[30px] px-3 text-[11px] font-normal tracking-[0.08em] text-[#F2EBDD]/38 underline underline-offset-4 decoration-[#F2EBDD]/18 transition-colors hover:text-[#F2EBDD]/72 active:opacity-60 disabled:opacity-25 whitespace-nowrap"
            >
              下载图片
            </button>
          </>
        ) : (
          <div className="flex w-full items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!decodedReady}
              className="hairline-capsule inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-7 py-2 text-[12px] font-normal tracking-[0.14em] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-35 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden="true" />
              <span>下载图片</span>
            </button>
            <button
              type="button"
              onClick={onRequestClose}
              className="hairline-capsule-subtle inline-flex min-h-[38px] items-center justify-center rounded-full px-7 py-2 text-[12px] font-normal tracking-[0.14em] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
            >
              返回展厅
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
