export interface DecodedImageEntry {
  url: string;
  img: HTMLImageElement;
  naturalWidth: number;
  naturalHeight: number;
}

const MAX_CACHE_SIZE = 16;

// Bounded LRU cache holding already-decoded HTMLImageElement instances in memory
const decodedCache = new Map<string, DecodedImageEntry>();
const inFlightLoads = new Map<string, Promise<DecodedImageEntry>>();

function touchCache(url: string, entry: DecodedImageEntry): void {
  if (decodedCache.has(url)) {
    decodedCache.delete(url);
  }
  decodedCache.set(url, entry);
  while (decodedCache.size > MAX_CACHE_SIZE) {
    const oldestKey = decodedCache.keys().next().value;
    if (oldestKey === undefined || oldestKey === url) break;
    decodedCache.delete(oldestKey);
  }
}

export function getDecodedImage(url: string): DecodedImageEntry | null {
  const entry = decodedCache.get(url);
  if (!entry) return null;
  if (!entry.img.complete || entry.img.naturalWidth <= 0) {
    decodedCache.delete(url);
    return null;
  }
  // Refresh LRU recency
  touchCache(url, entry);
  return entry;
}

function waitForImageLoad(img: HTMLImageElement): Promise<void> {
  if (img.complete && img.naturalWidth > 0) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
    };
    const onLoad = () => {
      cleanup();
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve();
      } else {
        reject(new Error('Image loaded with zero dimensions'));
      }
    };
    const onError = () => {
      cleanup();
      reject(new Error('Image failed to load'));
    };
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
  });
}

export async function decodeDomImageElement(img: HTMLImageElement): Promise<void> {
  await waitForImageLoad(img);
  if (typeof img.decode === 'function') {
    try {
      await img.decode();
    } catch {
      // Fallback: if browser rejects decode() on an already-complete valid image, proceed cleanly
      if (!img.complete || img.naturalWidth <= 0) {
        throw new Error('Image decode failed');
      }
    }
  }
}

export function loadAndDecodeImage(url: string): Promise<DecodedImageEntry> {
  const cached = getDecodedImage(url);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightLoads.get(url);
  if (existing) return existing;

  const promise = (async () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.src = url;

    await decodeDomImageElement(img);

    const entry: DecodedImageEntry = {
      url,
      img,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
    };
    touchCache(url, entry);
    return entry;
  })().finally(() => {
    inFlightLoads.delete(url);
  });

  inFlightLoads.set(url, promise);
  return promise;
}

// Gentle sequential preload queue so neighboring works warm memory without burst-triggering CDN 429s
let preloadGeneration = 0;

export function preloadAndDecodeNeighborhood(urls: string[]): void {
  const uniqueUrls = Array.from(
    new Set(urls.filter((u) => u && !getDecodedImage(u))),
  );
  if (uniqueUrls.length === 0) return;

  const gen = ++preloadGeneration;

  void (async () => {
    for (const url of uniqueUrls) {
      if (gen !== preloadGeneration) return;
      if (getDecodedImage(url)) continue;
      try {
        await loadAndDecodeImage(url);
      } catch {
        // Silent background preload failure is handled on explicit navigation
      }
    }
  })();
}
