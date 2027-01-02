import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArtistRequestModal } from './components/ArtistRequestModal';
import { ArtzooomLoader } from './components/ArtzooomLoader';
import { BrandLogo } from './components/BrandLogo';
import { EndCard } from './components/EndCard';
import { ExhibitionLabelCanvas } from './components/ExhibitionLabelCanvas';
import {
  ExportModal,
  type ExportCropSnapshot,
  type ExportStage,
} from './components/ExportModal';
import { LockScreenOverlay } from './components/LockScreenOverlay';
import { ARTWORKS, type Artwork } from './data/artworks';
import { useWallpaperCanvas } from './hooks/useWallpaperCanvas';
import { createArtworkDeck, type DeckController } from './utils/artworkDeck';
import { exportWallpaperDataUrl, type TransformState } from './utils/canvasMath';
import {
  DEFAULT_SCRIM_PEAK_ALPHA,
  ensureLabelFontsLoaded,
  measureScrimAlpha,
  renderExhibitionLabel,
} from './utils/labelLayout';

const ARTWORK_IDS = ARTWORKS.map((art) => art.id);
const ARTWORK_BY_ID = new Map<string, Artwork>(ARTWORKS.map((art) => [art.id, art]));
const SHOW_LABEL_STORAGE_KEY = 'artzooom_show_label_v1';

