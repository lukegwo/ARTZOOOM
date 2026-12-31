export const DECK_STORAGE_KEY = 'artzooom_deck_v1';

export interface DeckState {
  /** Unseen artwork IDs in shuffled order */
  queue: string[];
  /** All artwork IDs already incorporated into the deck */
  known: string[];
  /** Most recently viewed artwork IDs (capped at max(1, floor(total / 4))) */
  recent: string[];
}

export interface DeckController {
  draw: () => string | null;
  peekQueue: (count: number) => string[];
}

function emptyState(): DeckState {
  return { queue: [], known: [], recent: [] };
}

/** Fisher-Yates (Knuth) unbiased shuffle returning a new array. */
export function shuffleFisherYates<T>(items: readonly T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function getMaxRecent(total: number): number {
  return Math.max(1, Math.floor(total / 4));
}

function toStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  if (!value.every((item) => typeof item === 'string')) return null;
  return value.slice();
}

function loadDeckState(): DeckState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return emptyState();
    }
    const raw = window.localStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyState();
    const record = parsed as Record<string, unknown>;
    const queue = toStringArray(record.queue);
    const known = toStringArray(record.known);
    const recent = toStringArray(record.recent);
    if (!queue || !known || !recent) return emptyState();
    return { queue, known, recent };
  } catch {
    return emptyState();
  }
}

function saveDeckState(state: DeckState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully run in memory only when localStorage is unavailable or full.
  }
}

function dedupe(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * Reconcile persisted deck state with current catalog IDs:
 * 1. Remove delisted IDs from queue and recent (and deduplicate).
 * 2. Insert any ID not in known into a random position inside queue.
 * 3. Update known to the current catalog IDs.
 * 4. Trim recent to max(1, floor(total / 4)).
 */
function reconcileDeck(rawState: DeckState, allIds: readonly string[]): DeckState {
  const validSet = new Set(allIds);
  const knownSet = new Set(rawState.known);

  const queue = dedupe(rawState.queue.filter((id) => validSet.has(id)));
  const queueSet = new Set(queue);
  const recentRaw = dedupe(rawState.recent.filter((id) => validSet.has(id)));

  for (const id of allIds) {
    if (!knownSet.has(id) && !queueSet.has(id)) {
      const insertAt = Math.floor(Math.random() * (queue.length + 1));
      queue.splice(insertAt, 0, id);
      queueSet.add(id);
    }
  }

  const maxRecent = getMaxRecent(allIds.length);
  const recent = recentRaw.length > maxRecent ? recentRaw.slice(-maxRecent) : recentRaw;

  return {
    queue,
    known: allIds.slice(),
    recent,
  };
}

/**
 * Single-pass refill: when queue has fewer than 3 cards, gather every artwork
 * not currently in queue. Shuffle those NOT in recent first, then shuffle those
 * IN recent after them, and append to the tail of queue.
 *
 * Uses a single `if` (never a `while` loop) so tiny catalogs (0, 1, 2 items)
 * never hang or error.
 */
function refillIfNeeded(state: DeckState, allIds: readonly string[]): DeckState {
  if (allIds.length === 0 || state.queue.length >= 3) {
    return state;
  }

  const queueSet = new Set(state.queue);
  const recentSet = new Set(state.recent);

  const fresh: string[] = [];
  const recentlySeen: string[] = [];

  for (const id of allIds) {
    if (queueSet.has(id)) continue;
    if (recentSet.has(id)) {
      recentlySeen.push(id);
    } else {
      fresh.push(id);
    }
  }

  if (fresh.length === 0 && recentlySeen.length === 0) {
    return state;
  }

  return {
    queue: [
      ...state.queue,
      ...shuffleFisherYates(fresh),
      ...shuffleFisherYates(recentlySeen),
    ],
    known: state.known,
    recent: state.recent,
  };
}

/**
 * Create a persistent non-repeating shuffled deck controller backed by
 * localStorage (with full in-memory fallback if storage is unavailable).
 */
export function createArtworkDeck(allIds: readonly string[]): DeckController {
  const uniqueIds = dedupe(allIds);
  let state = refillIfNeeded(reconcileDeck(loadDeckState(), uniqueIds), uniqueIds);
  saveDeckState(state);

  const draw = (): string | null => {
    if (uniqueIds.length === 0) return null;

    state = refillIfNeeded(state, uniqueIds);
    const [nextId, ...remaining] = state.queue;
    if (!nextId) {
      // Fallback for extreme edge case (e.g., empty catalog race)
      return uniqueIds[0] ?? null;
    }

    const maxRecent = getMaxRecent(uniqueIds.length);
    const updatedRecent = [...state.recent.filter((id) => id !== nextId), nextId];
    const trimmedRecent =
      updatedRecent.length > maxRecent ? updatedRecent.slice(-maxRecent) : updatedRecent;

    state = refillIfNeeded(
      {
        queue: remaining,
        known: uniqueIds.slice(),
        recent: trimmedRecent,
      },
      uniqueIds,
    );

    saveDeckState(state);
    return nextId;
  };

  const peekQueue = (count: number): string[] => {
    if (count <= 0) return [];
    return state.queue.slice(0, count);
  };

  return { draw, peekQueue };
}
