import { createRing, moduloOwner, ownerOf, type HashRing } from "./hash-ring";

export const NODE_IDS = ["Redis-A", "Redis-B", "Redis-C"] as const;
export type NodeId = (typeof NODE_IDS)[number];

const HIT_WINDOW = 40; // requests the hit rate is averaged over
const MAX_TYPED_KEYS = 24; // prefixes a visitor adds before the oldest drops off

// Every step returns a new state. A key is "warm" when its current owner has it
// cached; copies left behind on a previous owner are not modelled.
export interface SimState {
  readonly alive: readonly string[];
  readonly ring: HashRing;
  readonly seedKeys: readonly string[];
  readonly typedKeys: readonly string[];
  readonly warm: ReadonlySet<string>;
  readonly recentHits: readonly boolean[];
  readonly queue: readonly string[];
  readonly addedCounts: Readonly<Record<string, number>>;
}

export interface RequestResult {
  readonly key: string;
  readonly nodeId: string | null;
  readonly isHit: boolean;
}

export interface Rebalance {
  readonly moved: number;
  readonly total: number;
  readonly movedByModulo: number;
}

export interface BatchResult {
  readonly searches: number;
  readonly rows: number;
  readonly invalidated: number;
}

export const normaliseKey = (text: string): string => text.trim().toLowerCase();

export const allKeys = (state: SimState): readonly string[] => [...state.seedKeys, ...state.typedKeys];

export function createSim(seedKeys: readonly string[]): SimState {
  return {
    alive: NODE_IDS,
    ring: createRing(NODE_IDS),
    seedKeys,
    typedKeys: [],
    warm: new Set(seedKeys),
    recentHits: [],
    queue: [],
    addedCounts: {},
  };
}

// Cache-aside read: hash to a node, return on a hit, otherwise read Postgres and
// fill the cache. With no node left every read goes to Postgres.
export function request(state: SimState, rawKey: string): { readonly state: SimState; readonly result: RequestResult } {
  const key = normaliseKey(rawKey);
  const nodeId = ownerOf(state.ring, key);
  const isHit = nodeId !== null && state.warm.has(key);
  const isTracked = state.seedKeys.includes(key) || state.typedKeys.includes(key);
  return {
    state: {
      ...state,
      typedKeys: isTracked ? state.typedKeys : [...state.typedKeys, key].slice(-MAX_TYPED_KEYS),
      warm: isHit || nodeId === null ? state.warm : new Set([...state.warm, key]),
      recentHits: [...state.recentHits, isHit].slice(-HIT_WINDOW),
    },
    result: { key, nodeId, isHit },
  };
}

// Null until there is something to measure.
export function hitRate(state: SimState): number | null {
  if (!state.recentHits.length) return null;
  return state.recentHits.filter(Boolean).length / state.recentHits.length;
}

export function keysPerNode(state: SimState): Readonly<Record<string, number>> {
  const owners = allKeys(state).map((key) => ownerOf(state.ring, key));
  return Object.fromEntries(NODE_IDS.map((id) => [id, owners.filter((owner) => owner === id).length]));
}

// Takes a node down or brings it back (empty). Keys that change owner go cold.
export function toggleNode(state: SimState, nodeId: string): { readonly state: SimState; readonly rebalance: Rebalance } {
  const alive = NODE_IDS.filter((id) => (id === nodeId ? !state.alive.includes(id) : state.alive.includes(id)));
  const ring = createRing(alive);
  const keys = allKeys(state);
  const moved = new Set(keys.filter((key) => ownerOf(state.ring, key) !== ownerOf(ring, key)));
  return {
    state: { ...state, alive, ring, warm: new Set([...state.warm].filter((key) => !moved.has(key))) },
    rebalance: {
      moved: moved.size,
      total: keys.length,
      movedByModulo: keys.filter((key) => moduloOwner(state.alive, key) !== moduloOwner(alive, key)).length,
    },
  };
}

// POST /search only queues an event; the batch writer does the database work.
export function submitSearch(state: SimState, rawQuery: string): SimState {
  const query = normaliseKey(rawQuery);
  return query ? { ...state, queue: [...state.queue, query] } : state;
}

// One multi-row upsert for the whole queue, then every prefix of every written
// query is invalidated because its cached suggestions are now stale.
export function flushQueue(state: SimState): { readonly state: SimState; readonly batch: BatchResult } {
  const rows = new Set(state.queue);
  const prefixes = new Set([...rows].flatMap((query) => Array.from(query, (_, i) => query.slice(0, i + 1))));
  const addedCounts = state.queue.reduce<Record<string, number>>(
    (counts, query) => ({ ...counts, [query]: (counts[query] ?? 0) + 1 }),
    { ...state.addedCounts },
  );
  return {
    state: { ...state, queue: [], addedCounts, warm: new Set([...state.warm].filter((key) => !prefixes.has(key))) },
    batch: {
      searches: state.queue.length,
      rows: rows.size,
      invalidated: [...state.warm].filter((key) => prefixes.has(key)).length,
    },
  };
}
