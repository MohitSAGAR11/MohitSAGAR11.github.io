"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { hitRate, keysPerNode, NODE_IDS, normaliseKey } from "@/lib/typeahead/simulation";
import { suggest, type WordCounts } from "@/lib/typeahead/suggest";
import { HUBS, KAFKA, NODE_COLOR, type Point } from "./ring-geometry";
import { useRingDemo } from "./useRingDemo";

const REPO = "https://github.com/MohitSAGAR11/typeahead-system";
const MAX_SUGGESTIONS = 4;
const MAX_QUERY = 24;

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const place = (point: Point) => ({ left: `${point.x * 100}%`, top: `${point.y * 100}%` });

// A working model of my typeahead backend. The canvas shows every cached key
// and the node that owns it; the HTML on top is the part you can operate.
export function RingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputId = useId();
  const demo = useRingDemo(canvasRef);
  const [words, setWords] = useState<WordCounts>({});

  useEffect(() => {
    let isCurrent = true;
    import("@/content/typeahead-words.json")
      .then((file) => {
        if (isCurrent) setWords(file.default);
      })
      .catch(() => {
        // Offline or blocked: the ring still works, it just has no suggestions.
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const { sim, rebalance } = demo;
  const counts = keysPerNode(sim);
  const rate = hitRate(sim);
  // Background traffic re-renders this several times a second; the word list only
  // needs searching when the query or the counts change.
  const suggestions = useMemo(
    () => suggest(words, sim.addedCounts, normaliseKey(demo.query), MAX_SUGGESTIONS),
    [words, sim.addedCounts, demo.query],
  );

  return (
    <div role="group" aria-label="Interactive model of a distributed cache" className="ring-demo @container mx-auto flex w-full flex-col gap-4">
      <div className="relative aspect-square w-full">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full font-mono" />

        <Readout className="top-0 left-0" label="Cache hit rate" value={rate === null ? "–" : `${Math.round(rate * 100)}%`} />
        {rebalance && (
          <>
            <Readout className="bottom-0 left-0" label="Keys moved" value={`${rebalance.moved}/${rebalance.total}`} />
            <Readout className="right-0 bottom-0 text-right" label="hash % n moves" value={`${rebalance.movedByModulo}/${rebalance.total}`} isDim />
          </>
        )}
        <button
          type="button"
          onClick={demo.togglePaused}
          className="absolute top-0 right-0 min-h-11 px-1 label transition-colors duration-200 hover:text-bone motion-reduce:hidden"
        >
          {demo.isPaused ? "Play" : "Pause"}
          <span className="sr-only"> the animation</span>
        </button>

        {NODE_IDS.map((id) => {
          const isAlive = sim.alive.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => demo.onToggle(id)}
              style={{ ...place(HUBS[id]), "--node": NODE_COLOR[id] } as React.CSSProperties}
              className={`ring-hub group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 bg-canvas transition-[border-color,transform] duration-200 active:scale-95 ${
                isAlive ? "border-(--node)" : "border-dashed border-dim"
              }`}
            >
              <span className={`font-mono text-[10px] @lg:text-xs ${isAlive ? "text-(--node)" : "text-muted"}`}>{id}</span>
              <span aria-hidden="true" className={`display text-2xl leading-none @lg:text-4xl ${isAlive ? "text-bone" : "text-dim"}`}>
                {counts[id]}
              </span>
              <span className="sr-only">, {counts[id]} keys. </span>
              <span className="font-mono text-[10px] text-muted underline decoration-dim underline-offset-2 group-hover:text-bone @lg:text-xs">
                {isAlive ? "Kill" : "Restart"}
              </span>
            </button>
          );
        })}
        <Station className="border-line text-bone" at={{ x: 0.5, y: 0.5 }} name="Postgres" />
        <Station className="border-line text-bone" at={KAFKA} name="Kafka" detail={`${sim.queue.length} queued`} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          demo.onSearch(demo.query);
        }}
        className="flex items-center rounded-full border border-line bg-surface pl-5 focus-within:border-amber"
      >
        <label htmlFor={inputId} className="shrink-0 font-mono text-sm text-muted">
          <span aria-hidden="true">/suggest?q=</span>
          <span className="sr-only">Search term</span>
        </label>
        <input
          id={inputId}
          type="text"
          value={demo.query}
          maxLength={MAX_QUERY}
          onFocus={demo.takeOver}
          onChange={(event) => demo.onType(event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-3 font-mono text-base text-bone outline-none!"
        />
        <button type="submit" className="min-h-11 shrink-0 rounded-full px-5 font-mono text-xs uppercase tracking-[0.1em] text-bone transition-colors duration-200 hover:text-amber">
          Search
        </button>
      </form>

      <div className="flex flex-col gap-2 px-1">
        <ul aria-label="Suggestions" className="flex min-h-14 flex-wrap content-start gap-x-5 @lg:min-h-7">
          {suggestions.map(({ word, count }) => (
            <li key={word} className="shrink-0">
              <button type="button" onClick={() => demo.onType(word)} className="py-1 text-sm text-bone hover:text-amber">
                {word} <span className="font-mono text-xs text-muted">{compact.format(count)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="min-h-10 text-sm text-bone @lg:min-h-5">{demo.status}</p>
        <p className="text-xs text-muted">
          A simulation in your browser, built on the hash ring from{" "}
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="text-bone underline decoration-dim underline-offset-4 hover:decoration-amber">
            my typeahead system
          </a>
          .
        </p>
        <p aria-live="polite" className="sr-only">
          <span key={demo.announcement.id}>{demo.announcement.text}</span>
        </p>
      </div>
    </div>
  );
}

type ReadoutProps = { label: string; value: string; className: string; isDim?: boolean };

function Readout({ label, value, className, isDim = false }: ReadoutProps) {
  return (
    <p className={`pointer-events-none absolute flex flex-col ${className}`}>
      <span className="label">{label}</span>
      <span className={`display text-3xl leading-none @lg:text-5xl ${isDim ? "text-muted" : "text-bone"}`}>{value}</span>
    </p>
  );
}

type StationProps = { at: Point; name: string; detail?: string; className: string };

function Station({ at, name, detail, className }: StationProps) {
  return (
    <p
      style={place(at)}
      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-md border bg-canvas px-2 py-1 text-center font-mono text-[10px] @lg:px-3 @lg:text-xs ${className}`}
    >
      {name}
      {detail && <span className="block text-muted">{detail}</span>}
    </p>
  );
}
