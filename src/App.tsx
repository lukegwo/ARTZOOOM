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
import {
  computeCanvasMetrics,
  exportWallpaperDataUrl,
  type TransformState,
} from './utils/canvasMath';
import {
  decodeDomImageElement,
  getDecodedImage,
  loadAndDecodeImage,
  preloadAndDecodeNeighborhood,
} from './utils/imageCache';
import {
  DEFAULT_SCRIM_PEAK_ALPHA,
  ensureLabelFontsLoaded,
  measureScrimAlpha,
  renderExhibitionLabel,
} from './utils/labelLayout';

const ARTWORK_IDS = ARTWORKS.map((art) => art.id);
const ARTWORK_BY_ID = new Map<string, Artwork>(ARTWORKS.map((art) => [art.id, art]));
const SHOW_LABEL_STORAGE_KEY = 'artzooom_show_label_v1';
const CANVAS_INTERACTED_STORAGE_KEY = 'artzooom_canvas_interacted_v1';
const MOBILE_BREAKPOINT_QUERY = '(max-width: 767px)';

const CROSSFADE_DURATION_MS = 450;
const LOADER_DELAY_MS = 300;
const LOADER_MIN_VISIBLE_MS = 600;
const INITIAL_BG_COLOR = '#141518';
const VIGNETTE_GRADIENT =
  'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.0) 42%, rgba(0,0,0,0.34) 100%)';

type SlotIndex = 0 | 1;
type SwitchPhase = 'idle' | 'loading' | 'transitioning';

interface HistoryState {
  history: string[];
  position: number;
}

interface SlotContent {
  artwork: Artwork | null;
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  scrimPeakAlpha: number;
}

interface BgLayerState {
  color: string;
  opacity: number;
  transition: string;
  zIndex: number;
}

interface FailedSwitchState {
  artwork: Artwork;
  targetHistory: HistoryState;
}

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

