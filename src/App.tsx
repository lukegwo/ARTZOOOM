import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArtistRequestModal } from './components/ArtistRequestModal';
import { ArtzooomLoader } from './components/ArtzooomLoader';
import { BrandLogo } from './components/BrandLogo';
import { EndCard } from './components/EndCard';
import { ExportModal } from './components/ExportModal';
import { LockScreenOverlay } from './components/LockScreenOverlay';
import { ARTWORKS } from './data/artworks';
import { useWallpaperCanvas } from './hooks/useWallpaperCanvas';
import { exportWallpaperDataUrl } from './utils/canvasMath';

interface ImageLoadState {
  id: string;
  loaded: boolean;
  error: boolean;
  naturalWidth: number;
  naturalHeight: number;
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showTime, setShowTime] = useState(true);
  const [showMaxHint, setShowMaxHint] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportState, setExportState] = useState<{
    dataUrl: string | null;
    errorMessage: string | null;
  } | null>(null);
  const [showArtistModal, setShowArtistModal] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [showLoader, setShowLoader] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());
  const maxHintTimerRef = useRef<number | null>(null);
  const loaderDelayTimerRef = useRef<number | null>(null);
  const loaderHideTimerRef = useRef<number | null>(null);
  const loaderShownAtRef = useRef<number>(0);

  const clearLoaderTimers = useCallback(() => {
    if (loaderDelayTimerRef.current !== null) {
      window.clearTimeout(loaderDelayTimerRef.current);
      loaderDelayTimerRef.current = null;
    }
    if (loaderHideTimerRef.current !== null) {
      window.clearTimeout(loaderHideTimerRef.current);
      loaderHideTimerRef.current = null;
    }
  }, []);

  const scheduleLoaderHide = useCallback(() => {
    if (loaderDelayTimerRef.current !== null) {
      window.clearTimeout(loaderDelayTimerRef.current);
      loaderDelayTimerRef.current = null;
    }
    if (loaderHideTimerRef.current !== null) {
      window.clearTimeout(loaderHideTimerRef.current);
      loaderHideTimerRef.current = null;
    }
    const shownAt = loaderShownAtRef.current;
    const wait = shownAt ? Math.max(0, 600 - (performance.now() - shownAt)) : 0;
    if (wait === 0) {
      loaderShownAtRef.current = 0;
      setShowLoader(false);
    } else {
      loaderHideTimerRef.current = window.setTimeout(() => {
        loaderHideTimerRef.current = null;
        loaderShownAtRef.current = 0;
        setShowLoader(false);
      }, wait);
    }
  }, []);

  const [imageState, setImageState] = useState<ImageLoadState>({
    id: ARTWORKS[0].id,
    loaded: false,
    error: false,
    naturalWidth: 0,
    naturalHeight: 0,
  });

  const isEndCard = currentIndex === ARTWORKS.length;
  const activeArtwork = isEndCard ? null : ARTWORKS[currentIndex];
  const activeThemeColor = activeArtwork ? activeArtwork.themeColor : '#18181A';

  const currentImgReady =
    activeArtwork !== null &&
    imageState.id === activeArtwork.id &&
    imageState.loaded &&
    imageState.naturalWidth > 0;

  const currentImgError =
    activeArtwork !== null &&
    imageState.id === activeArtwork.id &&
    imageState.error;

  const handleReachMaxScale = useCallback(() => {
    setShowMaxHint(true);
    if (maxHintTimerRef.current !== null) {
      window.clearTimeout(maxHintTimerRef.current);
    }
    maxHintTimerRef.current = window.setTimeout(() => {
      setShowMaxHint(false);
      maxHintTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (maxHintTimerRef.current !== null) {
        window.clearTimeout(maxHintTimerRef.current);
      }
      clearLoaderTimers();
    };
  }, [clearLoaderTimers]);

  const {
    frameRef,
    transform,
    isInteracting,
    handlers,
    getCommittedExportState,
  } = useWallpaperCanvas({
    artworkKey: activeArtwork ? `${activeArtwork.id}-${reloadNonce}` : 'end-card',
    naturalWidth: currentImgReady ? imageState.naturalWidth : 0,
    naturalHeight: currentImgReady ? imageState.naturalHeight : 0,
    onReachMaxScale: handleReachMaxScale,
  });

  // Reset image load state and apply 300ms delayed loader / 600ms minimum display
  useEffect(() => {
    setShowMaxHint(false);
    clearLoaderTimers();
    loaderShownAtRef.current = 0;
    setShowLoader(false);

    if (!activeArtwork) return;

    // If cached image finishes synchronously before React attaches onLoad
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.dataset.artworkId === activeArtwork.id) {
      setImageState({
        id: activeArtwork.id,
        loaded: true,
        error: false,
        naturalWidth: el.naturalWidth,
        naturalHeight: el.naturalHeight,
      });
      return;
    }

    setImageState({
      id: activeArtwork.id,
      loaded: false,
      error: false,
      naturalWidth: 0,
      naturalHeight: 0,
    });

    loaderDelayTimerRef.current = window.setTimeout(() => {
      loaderDelayTimerRef.current = null;
      loaderShownAtRef.current = performance.now();
      setShowLoader(true);
    }, 300);

    return () => {
      clearLoaderTimers();
    };
  }, [activeArtwork, clearLoaderTimers, reloadNonce]);

  // Sync browser chrome theme-color smoothly with current painting
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', activeThemeColor);
    }
    document.documentElement.style.backgroundColor = activeThemeColor;
    document.body.style.backgroundColor = activeThemeColor;
  }, [activeThemeColor]);

  // Silent background preloading of previous & next artworks (CORS-matched)
  useEffect(() => {
    if (isEndCard) return;
    const indices = [currentIndex - 1, currentIndex + 1];
    indices.forEach((idx) => {
      if (idx < 0 || idx >= ARTWORKS.length) return;
      const art = ARTWORKS[idx];
      if (preloadedUrlsRef.current.has(art.imageUrl)) return;
      preloadedUrlsRef.current.add(art.imageUrl);
      const preload = new Image();
      preload.crossOrigin = 'anonymous';
      preload.referrerPolicy = 'no-referrer';
      preload.src = art.imageUrl;
    });
  }, [currentIndex, isEndCard]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(ARTWORKS.length, prev + 1));
  }, []);

  const goToFirst = useCallback(() => {
    setCurrentIndex(0);
  }, []);

  // Desktop keyboard navigation
  useEffect(() => {
    if (exportState || showArtistModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportState, goNext, goPrev, showArtistModal]);

  const handleGenerateWallpaper = () => {
    if (!activeArtwork || !imgRef.current || !currentImgReady) return;
    setIsExporting(true);

    // Compute exact clamped crop even if a rubber-band spring-back is still settling
    const { metrics, state } = getCommittedExportState();
    const result = exportWallpaperDataUrl(imgRef.current, metrics, state);

    setIsExporting(false);
    if (result.ok) {
      setExportState({ dataUrl: result.dataUrl, errorMessage: null });
    } else {
      setExportState({ dataUrl: null, errorMessage: result.message });
    }
  };

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-[#F5F2EC] transition-colors duration-700 ease-out"
      style={{
        backgroundColor: activeThemeColor,
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Subtle museum gallery wall vignette on desktop/wide screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.0) 42%, rgba(0,0,0,0.34) 100%)',
        }}
      />

      {/* Minimal Top Bar */}
      <header className="relative z-20 flex h-13 shrink-0 items-center justify-between px-4 sm:h-14 sm:px-7">
        <button
          type="button"
          onClick={goToFirst}
          aria-label="回到第一幅作品"
          className="flex shrink-0 items-center transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
        >
          <BrandLogo className="h-[17px] w-auto sm:h-[20px]" />
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={showTime}
          onClick={() => setShowTime((prev) => !prev)}
          className="glass-btn-subtle inline-flex min-h-[30px] items-center gap-2 rounded-full pl-2.5 pr-1.5 text-[11px] tracking-[0.04em] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 whitespace-nowrap"
        >
          <span>预览时间</span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-[16px] w-[28px] shrink-0 items-center rounded-full transition-colors duration-200 ${
              showTime ? 'bg-white/88' : 'bg-white/22'
            }`}
          >
            <span
              className={`inline-block h-[11px] w-[11px] transform rounded-full transition-transform duration-200 ease-out ${
                showTime
                  ? 'translate-x-[14.5px] bg-[#141416]'
                  : 'translate-x-[2.5px] bg-white/92'
              }`}
            />
          </span>
        </button>
      </header>

      {/* Main Studio Canvas Stage */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-1 sm:px-6">
        {/* Previous Arrow */}
        <div className="flex w-10 shrink-0 items-center justify-center sm:w-14">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex === 0}
            aria-label="上一幅作品"
            className={`glass-btn-subtle inline-flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-white/70 sm:h-9 sm:w-9 ${
              currentIndex === 0 ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Center Mock Phone Preview Frame (exact 9:19.5 aspect ratio) */}
        <div className="relative flex h-full min-h-0 flex-1 items-center justify-center py-1">
          <div
            ref={frameRef}
            className={`studio-canvas relative aspect-[9/19.5] w-[min(100%,calc(min(74dvh,780px)*9/19.5))] max-h-full overflow-hidden rounded-[26px] shadow-[0_30px_90px_-24px_rgba(0,0,0,0.62)] ring-1 ring-white/14 transition-colors duration-700 ease-out sm:rounded-[30px] ${
              isEndCard
                ? ''
                : isInteracting
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
            }`}
            style={{ backgroundColor: activeThemeColor }}
            {...(!isEndCard ? handlers : {})}
          >
            {isEndCard ? (
              <EndCard
                totalCount={ARTWORKS.length}
                onRestart={goToFirst}
                onOpenRequest={() => setShowArtistModal(true)}
              />
            ) : (
              activeArtwork && (
                <>
                  {/* Loading indicator (300ms delay, 600ms min duration, pure SVG animation) */}
                  <ArtzooomLoader hidden={!showLoader} />

                  {/* Load error graceful recovery */}
                  {currentImgError && !showLoader && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center">
                      <p className="text-[13px] tracking-[0.03em] text-white/75">
                        该画作暂未加载成功
                      </p>
                      <button
                        type="button"
                        onClick={() => setReloadNonce((n) => n + 1)}
                        className="glass-btn-subtle inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[11px] tracking-[0.04em] transition-all active:scale-[0.97]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>重新加载</span>
                      </button>
                    </div>
                  )}

                  {/* Interactive Artwork Layer */}
                  <img
                    key={`${activeArtwork.id}-${reloadNonce}`}
                    ref={imgRef}
                    data-artwork-id={activeArtwork.id}
                    src={activeArtwork.imageUrl}
                    alt={`${activeArtwork.title} — ${activeArtwork.artist}, ${activeArtwork.year}`}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        scheduleLoaderHide();
                        setImageState({
                          id: activeArtwork.id,
                          loaded: true,
                          error: false,
                          naturalWidth: img.naturalWidth,
                          naturalHeight: img.naturalHeight,
                        });
                      }
                    }}
                    onError={() => {
                      scheduleLoaderHide();
                      setImageState({
                        id: activeArtwork.id,
                        loaded: false,
                        error: true,
                        naturalWidth: 0,
                        naturalHeight: 0,
                      });
                    }}
                    className={`pointer-events-none absolute top-1/2 left-1/2 max-w-none max-h-none select-none will-change-transform transition-opacity duration-500 ${
                      currentImgReady && !showLoader ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={
                      currentImgReady
                        ? {
                            width: `${imageState.naturalWidth}px`,
                            height: `${imageState.naturalHeight}px`,
                            transform: `translate3d(calc(-50% + ${transform.x}px), calc(-50% + ${transform.y}px), 0) scale(${transform.scale})`,
                            transformOrigin: 'center center',
                          }
                        : undefined
                    }
                  />

                  {/* Pure HTML Lockscreen & Artwork Info Overlay */}
                  <LockScreenOverlay
                    artwork={activeArtwork}
                    showTime={showTime}
                    showMaxHint={showMaxHint}
                  />
                </>
              )
            )}
          </div>
        </div>

        {/* Next Arrow */}
        <div className="flex w-10 shrink-0 items-center justify-center sm:w-14">
          <button
            type="button"
            onClick={goNext}
            disabled={isEndCard}
            aria-label={currentIndex === ARTWORKS.length - 1 ? '前往展厅尾页' : '下一幅作品'}
            className={`glass-btn-subtle inline-flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-white/70 sm:h-9 sm:w-9 ${
              isEndCard ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </main>

      {/* Bottom Controls: Pagination + Primary Export Action */}
      <footer className="relative z-20 flex shrink-0 flex-col items-center gap-3 px-5 pt-2 pb-5 sm:pb-7">
        {/* Progress Dots (compact for 20 artworks + end card, numeric counter removed) */}
        <div
          className="flex max-w-full items-center gap-0.5 sm:gap-1"
          role="tablist"
          aria-label="展厅作品进度"
        >
          {ARTWORKS.map((art, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={art.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`查看第 ${idx + 1} 幅：${art.title}`}
                onClick={() => setCurrentIndex(idx)}
                className="group inline-flex h-5 items-center justify-center px-[2.5px] focus-visible:outline-none sm:px-[3px]"
              >
                <span
                  className={`block h-[4px] rounded-full transition-all duration-300 ${
                    active
                      ? 'w-3 bg-white/90'
                      : 'w-[4px] bg-white/28 group-hover:bg-white/55'
                  }`}
                />
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={isEndCard}
            aria-label="展厅尾页"
            onClick={() => setCurrentIndex(ARTWORKS.length)}
            className="group inline-flex h-5 items-center justify-center px-[2.5px] focus-visible:outline-none sm:px-[3px]"
          >
            <span
              className={`block h-[4px] rounded-full transition-all duration-300 ${
                isEndCard
                  ? 'w-3 bg-white/90'
                  : 'w-[4px] border border-white/38 bg-transparent group-hover:border-white/75'
              }`}
            />
          </button>
        </div>

        {/* Single Restrained Primary Capsule CTA */}
        <div className="flex h-[40px] items-center justify-center">
          {!isEndCard && (
            <button
              type="button"
              onClick={handleGenerateWallpaper}
              disabled={!currentImgReady || isExporting}
              className="glass-btn-primary inline-flex min-h-[38px] items-center justify-center rounded-full px-7 py-2 text-[12px] font-medium tracking-[0.08em] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              {isExporting ? '生成中…' : '生成壁纸'}
            </button>
          )}
        </div>
      </footer>

      {/* Wallpaper Export Modal */}
      {exportState && activeArtwork && (
        <ExportModal
          artwork={activeArtwork}
          dataUrl={exportState.dataUrl}
          errorMessage={exportState.errorMessage}
          onClose={() => setExportState(null)}
        />
      )}

      {/* Artist Request Modal */}
      {showArtistModal && (
        <ArtistRequestModal onClose={() => setShowArtistModal(false)} />
      )}
    </div>
  );
}
