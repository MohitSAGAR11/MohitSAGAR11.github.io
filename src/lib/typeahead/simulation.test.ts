import { describe, expect, test } from "vitest";
import { SEED_KEYS } from "./seed-keys";
import { createRing, moduloOwner, ownerOf } from "./hash-ring";
import { createSim, flushQueue, hitRate, keysPerNode, NODE_IDS, request, submitSearch, toggleNode } from "./simulation";
import { suggest } from "./suggest";

describe("hash ring", () => {
  const ring = createRing(NODE_IDS);

  test("places 150 virtual nodes per cache node, in order", () => {
    expect(ring).toHaveLength(450);
    expect([...ring].sort((a, b) => a.position - b.position)).toEqual(ring);
  });

  test("assigns keys to the same nodes as typeahead-system", () => {
    // Recorded by running that repo's ring on the same keys.
    expect(["r", "re", "redi", "kafk"].map((key) => ownerOf(ring, key))).toEqual(["Redis-B", "Redis-C", "Redis-B", "Redis-A"]);
  });

  test("has no owner when every node is gone", () => {
    expect(ownerOf([], "react")).toBeNull();
    expect(moduloOwner([], "react")).toBeNull();
  });
});

describe("simulation", () => {
  test("kills a node: only its own keys move, and they go cold", () => {
    const before = createSim(SEED_KEYS);
    const owned = keysPerNode(before)["Redis-B"];

    const { state, rebalance } = toggleNode(before, "Redis-B");

    expect(rebalance.moved).toBe(owned);
    expect(rebalance.moved).toBeLessThan(rebalance.movedByModulo);
    expect(state.warm.size).toBe(SEED_KEYS.length - owned);
    expect(keysPerNode(state)["Redis-B"]).toBe(0);
    expect(before.alive).toEqual(NODE_IDS); // the input is untouched
  });

  test("restores the original owners when the node restarts", () => {
    const before = createSim(SEED_KEYS);
    const restarted = toggleNode(toggleNode(before, "Redis-B").state, "Redis-B").state;
    expect(keysPerNode(restarted)).toEqual(keysPerNode(before));
    expect(restarted.warm.size).toBeLessThan(SEED_KEYS.length);
  });

  test("misses once, then hits", () => {
    const first = request(createSim([]), " React ");
    const second = request(first.state, "react");
    expect(first.result).toEqual({ key: "react", nodeId: "Redis-C", isHit: false });
    expect(second.result.isHit).toBe(true);
    expect(hitRate(second.state)).toBe(0.5);
  });

  test("reads Postgres every time once all nodes are down", () => {
    const dark = NODE_IDS.reduce((state, id) => toggleNode(state, id).state, createSim(SEED_KEYS));
    const again = request(request(dark, SEED_KEYS[0]).state, SEED_KEYS[0]);
    expect(again.result).toEqual({ key: SEED_KEYS[0], nodeId: null, isHit: false });
  });

  test("has no hit rate before the first request", () => {
    expect(hitRate(createSim(SEED_KEYS))).toBeNull();
  });

  test("caps the prefixes a visitor can add", () => {
    const state = Array.from({ length: 60 }, (_, i) => `k${i}`).reduce((s, key) => request(s, key).state, createSim([]));
    expect(state.typedKeys).toHaveLength(24);
  });

  test("batches searches into one row per query and invalidates every prefix", () => {
    const warmed = ["r", "re", "ka"].reduce((s, key) => request(s, key).state, createSim([]));
    const queued = ["redis", "Redis", "react", "  "].reduce(submitSearch, warmed);

    const { state, batch } = flushQueue(queued);

    expect(batch).toEqual({ searches: 3, rows: 2, invalidated: 2 });
    expect(state.addedCounts).toEqual({ redis: 2, react: 1 });
    expect([...state.warm]).toEqual(["ka"]);
    expect(state.queue).toEqual([]);
  });
});

describe("suggest", () => {
  const words = { the: 10, then: 4, there: 6 };

  test("matches the prefix, highest count first", () => {
    expect(suggest(words, {}, "the", 2).map((s) => s.word)).toEqual(["the", "there"]);
  });

  test("counts this session's searches, including new words", () => {
    expect(suggest(words, { then: 5, theta: 1 }, "the", 9).map((s) => s.word)).toEqual(["the", "then", "there", "theta"]);
  });

  test("returns nothing for an empty prefix", () => {
    expect(suggest(words, {}, "", 5)).toEqual([]);
  });
});
