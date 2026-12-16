"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { onIntro } from "@/lib/intro";
import { prefersReducedMotion } from "@/lib/motion";
import { SEED_KEYS } from "@/lib/typeahead/seed-keys";
import {
  createSim,
  flushQueue,
  normaliseKey,
  request,
  submitSearch,
  toggleNode,
  type Rebalance,
  type RequestResult,
  type SimState,
} from "@/lib/typeahead/simulation";
import { DEMO_SCRIPT, DEMO_START_MS } from "./demo-script";
import { createRingPainter, type RingPainter } from "./ring-painter";

const TRAFFIC_MS = 170; // gap between background requests
const IDLE_STATUS = "Type a search, or take down a cache node.";
const FLUSH_MS = 3500; // how long the batch writer collects searches

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function describeRead({ key, nodeId, isHit }: RequestResult): string {
  if (!nodeId) return `“${key}”: no cache nodes left, so it reads from Postgres`;
  return isHit ? `“${key}” hashes to ${nodeId}: cache hit` : `“${key}” hashes to ${nodeId}: miss, filled from Postgres`;
}

function describeToggle(state: SimState, nodeId: string): string {
  if (!state.alive.length) return "Every cache node is down. Postgres takes all the traffic.";
  return state.alive.includes(nodeId) ? `${nodeId} is back, empty. Its keys return and refill.` : `${nodeId} is down. Its keys move to the nodes that are left.`;
}

// Owns the simulation, the canvas and the self-running demo. The demo hands
// over for good at the visitor's first action; pausing also stops the traffic.
export function useRingDemo(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const [sim, setSim] = useState<SimState>(() => createSim(SEED_KEYS));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(IDLE_STATUS);
  const [announcement, setAnnouncement] = useState({ id: 0, text: "" });
  const [rebalance, setRebalance] = useState<Rebalance | null>(null);
  const [isOnScreen, setIsOnScreen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDemo, setIsDemo] = useState(true);

  const simRef = useRef(sim);
  const painterRef = useRef<RingPainter | null>(null);
  const isDemoRef = useRef(true);
  const scriptRef = useRef({ index: 0, typed: "" }); // where to resume after a pause

  const takeOver = useCallback(() => {
    isDemoRef.current = false;
    setIsDemo(false);
  }, []);

  // A new id each time, so repeating an action is announced again.
  const announce = useCallback((text: string) => setAnnouncement(({ id }) => ({ id: id + 1, text })), []);

  const commit = useCallback((next: SimState) => {
    simRef.current = next;
    painterRef.current?.sync(next);
    setSim(next);
  }, []);

  const read = useCallback(
    (key: string) => {
      const { state, result } = request(simRef.current, key);
      commit(state);
      painterRef.current?.pulse(result);
      return result;
    },
    [commit],
  );

  const type = useCallback(
    (text: string) => {
      setQuery(text);
      const key = normaliseKey(text);
      painterRef.current?.highlight(key);
      setStatus(key ? describeRead(read(key)) : IDLE_STATUS);
    },
    [read],
  );

  const toggle = useCallback(
    (nodeId: string) => {
      const next = toggleNode(simRef.current, nodeId);
      commit(next.state);
      setRebalance(next.rebalance);
      const message = describeToggle(next.state, nodeId);
      setStatus(message);
      return message;
    },
    [commit],
  );

  const search = useCallback(
    (text: string) => {
      const next = submitSearch(simRef.current, text);
      if (next === simRef.current) return "";
      commit(next);
      const message = `“${normaliseKey(text)}” is queued in Kafka`;
      setStatus(message);
      return message;
    },
    [commit],
  );

  // Canvas lifecycle.
  useEffect(() => {
    const canvas = canvasRef.current;
    const painter = canvas && createRingPainter(canvas, !prefersReducedMotion());
    if (!painter) return;
    painterRef.current = painter;
    painter.sync(simRef.current);
    const resizing = new ResizeObserver(painter.resize);
    resizing.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => setIsOnScreen(entry?.isIntersecting ?? false), { threshold: 0.2 });
    visibility.observe(canvas);
    const cancelIntro = onIntro(painter.reveal);
    return () => {
      cancelIntro();
      visibility.disconnect();
      resizing.disconnect();
      painter.destroy();
      painterRef.current = null;
    };
  }, [canvasRef]);

  // Background traffic, which is what refills the cache after an outage.
  useEffect(() => {
    if (!isOnScreen || isPaused || prefersReducedMotion()) return;
    const timer = setInterval(() => {
      if (document.hidden || document.documentElement.dataset.intro !== "done") return;
      read(SEED_KEYS[Math.floor(Math.random() * SEED_KEYS.length)]);
    }, TRAFFIC_MS);
    return () => clearInterval(timer);
  }, [isOnScreen, isPaused, read]);

  // The batch writer: one write for everything queued since the first search.
  const hasQueue = sim.queue.length > 0;
  useEffect(() => {
    if (!hasQueue) return;
    const timer = setTimeout(() => {
      const { state, batch } = flushQueue(simRef.current);
      commit(state);
      painterRef.current?.pulseWrite();
      const cleared = batch.invalidated ? `, ${plural(batch.invalidated, "stale cache entry", "stale cache entries")} cleared` : "";
      const message = `Batch writer: ${plural(batch.searches, "search", "searches")} in one upsert${cleared}`;
      setStatus(message);
      if (!isDemoRef.current) announce(message);
    }, FLUSH_MS);
    return () => clearTimeout(timer);
  }, [hasQueue, commit, announce]);

  // The self-running demo.
  useEffect(() => {
    if (!isDemo || !isOnScreen || isPaused || prefersReducedMotion()) return;
    let timer: ReturnType<typeof setTimeout>;
    const run = () => {
      const { index, typed } = scriptRef.current;
      const { step, wait } = DEMO_SCRIPT[index];
      scriptRef.current = { index: (index + 1) % DEMO_SCRIPT.length, typed: step.kind === "type" ? step.text : typed };
      if (step.kind === "type") {
        type(step.text);
      } else if (step.kind === "search") search(typed);
      else if (simRef.current.alive.includes(step.nodeId) === (step.kind === "kill")) toggle(step.nodeId);
      timer = setTimeout(run, wait);
    };
    const cancelIntro = onIntro(() => {
      timer = setTimeout(run, DEMO_START_MS);
    });
    return () => {
      cancelIntro();
      clearTimeout(timer);
    };
  }, [isDemo, isOnScreen, isPaused, type, toggle, search]);

  return {
    sim,
    query,
    status,
    announcement,
    rebalance,
    isPaused,
    togglePaused: () => setIsPaused((paused) => !paused),
    takeOver,
    // A visitor's own actions end the demo. Outages and searches are announced to
    // screen readers; keystrokes aren't, as they would talk over the typing.
    onType: (text: string) => {
      takeOver();
      type(text);
    },
    onToggle: (nodeId: string) => {
      takeOver();
      announce(toggle(nodeId));
    },
    onSearch: (text: string) => {
      takeOver();
      announce(search(text));
    },
  };
}