function readStoredCanvasInteracted(): boolean {
  try {
    return window.localStorage.getItem(CANVAS_INTERACTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeStoredCanvasInteracted(): void {
  try {
    window.localStorage.setItem(CANVAS_INTERACTED_STORAGE_KEY, 'true');
  } catch {
    // Gracefully ignore unavailable storage
  }
}

function detectIsMobileViewport(): boolean {
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const platform = navigator.platform || '';
    const maxTouch = navigator.maxTouchPoints || 0;
    const isIOS =
      /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
    const isAndroid = /Android/i.test(ua);
    const isMobileUA = /Mobile|Tablet|Silk|Kindle|Opera Mini|IEMobile/i.test(ua);
    if (isIOS || isAndroid || isMobileUA) return true;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia(MOBILE_BREAKPOINT_QUERY).matches;
  }
  return false;
}

const EMPTY_SLOT: SlotContent = {
  artwork: null,
  src: '',
  naturalWidth: 0,
  naturalHeight: 0,
  scrimPeakAlpha: DEFAULT_SCRIM_PEAK_ALPHA,
};

function otherSlot(slot: SlotIndex): SlotIndex {
  return slot === 0 ? 1 : 0;
}

export default function App() {
  const deckRef = useRef<DeckController | null>(null);
  const [historyState, setHistoryState] = useState<HistoryState>(() => {
    const deck = createArtworkDeck(ARTWORK_IDS);
    deckRef.current = deck;
    const firstId = deck.draw();
    return {
      history: firstId ? [firstId] : [],
      position: 0,
    };
  });

  // Two permanent, non-remounted artwork slots (never swap src on a visible <img>)
  const [slots, setSlots] = useState<[SlotContent, SlotContent]>([
    EMPTY_SLOT,
    EMPTY_SLOT,
  ]);
  const [activeSlot, setActiveSlot] = useState<SlotIndex>(0);
  const [incomingSlot, setIncomingSlot] = useState<SlotIndex | null>(null);
  const [switchPhase, setSwitchPhase] = useState<SwitchPhase>('idle');
  const [loaderVisible, setLoaderVisible] = useState(false);
  const [failedSwitch, setFailedSwitch] = useState<FailedSwitchState | null>(null);

  // Dual background layers so solid color + CSS radial gradient crossfade together seamlessly
  const [bgLayers, setBgLayers] = useState<[BgLayerState, BgLayerState]>([
    { color: INITIAL_BG_COLOR, opacity: 1, transition: 'none', zIndex: 0 },
    { color: INITIAL_BG_COLOR, opacity: 0, transition: 'none', zIndex: 1 },
  ]);
  const [activeBgLayer, setActiveBgLayer] = useState<SlotIndex>(0);

  // Visual presentation state for the two permanent image slots & their synced labels
  const [slotVisuals, setSlotVisuals] = useState<
    [
      {
        opacity: number;
        transition: string;
        zIndex: number;
        filter: string;
        frozenTransform: TransformState | null;
      },
      {
        opacity: number;
        transition: string;
        zIndex: number;
        filter: string;
        frozenTransform: TransformState | null;
      },
    ]
  >([
    { opacity: 0, transition: 'none', zIndex: 4, filter: 'brightness(1)', frozenTransform: null },
    { opacity: 0, transition: 'none', zIndex: 5, filter: 'brightness(1)', frozenTransform: null },
  ]);

  const [showTime, setShowTime] = useState(true);
  const [showLabel, setShowLabel] = useState<boolean>(readStoredShowLabel);
  const [hasInteracted, setHasInteracted] = useState<boolean>(readStoredCanvasInteracted);
  const [isMobileHint, setIsMobileHint] = useState<boolean>(detectIsMobileViewport);
  const [isNudging, setIsNudging] = useState(false);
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
  const nudgePlayedRef = useRef(false);
  const nudgeStartTimerRef = useRef<number | null>(null);
  const nudgeEndTimerRef = useRef<number | null>(null);

  // Permanent DOM refs for both artwork <img> elements (never keyed/remounted)
  const slot0ImgRef = useRef<HTMLImageElement | null>(null);
  const slot1ImgRef = useRef<HTMLImageElement | null>(null);
  const activeSlotRef = useRef<SlotIndex>(0);
  activeSlotRef.current = activeSlot;
  const activeBgLayerRef = useRef<SlotIndex>(0);
  activeBgLayerRef.current = activeBgLayer;
  const slotsRef = useRef<[SlotContent, SlotContent]>(slots);
  slotsRef.current = slots;
  const switchPhaseRef = useRef<SwitchPhase>('idle');
  switchPhaseRef.current = switchPhase;
  const historyRef = useRef<HistoryState>(historyState);
  historyRef.current = historyState;
  const showLabelRef = useRef(showLabel);
  showLabelRef.current = showLabel;

  const switchRunIdRef = useRef<number>(0);
  const loaderDelayTimerRef = useRef<number | null>(null);
  const loaderMinTimerRef = useRef<number | null>(null);
  const loaderShownAtRef = useRef<number>(0);
  const loaderVisibleRef = useRef<boolean>(false);
  loaderVisibleRef.current = loaderVisible;
  const transitionTimerRef = useRef<number | null>(null);
  const rafStartRef = useRef<number | null>(null);
  const maxHintTimerRef = useRef<number | null>(null);
  const exportLoaderTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const exportRunIdRef = useRef<number>(0);
  const exportStageRef = useRef<'idle' | ExportStage>('idle');
  exportStageRef.current = exportStage;
  const initialStartedRef = useRef(false);

  const displayedSlot = slots[activeSlot];
  const displayedArtwork = displayedSlot.artwork;
  const isEndCard = false;
  const activeThemeColor =
    incomingSlot !== null && slots[incomingSlot].artwork
      ? slots[incomingSlot].artwork!.themeColor
      : displayedArtwork?.themeColor ?? INITIAL_BG_COLOR;

  const getSlotImgEl = useCallback((slot: SlotIndex): HTMLImageElement | null => {
    return slot === 0 ? slot0ImgRef.current : slot1ImgRef.current;
  }, []);

  const clearSwitchTimers = useCallback(() => {
    if (loaderDelayTimerRef.current !== null) {
      window.clearTimeout(loaderDelayTimerRef.current);
      loaderDelayTimerRef.current = null;
    }
    if (loaderMinTimerRef.current !== null) {
      window.clearTimeout(loaderMinTimerRef.current);
      loaderMinTimerRef.current = null;
    }
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (rafStartRef.current !== null) {
      window.cancelAnimationFrame(rafStartRef.current);
      rafStartRef.current = null;
    }
  }, []);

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

  const handleFirstCanvasInteract = useCallback(() => {
    if (nudgeStartTimerRef.current !== null) {
      window.clearTimeout(nudgeStartTimerRef.current);
      nudgeStartTimerRef.current = null;
    }
    if (nudgeEndTimerRef.current !== null) {
      window.clearTimeout(nudgeEndTimerRef.current);
      nudgeEndTimerRef.current = null;
    }
    nudgePlayedRef.current = true;
    setIsNudging(false);
    setHasInteracted((prev) => {
      if (prev) return prev;
      writeStoredCanvasInteracted();
      return true;
    });
  }, []);

  // Track responsive mobile/desktop viewport live so hint copy adapts cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(MOBILE_BREAKPOINT_QUERY);
    const update = () => setIsMobileHint(detectIsMobileViewport());
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  // Gentle one-time 1.04 zoom nudge once first painting settles (if user has never interacted)
  useEffect(() => {
    if (
      hasInteracted ||
      nudgePlayedRef.current ||
      !displayedArtwork ||
      switchPhase !== 'idle' ||
      exportStage !== 'idle'
    ) {
      return;
    }
    nudgeStartTimerRef.current = window.setTimeout(() => {
      nudgeStartTimerRef.current = null;
      if (nudgePlayedRef.current) return;
      nudgePlayedRef.current = true;
      setIsNudging(true);
      nudgeEndTimerRef.current = window.setTimeout(() => {
        nudgeEndTimerRef.current = null;
        setIsNudging(false);
      }, 1450);
    }, 450);
    return () => {
      if (nudgeStartTimerRef.current !== null) {
        window.clearTimeout(nudgeStartTimerRef.current);
        nudgeStartTimerRef.current = null;
      }
    };
  }, [displayedArtwork, exportStage, hasInteracted, switchPhase]);

  useEffect(() => {
    return () => {
      if (nudgeStartTimerRef.current !== null) {
        window.clearTimeout(nudgeStartTimerRef.current);
      }
      if (nudgeEndTimerRef.current !== null) {
        window.clearTimeout(nudgeEndTimerRef.current);
      }
    };
  }, []);

  const {
    frameRef,
    transform,
    isInteracting,
    handlers,
    getCommittedExportState,
    syncTransformImmediate,
  } = useWallpaperCanvas({
    artworkKey: displayedArtwork?.id ?? 'initial-placeholder',
    naturalWidth: displayedSlot.artwork ? displayedSlot.naturalWidth : 0,
    naturalHeight: displayedSlot.artwork ? displayedSlot.naturalHeight : 0,
    onReachMaxScale: handleReachMaxScale,
    onFirstInteract: handleFirstCanvasInteract,
  });

  // Preload & decode prev 1–2 and next 1–2 artworks silently into bounded LRU cache
  const preloadNeighbors = useCallback((state: HistoryState) => {
    const urls: string[] = [];
    const pushById = (id: string | undefined | null) => {
      if (!id) return;
      const art = ARTWORK_BY_ID.get(id);
      if (art) urls.push(art.imageUrl);
    };

    // Immediate next first for fastest forward browsing
    const nextHistoryIds = state.history.slice(state.position + 1, state.position + 3);
    if (nextHistoryIds.length > 0) {
      nextHistoryIds.forEach(pushById);
    }
    if (nextHistoryIds.length < 2 && deckRef.current) {
      deckRef.current.peekQueue(2 - nextHistoryIds.length).forEach(pushById);
    }
    // Previous 1–2
    if (state.position >= 1) pushById(state.history[state.position - 1]);
    if (state.position >= 2) pushById(state.history[state.position - 2]);

    preloadAndDecodeNeighborhood(urls);
  }, []);

  // Core double-buffered artwork switch controller
  const performSwitch = useCallback(
    async (targetArtwork: Artwork, targetHistory: HistoryState) => {
      // Rule 7: Strictly ignore new switch actions while a crossfade transition is active
      if (switchPhaseRef.current === 'transitioning') return;

      const currentActiveSlot = activeSlotRef.current;
      const currentActiveArt = slotsRef.current[currentActiveSlot].artwork;
      const hasCurrentImage = currentActiveArt !== null;

      // Cancel any in-flight loading request and clear all timers (Loader Rule 5)
      const runId = ++switchRunIdRef.current;
      clearSwitchTimers();
      loaderShownAtRef.current = 0;
      setFailedSwitch(null);
      setShowMaxHint(false);

      const targetSlot: SlotIndex = hasCurrentImage ? otherSlot(currentActiveSlot) : 0;
      const targetBgSlot: SlotIndex = hasCurrentImage
        ? otherSlot(activeBgLayerRef.current)
        : 0;

      // Fast path check: if already decoded in memory cache, skip loading indicator completely
      const cached = getDecodedImage(targetArtwork.imageUrl);
      if (!cached) {
        setSwitchPhase('loading');
        // Loader Rule 1: Only fade in the 3-ring loader after waiting > 300ms
        loaderDelayTimerRef.current = window.setTimeout(() => {
          loaderDelayTimerRef.current = null;
          if (switchRunIdRef.current !== runId) return;
          loaderShownAtRef.current = performance.now();
          setLoaderVisible(true);
          // Loader Rule 3: Keep old image sharp at opacity 1 and dim smoothly to 70% brightness
          if (hasCurrentImage) {
            setSlotVisuals((prev) => {
              const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
              next[currentActiveSlot] = {
                ...next[currentActiveSlot],
                filter: 'brightness(0.7)',
                transition: 'filter 200ms ease-out',
              };
              return next;
            });
          }
        }, LOADER_DELAY_MS);
      } else {
        setLoaderVisible(false);
        setSwitchPhase('loading');
      }

      // Stage new image URL strictly into the hidden inactive slot (never mutate visible src)
      setSlots((prev) => {
        const next: [SlotContent, SlotContent] = [{ ...prev[0] }, { ...prev[1] }];
        next[targetSlot] = {
          artwork: null,
          src: targetArtwork.imageUrl,
          naturalWidth: cached?.naturalWidth ?? 0,
          naturalHeight: cached?.naturalHeight ?? 0,
          scrimPeakAlpha: DEFAULT_SCRIM_PEAK_ALPHA,
        };
        return next;
      });
      setSlotVisuals((prev) => {
        const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
        next[targetSlot] = {
          opacity: 0,
          transition: 'none',
          zIndex: hasCurrentImage ? 3 : 5,
          filter: 'brightness(1)',
          frozenTransform: null,
        };
        return next;
      });

      try {
        // Wait for cache decode (downloads once, keeps HTMLImageElement warm in memory)
        const decoded = await loadAndDecodeImage(targetArtwork.imageUrl);
        if (switchRunIdRef.current !== runId) return;

        // Wait one animation frame so React commits targetSlot.src onto the hidden <img>
        await new Promise<void>((resolve) => {
          rafStartRef.current = window.requestAnimationFrame(() => {
            rafStartRef.current = null;
            resolve();
          });
        });
        if (switchRunIdRef.current !== runId) return;

        // Ensure the actual hidden DOM <img> node is fully GPU-decoded before frame 0 of fade-in
        const hiddenImgEl = getSlotImgEl(targetSlot);
        if (hiddenImgEl) {
          if (hiddenImgEl.getAttribute('src') !== targetArtwork.imageUrl) {
            hiddenImgEl.src = targetArtwork.imageUrl;
          }
          await decodeDomImageElement(hiddenImgEl);
        }
        if (switchRunIdRef.current !== runId) return;

        // Cancel pending 300ms delay timer if image finished quickly
        if (loaderDelayTimerRef.current !== null) {
          window.clearTimeout(loaderDelayTimerRef.current);
          loaderDelayTimerRef.current = null;
        }

        // Loader Rule 2: Once visible, keep the 3-ring loader shown for at least 600ms
        const shownAt = loaderShownAtRef.current;
        if (shownAt > 0 && loaderVisibleRef.current) {
          const remaining = Math.max(
            0,
            LOADER_MIN_VISIBLE_MS - (performance.now() - shownAt),
          );
          if (remaining > 0) {
            await new Promise<void>((resolve) => {
              loaderMinTimerRef.current = window.setTimeout(() => {
                loaderMinTimerRef.current = null;
                resolve();
              }, remaining);
            });
            if (switchRunIdRef.current !== runId) return;
          }
        }

        // Prepare exact cover transform and dynamic scrim alpha on frame 0
        const frameRect = frameRef.current?.getBoundingClientRect();
        const fw = frameRect && frameRect.width > 0 ? frameRect.width : 390;
        const fh = frameRect && frameRect.height > 0 ? frameRect.height : 845;
        const incomingMetrics = computeCanvasMetrics(
          fw,
          fh,
          decoded.naturalWidth,
          decoded.naturalHeight,
        );
        const incomingSettledTransform: TransformState = {
          scale: incomingMetrics.coverScale,
          x: 0,
          y: 0,
        };
        const reducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const incomingStartTransform: TransformState = {
          scale: incomingMetrics.coverScale * (reducedMotion ? 1 : 1.02),
          x: 0,
          y: 0,
        };

        const incomingScrimAlpha =
          showLabelRef.current && hiddenImgEl
            ? measureScrimAlpha(hiddenImgEl, incomingMetrics, incomingSettledTransform)
            : DEFAULT_SCRIM_PEAK_ALPHA;

        // Freeze old image at its exact current crop state while keeping opacity 1
        const oldCommitted = hasCurrentImage
          ? getCommittedExportState().state
          : null;
        const oldFilterAtStart =
          loaderVisibleRef.current && hasCurrentImage
            ? 'brightness(0.7)'
            : 'brightness(1)';

        // Prime Frame 0 (transition: none, incoming opacity: 0, scale: 1.02)
        setSwitchPhase('transitioning');
        setIncomingSlot(targetSlot);
        setHistoryState(targetHistory);

        setSlots((prev) => {
          const next: [SlotContent, SlotContent] = [{ ...prev[0] }, { ...prev[1] }];
          next[targetSlot] = {
            artwork: targetArtwork,
            src: targetArtwork.imageUrl,
            naturalWidth: decoded.naturalWidth,
            naturalHeight: decoded.naturalHeight,
            scrimPeakAlpha: incomingScrimAlpha,
          };
          return next;
        });

        setSlotVisuals((prev) => {
          const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
          if (hasCurrentImage) {
            next[currentActiveSlot] = {
              opacity: 1,
              transition: 'none',
              zIndex: 4,
              filter: oldFilterAtStart,
              frozenTransform: oldCommitted,
            };
          }
          next[targetSlot] = {
            opacity: 0,
            transition: 'none',
            zIndex: 5,
            filter: 'brightness(1)',
            frozenTransform: incomingStartTransform,
          };
          return next;
        });

        // Prime dual background layer (solid themeColor + radial vignette) at opacity 0
        setBgLayers((prev) => {
          const next: [BgLayerState, BgLayerState] = [{ ...prev[0] }, { ...prev[1] }];
          if (hasCurrentImage) {
            next[activeBgLayerRef.current] = {
              ...next[activeBgLayerRef.current],
              opacity: 1,
              transition: 'none',
              zIndex: 0,
            };
          } else {
            next[otherSlot(targetBgSlot)] = {
              color: INITIAL_BG_COLOR,
              opacity: 1,
              transition: 'none',
              zIndex: 0,
            };
          }
          next[targetBgSlot] = {
            color: targetArtwork.themeColor,
            opacity: 0,
            transition: 'none',
            zIndex: 1,
          };
          return next;
        });

        // Guarantee Frame 0 is painted before starting synchronized 450ms ease-in-out crossfade
        rafStartRef.current = window.requestAnimationFrame(() => {
          rafStartRef.current = window.requestAnimationFrame(() => {
            rafStartRef.current = null;
            if (switchRunIdRef.current !== runId) return;

            const incomingEl = getSlotImgEl(targetSlot);
            if (incomingEl) void incomingEl.getBoundingClientRect();

            // Loader Rule 4: Fade out 3-ring loader simultaneously with incoming image fade-in
            loaderShownAtRef.current = 0;
            setLoaderVisible(false);

            const easeSpec = `opacity ${CROSSFADE_DURATION_MS}ms ease-in-out, transform ${CROSSFADE_DURATION_MS}ms ease-in-out`;
            setSlotVisuals((prev) => {
              const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
              next[targetSlot] = {
                opacity: 1,
                transition: easeSpec,
                zIndex: 5,
                filter: 'brightness(1)',
                frozenTransform: incomingSettledTransform,
              };
              return next;
            });

            setBgLayers((prev) => {
              const next: [BgLayerState, BgLayerState] = [{ ...prev[0] }, { ...prev[1] }];
              next[targetBgSlot] = {
                ...next[targetBgSlot],
                opacity: 1,
                transition: `opacity ${CROSSFADE_DURATION_MS}ms ease-in-out`,
                zIndex: 1,
              };
              return next;
            });

            // Sync browser theme-color meta with the arriving artwork
            const meta = document.querySelector('meta[name="theme-color"]');
            if (meta) meta.setAttribute('content', targetArtwork.themeColor);
            document.documentElement.style.backgroundColor = targetArtwork.themeColor;
            document.body.style.backgroundColor = targetArtwork.themeColor;

            // Rule 3: Only clear the old layer after the 450ms fade completes
            transitionTimerRef.current = window.setTimeout(() => {
              transitionTimerRef.current = null;
              if (switchRunIdRef.current !== runId) return;

              syncTransformImmediate(decoded.naturalWidth, decoded.naturalHeight);
              setActiveSlot(targetSlot);
              setIncomingSlot(null);
              setActiveBgLayer(targetBgSlot);

              if (hasCurrentImage) {
                setSlots((prev) => {
                  const next: [SlotContent, SlotContent] = [{ ...prev[0] }, { ...prev[1] }];
                  next[currentActiveSlot] = {
                    ...next[currentActiveSlot],
                    artwork: null,
                  };
                  return next;
                });
                setSlotVisuals((prev) => {
                  const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
                  next[currentActiveSlot] = {
                    opacity: 0,
                    transition: 'none',
                    zIndex: 3,
                    filter: 'brightness(1)',
                    frozenTransform: null,
                  };
                  next[targetSlot] = {
                    opacity: 1,
                    transition: 'none',
                    zIndex: 5,
                    filter: 'brightness(1)',
                    frozenTransform: null,
                  };
                  return next;
                });
              } else {
                setSlotVisuals((prev) => {
                  const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
                  next[targetSlot] = {
                    opacity: 1,
                    transition: 'none',
                    zIndex: 5,
                    filter: 'brightness(1)',
                    frozenTransform: null,
                  };
                  return next;
                });
              }

              setBgLayers((prev) => {
                const next: [BgLayerState, BgLayerState] = [{ ...prev[0] }, { ...prev[1] }];
                const oldBg = otherSlot(targetBgSlot);
                next[oldBg] = { ...next[oldBg], opacity: 0, transition: 'none', zIndex: 0 };
                next[targetBgSlot] = { ...next[targetBgSlot], opacity: 1, transition: 'none', zIndex: 1 };
                return next;
              });

              setSwitchPhase('idle');
              preloadNeighbors(targetHistory);
            }, CROSSFADE_DURATION_MS + 20);
          });
        });
      } catch {
        if (switchRunIdRef.current !== runId) return;
        // Loader Rule 6: Stop loader immediately, restore old image brightness, retain old image & show retry
        clearSwitchTimers();
        loaderShownAtRef.current = 0;
        setLoaderVisible(false);
        setIncomingSlot(null);
        if (hasCurrentImage) {
          setSlotVisuals((prev) => {
            const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
            next[currentActiveSlot] = {
              ...next[currentActiveSlot],
              opacity: 1,
              filter: 'brightness(1)',
              transition: 'filter 200ms ease-out',
            };
            return next;
          });
        }
        setFailedSwitch({ artwork: targetArtwork, targetHistory });
        setSwitchPhase('idle');
      }
    },
    [
      clearSwitchTimers,
      frameRef,
      getCommittedExportState,
      getSlotImgEl,
      preloadNeighbors,
      syncTransformImmediate,
    ],
  );

  // Kick off initial artwork decode & fade-in once mounted
  useEffect(() => {
    if (initialStartedRef.current) return;
    initialStartedRef.current = true;
    const firstId = historyRef.current.history[0];
    const firstArt = firstId ? ARTWORK_BY_ID.get(firstId) ?? null : null;
    if (firstArt) {
      void performSwitch(firstArt, historyRef.current);
    }
  }, [performSwitch]);

  // Cleanup all timers & cancel pending switches on unmount
  useEffect(() => {
    return () => {
      switchRunIdRef.current += 1;
      clearSwitchTimers();
      if (maxHintTimerRef.current !== null) {
        window.clearTimeout(maxHintTimerRef.current);
      }
      if (exportLoaderTimerRef.current !== null) {
        window.clearTimeout(exportLoaderTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearSwitchTimers]);

  // Dynamically re-measure scrim brightness when user pans/zooms or toggles label
  useEffect(() => {
    if (
      switchPhase !== 'idle' ||
      !displayedArtwork ||
      isInteracting ||
      !showLabel
    ) {
      return;
    }
    const imgEl = getSlotImgEl(activeSlot);
    if (!imgEl || !imgEl.complete || imgEl.naturalWidth <= 0) return;

    const rafId = window.requestAnimationFrame(() => {
      const el = getSlotImgEl(activeSlotRef.current);
      if (!el) return;
      const { metrics, state } = getCommittedExportState();
      const nextAlpha = measureScrimAlpha(el, metrics, state);
      setSlots((prev) => {
        const cur = prev[activeSlotRef.current];
        if (!cur.artwork || Math.abs(cur.scrimPeakAlpha - nextAlpha) < 0.008) {
          return prev;
        }
        const next: [SlotContent, SlotContent] = [{ ...prev[0] }, { ...prev[1] }];
        next[activeSlotRef.current] = { ...cur, scrimPeakAlpha: nextAlpha };
        return next;
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    activeSlot,
    displayedArtwork,
    getCommittedExportState,
    getSlotImgEl,
    isInteracting,
    showLabel,
    switchPhase,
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

  const goPrev = useCallback(() => {
    if (exportStageRef.current !== 'idle') return;
    if (switchPhaseRef.current === 'transitioning') return;
    const current = historyRef.current;
    if (current.position === 0) return;
    const nextPos = current.position - 1;
    const targetId = current.history[nextPos];
    const targetArt = targetId ? ARTWORK_BY_ID.get(targetId) : null;
    if (!targetArt) return;
    void performSwitch(targetArt, { ...current, position: nextPos });
  }, [performSwitch]);

  const goNext = useCallback(() => {
    if (exportStageRef.current !== 'idle') return;
    if (switchPhaseRef.current === 'transitioning') return;
    const current = historyRef.current;
    if (current.position < current.history.length - 1) {
      const nextPos = current.position + 1;
      const targetId = current.history[nextPos];
      const targetArt = targetId ? ARTWORK_BY_ID.get(targetId) : null;
      if (!targetArt) return;
      void performSwitch(targetArt, { ...current, position: nextPos });
      return;
    }
    const nextId = deckRef.current?.draw() ?? null;
    if (!nextId) return;
    const targetArt = ARTWORK_BY_ID.get(nextId);
    if (!targetArt) return;
    void performSwitch(targetArt, {
      history: [...current.history, nextId],
      position: current.history.length,
    });
  }, [performSwitch]);

  const goToFirst = useCallback(() => {
    if (exportStageRef.current !== 'idle') return;
    if (switchPhaseRef.current === 'transitioning') return;
    const current = historyRef.current;
    if (current.position === 0) return;
    const targetId = current.history[0];
    const targetArt = targetId ? ARTWORK_BY_ID.get(targetId) : null;
    if (!targetArt) return;
    void performSwitch(targetArt, { ...current, position: 0 });
  }, [performSwitch]);

  const handleRetryFailed = useCallback(() => {
    if (!failedSwitch || switchPhaseRef.current === 'transitioning') return;
    void performSwitch(failedSwitch.artwork, failedSwitch.targetHistory);
  }, [failedSwitch, performSwitch]);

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
    const activeSlotIdx = activeSlotRef.current;
    const activeImgEl = getSlotImgEl(activeSlotIdx);
    const activeContent = slotsRef.current[activeSlotIdx];
    if (
      exportStageRef.current !== 'idle' ||
      switchPhaseRef.current === 'transitioning' ||
      !activeContent.artwork ||
      !activeImgEl ||
      !frameRef.current ||
      activeContent.naturalWidth <= 0
    ) {
      return;
    }

    // If a next/prev image is still downloading in the background, cancel it cleanly
    // and export the currently displayed painting immediately (zero button flicker).
    if (switchPhaseRef.current === 'loading') {
      switchRunIdRef.current += 1;
      clearSwitchTimers();
      loaderShownAtRef.current = 0;
      setLoaderVisible(false);
      setSwitchPhase('idle');
      setSlotVisuals((prev) => {
        const next: typeof prev = [{ ...prev[0] }, { ...prev[1] }];
        next[activeSlotIdx] = {
          ...next[activeSlotIdx],
          opacity: 1,
          filter: 'brightness(1)',
          transition: 'filter 200ms ease-out',
        };
        return next;
      });
    }

    const artwork = activeContent.artwork;
    const runId = ++exportRunIdRef.current;
    const fromRect = frameRef.current.getBoundingClientRect();
    const { metrics, state } = getCommittedExportState();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const currentScrimAlpha = showLabel
      ? measureScrimAlpha(activeImgEl, metrics, state)
      : DEFAULT_SCRIM_PEAK_ALPHA;

    // Immediately launch FLIP transition + fade home chrome (200ms) while generating in parallel
    setExportSession({
      artwork,
      crop: {
        fromRect,
        naturalWidth: activeContent.naturalWidth,
        naturalHeight: activeContent.naturalHeight,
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
        await ensureLabelFontsLoaded(artwork);
      }

      if (exportRunIdRef.current !== runId) return;

      const currentImg = getSlotImgEl(activeSlotRef.current);
      if (!currentImg) {
        handleExportFailure('画作未就绪，请重试');
        return;
      }

      const result = exportWallpaperDataUrl(
        currentImg,
        metrics,
        state,
        showLabel
          ? (ctx, w, h) =>
              renderExhibitionLabel(ctx, artwork, w, h, currentScrimAlpha)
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
  const hideHomeChrome = exportStage === 'entering' || exportStage === 'open';
  const disableHomeInteractions = exportStage !== 'idle';
  const isTransitioning = switchPhase === 'transitioning';
  const isInitialError = !displayedArtwork && failedSwitch !== null;
  const canGenerate =
    displayedArtwork !== null && displayedSlot.naturalWidth > 0;

  const renderArtworkSlot = (slotIdx: SlotIndex) => {
    const content = slots[slotIdx];
    const visual = slotVisuals[slotIdx];
    const isActiveLive =
      slotIdx === activeSlot &&
      switchPhase !== 'transitioning' &&
      visual.frozenTransform === null;
    const tx = isActiveLive ? transform : visual.frozenTransform;
    const hasDims = content.naturalWidth > 0 && content.naturalHeight > 0;
    const imgRefProp = slotIdx === 0 ? slot0ImgRef : slot1ImgRef;

    const shouldNudgeThisSlot =
      isNudging && isActiveLive && content.artwork !== null;

    return (
      <div
        aria-hidden={slotIdx !== activeSlot && slotIdx !== incomingSlot}
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          zIndex: visual.zIndex,
          opacity: visual.opacity,
          transition: visual.transition,
          willChange: 'opacity',
        }}
      >
        <div
          className={`pointer-events-none absolute inset-0 ${
            shouldNudgeThisSlot ? 'canvas-nudge-once' : ''
          }`}
        >
          <img
            ref={imgRefProp}
            src={content.src || undefined}
            alt={
              slotIdx === activeSlot && content.artwork
                ? `${content.artwork.titleZh} — ${content.artwork.artist}, ${content.artwork.year}`
                : ''
            }
            crossOrigin="anonymous"
            referrerPolicy="no-referrer"
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute top-1/2 left-1/2 max-w-none max-h-none select-none will-change-transform"
            style={{
              width: hasDims ? `${content.naturalWidth}px` : undefined,
              height: hasDims ? `${content.naturalHeight}px` : undefined,
              transform: tx
                ? `translate3d(calc(-50% + ${tx.x}px), calc(-50% + ${tx.y}px), 0) scale(${tx.scale})`
                : 'translate3d(-50%, -50%, 0) scale(1)',
              transformOrigin: 'center center',
              filter: visual.filter,
              transition: isActiveLive
                ? visual.transition
                : visual.transition.includes('transform')
                  ? `transform ${CROSSFADE_DURATION_MS}ms ease-in-out, filter 200ms ease-out`
                  : 'filter 200ms ease-out',
            }}
          />
        </div>
      </div>
    );
  };

  const renderLabelSlot = (slotIdx: SlotIndex) => {
    const content = slots[slotIdx];
    const visual = slotVisuals[slotIdx];
    const isOutgoingLabel =
      switchPhase === 'transitioning' &&
      incomingSlot !== null &&
      slotIdx !== incomingSlot;
    const isLabelFading =
      isOutgoingLabel || visual.transition.includes('opacity');
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          zIndex: visual.zIndex + 2,
          opacity: isOutgoingLabel ? 0 : visual.opacity,
          transition: isLabelFading
            ? `opacity ${CROSSFADE_DURATION_MS}ms ease-in-out`
            : 'none',
        }}
      >
        {content.artwork && (
          <ExhibitionLabelCanvas
            artwork={content.artwork}
            visible={showLabel}
            scrimPeakAlpha={content.scrimPeakAlpha}
          />
        )}
      </div>
    );
  };

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-[#F5F2EC]"
      style={{
        backgroundColor: activeThemeColor,
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Dual-layer full-bleed background so themeColor + CSS radial gradient crossfade synchronously */}
      {bgLayers.map((layer, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            zIndex: layer.zIndex,
            opacity: layer.opacity,
            transition: layer.transition,
            backgroundColor: layer.color,
            backgroundImage: VIGNETTE_GRADIENT,
            willChange: 'opacity',
          }}
        />
      ))}

      {/* Minimal Top Bar: BrandLogo stays visible even on wallpaper save preview */}
      <header
        className={`relative flex h-13 shrink-0 items-center justify-between gap-3 px-4 sm:h-14 sm:px-7 ${
          isExportOverlayOpen ? 'z-[60] pointer-events-none' : 'z-20'
        }`}
      >
        <button
          type="button"
          onClick={goToFirst}
          disabled={disableHomeInteractions || isTransitioning}
          aria-label="回到第一幅作品"
          className="flex shrink-0 items-center transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 disabled:hover:opacity-100"
        >
          <BrandLogo className="h-[14px] w-auto sm:h-[19px]" />
        </button>

        {/* Editorial single-dot micro-switches */}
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
            disabled={historyState.position === 0 || disableHomeInteractions || isTransitioning}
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

        {/* Center Mock Phone Preview Frame (exact 9:19.5 aspect ratio, dark placeholder on first open) */}
        <div className="relative flex h-full min-h-0 flex-1 items-center justify-center py-1">
          <div
            ref={frameRef}
            className={`studio-canvas relative aspect-[9/19.5] w-[min(100%,calc(min(77dvh,800px)*9/19.5))] max-h-full overflow-hidden rounded-[26px] bg-[#141518] shadow-[0_30px_90px_-24px_rgba(0,0,0,0.62)] ring-1 ring-white/14 sm:rounded-[30px] ${
              isExportOverlayOpen ? 'opacity-0' : 'opacity-100'
            } ${
              isEndCard || disableHomeInteractions || isTransitioning
                ? ''
                : isInteracting
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
            }`}
            {...(!isEndCard && !disableHomeInteractions && switchPhase === 'idle'
              ? handlers
              : {})}
          >
            {isEndCard ? (
              <EndCard
                totalCount={ARTWORKS.length}
                onRestart={goToFirst}
                onOpenRequest={() => setShowArtistModal(true)}
              />
            ) : (
              <>
                {/* Permanent double-buffered artwork layers (no dynamic key remounts) */}
                {renderArtworkSlot(0)}
                {renderArtworkSlot(1)}

                {/* Synced 1:1 exhibition label layers (crossfade cleanly without scaling) */}
                {renderLabelSlot(0)}
                {renderLabelSlot(1)}

                {/* 3-ring loading indicator (300ms delay, 200ms fade, 600ms min duration) */}
                <ArtzooomLoader visible={loaderVisible} />

                {/* Initial open error on dark placeholder */}
                {isInitialError && !loaderVisible && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3.5 px-6 text-center">
                    <p className="text-[13px] tracking-[0.06em] text-[#F2EBDD]/82">
                      该画作暂未加载成功
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryFailed}
                      className="hairline-capsule-subtle inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 text-[11px] tracking-[0.1em] active:scale-[0.97]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden="true" />
                      <span>重新加载</span>
                    </button>
                  </div>
                )}

                {/* Pure HTML Lockscreen Time Overlay (preview only, never exported) */}
                <LockScreenOverlay
                  showTime={showTime && !disableHomeInteractions && displayedArtwork !== null}
                  showLabel={showLabel && displayedArtwork !== null}
                  showMaxHint={showMaxHint && !disableHomeInteractions}
                />
              </>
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
            disabled={isEndCard || disableHomeInteractions || isTransitioning}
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

      {/* Bottom Controls: First-time gesture hint + Hairline Capsule Export Action */}
      <footer
        className={`relative z-20 flex shrink-0 flex-col items-center justify-center gap-2 px-5 pt-2 pb-6 transition-opacity duration-200 ease-out sm:pb-8 ${
          hideHomeChrome ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <p
          aria-hidden={hasInteracted || !displayedArtwork || Boolean(failedSwitch)}
          className={`no-touch-callout pointer-events-none h-[16px] text-center text-[11px] font-normal tracking-[0.1em] text-[#F2EBDD]/52 transition-opacity duration-350 ease-out ${
            !hasInteracted && displayedArtwork !== null && !failedSwitch
              ? 'opacity-100'
              : 'opacity-0'
          }`}
        >
          {isMobileHint ? '双指缩放 / 拖动调整构图' : '拖动移动，滚轮缩放'}
        </p>
        <div className="flex h-[40px] items-center justify-center">
          {!isEndCard && (
            <button
              type="button"
              onClick={handleGenerateWallpaper}
              disabled={!canGenerate || disableHomeInteractions}
              className="hairline-capsule inline-flex min-h-[38px] items-center justify-center rounded-full px-8 py-2 text-[12px] font-normal tracking-[0.18em] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap"
            >
              生成壁纸
            </button>
          )}
        </div>
      </footer>

      {/* Switch load-failure retry banner (retains previous artwork cleanly) */}
      {failedSwitch && displayedArtwork !== null && !isExportOverlayOpen && (
        <div
          role="alert"
          className="fixed bottom-20 left-1/2 z-[45] flex -translate-x-1/2 items-center gap-3 rounded-full border border-[#F2EBDD]/24 bg-[#141518]/92 px-4 py-1.5 text-[11px] tracking-[0.06em] text-[#F2EBDD]/88 whitespace-nowrap animate-gallery-in sm:bottom-22"
        >
          <span>《{failedSwitch.artwork.titleZh}》加载失败</span>
          <button
            type="button"
            onClick={handleRetryFailed}
            className="inline-flex items-center gap-1 border-b border-[#F2EBDD]/46 text-[#F2EBDD] transition-opacity hover:opacity-80"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            <span>重试</span>
          </button>
        </div>
      )}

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
