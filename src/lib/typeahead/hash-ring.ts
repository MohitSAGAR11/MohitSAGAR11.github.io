// The consistent-hash ring from github.com/MohitSAGAR11/typeahead-system
// (services/src/hashing/ConsistentHashRing.ts), ported to immutable functions.
// Same FNV-1a hash and virtual-node ids, so keys land on the same nodes.

export const VIRTUAL_NODES = 150;
export const HASH_SPACE = 2 ** 32;

const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;

export interface RingEntry {
  readonly nodeId: string;
  readonly position: number;
}

export type HashRing = readonly RingEntry[];

export function hashKey(key: string): number {
  let hash = FNV_OFFSET;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

export function createRing(nodeIds: readonly string[], virtualNodes = VIRTUAL_NODES): HashRing {
  return nodeIds
    .flatMap((nodeId) =>
      Array.from({ length: virtualNodes }, (_, i) => ({ nodeId, position: hashKey(`${nodeId}#${i}`) })),
    )
    .sort((a, b) => a.position - b.position);
}

// The first virtual node clockwise from the key, or null when no node is left.
export function ownerOf(ring: HashRing, key: string): string | null {
  const target = hashKey(key);
  let low = 0;
  let high = ring.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (ring[middle].position < target) low = middle + 1;
    else high = middle;
  }
  return ring[low % ring.length]?.nodeId ?? null;
}

// The naive alternative, kept for comparison: hash % number of nodes.
export function moduloOwner(nodeIds: readonly string[], key: string): string | null {
  return nodeIds[hashKey(key) % nodeIds.length] ?? null;
}