function readStoredShowLabel(): boolean {
  try {
    const raw = window.localStorage.getItem(SHOW_LABEL_STORAGE_KEY);
    if (raw === null) return true;
    if (raw === 'true' || raw === '1') return true;
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
}

function writeStoredShowLabel(value: boolean): void {
  try {
    window.localStorage.setItem(SHOW_LABEL_STORAGE_KEY, String(value));
  } catch {
    // Gracefully ignore unavailable storage
  }
}

interface ImageLoadState {
  id: string;
  loaded: boolean;
  error: boolean;
  naturalWidth: number;
  naturalHeight: number;
}

interface OutgoingSnapshot {
  id: string;
  imageUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  transform: TransformState;
}

export default function App() {
  const deckRef = useRef<DeckController | null>(null);
  const [historyState, setHistoryState] = useState<{
    history: string[];
    position: number;
  }>(() => {
    const deck = createArtworkDeck(ARTWORK_IDS);
    deckRef.current = deck;
    const firstId = deck.draw();
    return {
      history: firstId ? [firstId] : [],
      position: 0,
    };
  });
  const [showTime, setShowTime] = useState(true);
  const [showLabel, setShowLabel] = useState<boolean>(readStoredShowLabel);
  const [scrimPeakAlpha, setScrimPeakAlpha] = useState<number>(DEFAULT_SCRIM_PEAK_ALPHA);
  const [showMaxHint, setShowMaxHint] = useState(false);
  const [exportStage, setExportStage] = useState<'idle' | ExportStage>('idle');
  const [exportSession, setExportSession] = useState<{
    artwork: Artwork;
    crop: ExportCropSnapshot;
    dataUrl: string | null;
    reducedMotion: boolean;
  } | null>(null);
  const [showExportLoader, setShowExportLoader] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showArtistModal, setShowArtistModal] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [showLoader, setShowLoader] = useState(false);
  const [outgoingSnapshot, setOutgoingSnapshot] = useState<OutgoingSnapshot | null>(null);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());
  const maxHintTimerRef = useRef<number | null>(null);
  const loaderDelayTimerRef = useRef<number | null>(null);
  const loaderHideTimerRef = useRef<number | null>(null);
  const clearSnapshotTimerRef = useRef<number | null>(null);
  const exportLoaderTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const exportRunIdRef = useRef<number>(0);
  const exportStageRef = useRef<'idle' | ExportStage>('idle');
  exportStageRef.current = exportStage;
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

  const activeId = historyState.history[historyState.position] ?? null;
  const activeArtwork = activeId ? ARTWORK_BY_ID.get(activeId) ?? null : null;
  const isEndCard = false;
  const activeThemeColor = activeArtwork ? activeArtwork.themeColor : '#18181A';

  const [imageState, setImageState] = useState<ImageLoadState>({
    id: activeId ?? '',
    loaded: false,
    error: false,
    naturalWidth: 0,
    naturalHeight: 0,
  });

  const currentImgReady =
    activeArtwork !== null &&
    imageState.id === activeArtwork.id &&
    imageState.loaded &&
    imageState.naturalWidth > 0;

  const currentImgError =
    activeArtwork !== null &&
    imageState.id === activeArtwork.id &&
    imageState.error;

  const isArtworkVisible = currentImgReady && !showLoader;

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
      if (clearSnapshotTimerRef.current !== null) {
        window.clearTimeout(clearSnapshotTimerRef.current);
      }
      if (exportLoaderTimerRef.current !== null) {
        window.clearTimeout(exportLoaderTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      clearLoaderTimers();
    };
  }, [clearLoaderTimers]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage(null);
    }, 3400);
  }, []);

  const clearExportLoaderTimer = useCallback(() => {
    if (exportLoaderTimerRef.current !== null) {
      window.clearTimeout(exportLoaderTimerRef.current);
      exportLoaderTimerRef.current = null;
    }
    setShowExportLoader(false);
  }, []);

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

  // Track the latest loaded painting & transform in refs so switching captures an exact snapshot
  const lastReadyRef = useRef<OutgoingSnapshot | null>(null);
  useEffect(() => {
    if (activeArtwork && currentImgReady) {
      lastReadyRef.current = {
        id: activeArtwork.id,
        imageUrl: activeArtwork.imageUrl,
        naturalWidth: imageState.naturalWidth,
        naturalHeight: imageState.naturalHeight,
        transform,
      };
    }
  }, [
    activeArtwork,
    currentImgReady,
    imageState.naturalHeight,
    imageState.naturalWidth,
    transform,
  ]);

  const captureOutgoingBeforeSwitch = useCallback(() => {
    if (clearSnapshotTimerRef.current !== null) {
      window.clearTimeout(clearSnapshotTimerRef.current);
      clearSnapshotTimerRef.current = null;
    }
    if (lastReadyRef.current) {
      setOutgoingSnapshot(lastReadyRef.current);
    }
  }, []);

  // Once the incoming artwork becomes visible, fade out and release the blurred outgoing snapshot
  useEffect(() => {
    if (!isArtworkVisible || !outgoingSnapshot) return;
    if (outgoingSnapshot.id === activeArtwork?.id) {
      setOutgoingSnapshot(null);
      return;
    }
    if (clearSnapshotTimerRef.current !== null) {
      window.clearTimeout(clearSnapshotTimerRef.current);
    }
    clearSnapshotTimerRef.current = window.setTimeout(() => {
      clearSnapshotTimerRef.current = null;
      setOutgoingSnapshot(null);
    }, 560);
    return () => {
      if (clearSnapshotTimerRef.current !== null) {
        window.clearTimeout(clearSnapshotTimerRef.current);
        clearSnapshotTimerRef.current = null;
      }
    };
  }, [activeArtwork?.id, isArtworkVisible, outgoingSnapshot]);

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

  // Dynamically tune bottom gradient scrim alpha to the cropped region's actual brightness
  useEffect(() => {
    if (!currentImgReady || !imgRef.current || isInteracting || !showLabel) return;
    const rafId = window.requestAnimationFrame(() => {
      if (!imgRef.current) return;
      const { metrics, state } = getCommittedExportState();
      const nextAlpha = measureScrimAlpha(imgRef.current, metrics, state);
      setScrimPeakAlpha(nextAlpha);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    activeArtwork?.id,
    currentImgReady,
    getCommittedExportState,
    isInteracting,
    showLabel,
    transform.scale,
    transform.x,
    transform.y,
  ]);

  const toggleShowLabel = useCallback(() => {
    setShowLabel((prev) => {
      const next = !prev;
      writeStoredShowLabel(next);
      return next;
    });
  }, []);

  // Sync browser chrome theme-color smoothly with current painting
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', activeThemeColor);
    }
    document.documentElement.style.backgroundColor = activeThemeColor;
    document.body.style.backgroundColor = activeThemeColor;
  }, [activeThemeColor]);

  // Silent background preloading of queue's first 2 cards and previous history card.
  // Preloading never mutates the queue or marks cards as viewed.
  useEffect(() => {
    const upcomingIds = deckRef.current ? deckRef.current.peekQueue(2) : [];
    const prevId =
      historyState.position > 0 ? historyState.history[historyState.position - 1] : null;
    const targetIds = prevId ? [prevId, ...upcomingIds] : upcomingIds;

    targetIds.forEach((id) => {
      const art = ARTWORK_BY_ID.get(id);
      if (!art || preloadedUrlsRef.current.has(art.imageUrl)) return;
      preloadedUrlsRef.current.add(art.imageUrl);
      const preload = new Image();
      preload.crossOrigin = 'anonymous';
      preload.referrerPolicy = 'no-referrer';
      preload.src = art.imageUrl;
    });
  }, [historyState]);

  const historyRef = useRef(historyState);
  historyRef.current = historyState;

  const goPrev = useCallback(() => {
    if (exportStageRef.current !== 'idle') return;
    const current = historyRef.current;
    if (current.position === 0) return;
    captureOutgoingBeforeSwitch();
    setHistoryState({ ...current, position: current.position - 1 });
  }, [captureOutgoingBeforeSwitch]);

  const goNext = useCallback(() => {
    if (exportStageRef.current !== 'idle') return;
    const current = historyRef.current;
    // If we stepped back in history, advance along existing history first.
    if (current.position < current.history.length - 1) {
      captureOutgoingBeforeSwitch();
      setHistoryState({ ...current, position: current.position + 1 });
      return;
    }
    // Only draw a fresh card from queue when advancing past the tail of history.
    const nextId = deckRef.current?.draw() ?? null;
    if (!nextId) return;
    captureOutgoingBeforeSwitch();
    setHistoryState({
      history: [...current.history, nextId],
      position: current.history.length,
    });
  }, [captureOutgoingBeforeSwitch]);

  const goToFirst = useCallback(() => {
    if (exportStageRef.current !== 'idle') return;
    const current = historyRef.current;
    if (current.position === 0) return;
    captureOutgoingBeforeSwitch();
    setHistoryState({ ...current, position: 0 });
  }, [captureOutgoingBeforeSwitch]);

  // Desktop keyboard navigation
  useEffect(() => {
    if (exportStage !== 'idle' || showArtistModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportStage, goNext, goPrev, showArtistModal]);

  const handleExportFailure = useCallback(
    (message: string) => {
      clearExportLoaderTimer();
      setExportStage((prev) => (prev === 'idle' ? 'idle' : 'exiting'));
      showToast(message || '生成失败，请重试');
    },
    [clearExportLoaderTimer, showToast],
  );

  const handleGenerateWallpaper = async () => {
    if (
      exportStageRef.current !== 'idle' ||
      !activeArtwork ||
      !imgRef.current ||
      !frameRef.current ||
      !currentImgReady
    ) {
      return;
    }

    const runId = ++exportRunIdRef.current;
    const fromRect = frameRef.current.getBoundingClientRect();
    const { metrics, state } = getCommittedExportState();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const currentScrimAlpha = showLabel
      ? measureScrimAlpha(imgRef.current, metrics, state)
      : DEFAULT_SCRIM_PEAK_ALPHA;

    // Immediately launch FLIP transition + fade home chrome (200ms) while generating in parallel
    setExportSession({
      artwork: activeArtwork,
      crop: {
        fromRect,
        naturalWidth: imageState.naturalWidth,
        naturalHeight: imageState.naturalHeight,
        transform: state,
        showLabel,
        scrimPeakAlpha: currentScrimAlpha,
      },
      dataUrl: null,
      reducedMotion,
    });
    setExportStage('entering');

    // Only surface the 3-ring breathing loader if generation + decode exceeds 300ms
    clearExportLoaderTimer();
    exportLoaderTimerRef.current = window.setTimeout(() => {
      exportLoaderTimerRef.current = null;
      if (exportRunIdRef.current === runId && exportStageRef.current !== 'idle') {
        setShowExportLoader(true);
      }
    }, 300);

    try {
      if (showLabel) {
        await ensureLabelFontsLoaded(activeArtwork);
      }

      if (exportRunIdRef.current !== runId) return;

      const img = imgRef.current;
      if (!img) {
        handleExportFailure('画作未就绪，请重试');
        return;
      }

      const result = exportWallpaperDataUrl(
        img,
        metrics,
        state,
        showLabel
          ? (ctx, w, h) =>
              renderExhibitionLabel(ctx, activeArtwork, w, h, currentScrimAlpha)
          : undefined,
      );

      if (exportRunIdRef.current !== runId) return;

      if (result.ok) {
        setExportSession((prev) =>
          prev ? { ...prev, dataUrl: result.dataUrl } : prev,
        );
      } else {
        handleExportFailure(result.message || '生成失败，请重试');
      }
    } catch {
      if (exportRunIdRef.current === runId) {
        handleExportFailure('生成失败，请重试');
      }
    }
  };

  const getHomeFrameRect = useCallback(() => {
    return frameRef.current?.getBoundingClientRect() ?? null;
  }, [frameRef]);

  const handleExportDecodedReady = useCallback(() => {
    clearExportLoaderTimer();
  }, [clearExportLoaderTimer]);

  const handleExportDecodeError = useCallback(() => {
    handleExportFailure('图片解码失败，请重试');
  }, [handleExportFailure]);

  const handleExportEnterComplete = useCallback(() => {
    setExportStage((prev) => (prev === 'entering' ? 'open' : prev));
  }, []);

  const handleExportRequestClose = useCallback(() => {
    if (exportStageRef.current !== 'open') return;
    clearExportLoaderTimer();
    setExportStage('exiting');
  }, [clearExportLoaderTimer]);

  const handleExportExitComplete = useCallback(() => {
    exportRunIdRef.current += 1;
    clearExportLoaderTimer();
    setExportSession(null);
    setExportStage('idle');
  }, [clearExportLoaderTimer]);

  const isExportOverlayOpen = exportStage !== 'idle' && exportSession !== null;
  // Restore home controls immediately as soon as exit flight begins (no delayed pop-in after mock frame lands)
  const hideHomeChrome = exportStage === 'entering' || exportStage === 'open';
  const disableHomeInteractions = exportStage !== 'idle';

  const showBlurredOutgoing =
    outgoingSnapshot !== null && outgoingSnapshot.id !== activeArtwork?.id;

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

      {/* Minimal Top Bar: BrandLogo stays visible even on wallpaper save preview */}
      <header
        className={`relative flex h-13 shrink-0 items-center justify-between gap-3 px-4 sm:h-14 sm:px-7 ${
          isExportOverlayOpen ? 'z-[60] pointer-events-none' : 'z-20'
        }`}
      >
        <button
          type="button"
          onClick={goToFirst}
          disabled={disableHomeInteractions}
          aria-label="回到第一幅作品"
          className="flex shrink-0 items-center transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 disabled:hover:opacity-100"
        >
          <BrandLogo className="h-[14px] w-auto sm:h-[19px]" />
        </button>

        {/* Editorial single-dot micro-switches (no pill, no glass, no sliding track) */}
        <div
          className={`flex shrink-0 items-center gap-4 transition-opacity duration-200 ease-out sm:gap-6 ${
            hideHomeChrome ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            role="switch"
            aria-checked={showLabel}
            onClick={toggleShowLabel}
            className="group inline-flex min-h-[32px] shrink-0 items-center gap-2 py-1 text-[11px] tracking-[0.12em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className={`h-[6px] w-[6px] shrink-0 rounded-full border transition-all duration-200 ease-out ${
                showLabel
                  ? 'border-[#F2EBDD] bg-[#F2EBDD]'
                  : 'border-[#F2EBDD]/48 bg-transparent group-hover:border-[#F2EBDD]/82'
              }`}
            />
            <span
              className={`transition-colors duration-200 ${
                showLabel
                  ? 'text-[#F2EBDD]/94'
                  : 'text-[#F2EBDD]/48 group-hover:text-[#F2EBDD]/78'
              }`}
            >
              作品信息
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={showTime}
            onClick={() => setShowTime((prev) => !prev)}
            className="group inline-flex min-h-[32px] shrink-0 items-center gap-2 py-1 text-[11px] tracking-[0.12em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className={`h-[6px] w-[6px] shrink-0 rounded-full border transition-all duration-200 ease-out ${
                showTime
                  ? 'border-[#F2EBDD] bg-[#F2EBDD]'
                  : 'border-[#F2EBDD]/48 bg-transparent group-hover:border-[#F2EBDD]/82'
              }`}
            />
            <span
              className={`transition-colors duration-200 ${
                showTime
                  ? 'text-[#F2EBDD]/94'
                  : 'text-[#F2EBDD]/48 group-hover:text-[#F2EBDD]/78'
              }`}
            >
              预览时间
            </span>
          </button>
        </div>
      </header>

      {/* Main Studio Canvas Stage */}
      <main
        className={`relative z-10 flex min-h-0 flex-1 items-center justify-center px-1 sm:px-6 ${
          disableHomeInteractions ? 'pointer-events-none' : ''
        }`}
      >
        {/* Bare Editorial Previous Chevron */}
        <div
          className={`flex w-9 shrink-0 items-center justify-center transition-opacity duration-200 ease-out sm:w-14 ${
            hideHomeChrome ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={goPrev}
            disabled={historyState.position === 0 || disableHomeInteractions}
            aria-label="上一幅作品"
            className={`group inline-flex h-14 w-9 items-center justify-center text-[#F2EBDD]/60 transition-all duration-200 hover:text-[#F2EBDD] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 sm:h-16 sm:w-12 ${
              historyState.position === 0 ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <svg
              viewBox="0 0 18 42"
              fill="none"
              aria-hidden="true"
              className="h-9 w-[14px] transition-transform duration-200 ease-out group-hover:-translate-x-0.5 sm:h-11 sm:w-[17px]"
            >
              <path
                d="M15.5 2.5L2.5 21L15.5 39.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Center Mock Phone Preview Frame (exact 9:19.5 aspect ratio) */}
        <div className="relative flex h-full min-h-0 flex-1 items-center justify-center py-1">
          <div
            ref={frameRef}
            className={`studio-canvas relative aspect-[9/19.5] w-[min(100%,calc(min(77dvh,800px)*9/19.5))] max-h-full overflow-hidden rounded-[26px] shadow-[0_30px_90px_-24px_rgba(0,0,0,0.62)] ring-1 ring-white/14 transition-colors duration-700 ease-out sm:rounded-[30px] ${
              isExportOverlayOpen ? 'opacity-0' : 'opacity-100'
            } ${
              isEndCard || disableHomeInteractions
                ? ''
                : isInteracting
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
            }`}
            style={{ backgroundColor: activeThemeColor }}
            {...(!isEndCard && !disableHomeInteractions ? handlers : {})}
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
                  {/* Blurred outgoing artwork layer so switching never flashes a flat solid rectangle */}
                  {showBlurredOutgoing && (
                    <div
                      aria-hidden="true"
                      className={`prev-backdrop-blur pointer-events-none absolute inset-0 z-0 overflow-hidden ${
                        isArtworkVisible ? 'opacity-0' : 'opacity-100'
                      }`}
                    >
                      <img
                        src={outgoingSnapshot.imageUrl}
                        alt=""
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="absolute top-1/2 left-1/2 max-w-none max-h-none select-none"
                        style={{
                          width: `${outgoingSnapshot.naturalWidth}px`,
                          height: `${outgoingSnapshot.naturalHeight}px`,
                          transform: `translate3d(calc(-50% + ${outgoingSnapshot.transform.x}px), calc(-50% + ${outgoingSnapshot.transform.y}px), 0) scale(${outgoingSnapshot.transform.scale})`,
                          transformOrigin: 'center center',
                        }}
                      />
                      <div className="absolute inset-0 bg-black/14" />
                    </div>
                  )}

                  {/* Loading indicator (300ms delay, 600ms min duration, pure SVG animation) */}
                  <ArtzooomLoader hidden={!showLoader} />

                  {/* Load error graceful recovery */}
                  {currentImgError && !showLoader && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3.5 px-6 text-center">
                      <p className="text-[13px] tracking-[0.06em] text-[#F2EBDD]/82">
                        该画作暂未加载成功
                      </p>
                      <button
                        type="button"
                        onClick={() => setReloadNonce((n) => n + 1)}
                        className="hairline-capsule-subtle inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 text-[11px] tracking-[0.1em] active:scale-[0.97]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden="true" />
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
                    alt={`${activeArtwork.titleZh} — ${activeArtwork.artist}, ${activeArtwork.year}`}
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
                    className={`pointer-events-none absolute top-1/2 left-1/2 z-[5] max-w-none max-h-none select-none will-change-transform transition-opacity duration-500 ${
                      isArtworkVisible ? 'opacity-100' : 'opacity-0'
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

                  {/* WYSIWYG Exhibition Label Canvas Overlay (matches exported JPEG exactly) */}
                  <ExhibitionLabelCanvas
                    artwork={activeArtwork}
                    visible={showLabel && isArtworkVisible}
                    scrimPeakAlpha={scrimPeakAlpha}
                  />

                  {/* Pure HTML Lockscreen Time Overlay (preview only, never exported) */}
                  <LockScreenOverlay
                    showTime={showTime && !disableHomeInteractions}
                    showLabel={showLabel && isArtworkVisible}
                    showMaxHint={showMaxHint && !disableHomeInteractions}
                  />
                </>
              )
            )}
          </div>
        </div>

        {/* Bare Editorial Next Chevron */}
        <div
          className={`flex w-9 shrink-0 items-center justify-center transition-opacity duration-200 ease-out sm:w-14 ${
            hideHomeChrome ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={goNext}
            disabled={isEndCard || disableHomeInteractions}
            aria-label="下一幅作品"
            className="group inline-flex h-14 w-9 items-center justify-center text-[#F2EBDD]/60 transition-all duration-200 hover:text-[#F2EBDD] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 sm:h-16 sm:w-12"
          >
            <svg
              viewBox="0 0 18 42"
              fill="none"
              aria-hidden="true"
              className="h-9 w-[14px] transition-transform duration-200 ease-out group-hover:translate-x-0.5 sm:h-11 sm:w-[17px]"
            >
              <path
                d="M2.5 2.5L15.5 21L2.5 39.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </main>

      {/* Bottom Controls: Hairline Capsule Export Action Only */}
      <footer
        className={`relative z-20 flex shrink-0 items-center justify-center px-5 pt-3 pb-6 transition-opacity duration-200 ease-out sm:pb-8 ${
          hideHomeChrome ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex h-[40px] items-center justify-center">
          {!isEndCard && (
            <button
              type="button"
              onClick={handleGenerateWallpaper}
              disabled={!currentImgReady || disableHomeInteractions}
              className="hairline-capsule inline-flex min-h-[38px] items-center justify-center rounded-full px-8 py-2 text-[12px] font-normal tracking-[0.18em] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap"
            >
              生成壁纸
            </button>
          )}
        </div>
      </footer>

      {/* Calm retry toast on export failure */}
      {toastMessage && (
        <div
          role="alert"
          className="pointer-events-none fixed bottom-22 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-[#F2EBDD]/24 bg-[#141518]/92 px-4 py-2 text-[12px] tracking-[0.06em] text-[#F2EBDD]/92 whitespace-nowrap animate-gallery-in"
        >
          {toastMessage}
        </div>
      )}

      {/* Wallpaper Export Shared-Element Modal */}
      {isExportOverlayOpen && exportSession && (
        <ExportModal
          artwork={exportSession.artwork}
          stage={exportStage as ExportStage}
          crop={exportSession.crop}
          dataUrl={exportSession.dataUrl}
          reducedMotion={exportSession.reducedMotion}
          showSlowLoader={showExportLoader}
          getHomeFrameRect={getHomeFrameRect}
          onDecodedReady={handleExportDecodedReady}
          onDecodeError={handleExportDecodeError}
          onEnterComplete={handleExportEnterComplete}
          onRequestClose={handleExportRequestClose}
          onExitComplete={handleExportExitComplete}
        />
      )}

      {/* Artist Request Modal */}
      {showArtistModal && (
        <ArtistRequestModal onClose={() => setShowArtistModal(false)} />
      )}
    </div>
  );
}
