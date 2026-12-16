// What the hero does on its own until a visitor takes over.
export type DemoStep =
  | { readonly kind: "type"; readonly text: string }
  | { readonly kind: "search" }
  | { readonly kind: "kill" | "restart"; readonly nodeId: string };

export interface TimedStep {
  readonly step: DemoStep;
  readonly wait: number; // ms before the next step
}

const KEYSTROKE_MS = 260;

const typed = (word: string, hold: number): readonly TimedStep[] =>
  Array.from(word, (_, i) => ({
    step: { kind: "type", text: word.slice(0, i + 1) },
    wait: i === word.length - 1 ? hold : KEYSTROKE_MS,
  }));

const outage = (nodeId: string): readonly TimedStep[] => [
  { step: { kind: "kill", nodeId }, wait: 6000 },
  { step: { kind: "restart", nodeId }, wait: 3500 },
];

export const DEMO_START_MS = 2200;

export const DEMO_SCRIPT: readonly TimedStep[] = [
  ...typed("redis", 1600),
  ...outage("Redis-B"),
  ...typed("kafka", 700),
  { step: { kind: "search" }, wait: 6500 },
  ...outage("Redis-C"),
  ...typed("postgres", 1600),
  ...outage("Redis-A"),
];
