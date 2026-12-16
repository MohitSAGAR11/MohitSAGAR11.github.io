import { HASH_SPACE, hashKey } from "@/lib/typeahead/hash-ring";

// Shared by the canvas and the HTML controls placed over it. Units are
// fractions of the square's side; angles start at 12 o'clock.
export const RING_RADIUS = 0.42;
const HUB_RADIUS = 0.235;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const CENTRE: Point = { x: 0.5, y: 0.5 };

export function pointAt(turn: number, radius: number): Point {
  const angle = turn * Math.PI * 2 - Math.PI / 2;
  return { x: 0.5 + Math.cos(angle) * radius, y: 0.5 + Math.sin(angle) * radius };
}

export const turnOf = (key: string): number => hashKey(key) / HASH_SPACE;

export const HUBS: Readonly<Record<string, Point>> = {
  "Redis-A": pointAt(0, HUB_RADIUS),
  "Redis-B": pointAt(1 / 3, HUB_RADIUS),
  "Redis-C": pointAt(2 / 3, HUB_RADIUS),
};

export const KAFKA: Point = pointAt(0.5, HUB_RADIUS);

// The site's own palette (globals.css): bone, amber and muted. They differ in
// lightness, so they hold up for colour-blind visitors, and each hub is named.
export const NODE_COLOR: Readonly<Record<string, string>> = {
  "Redis-A": "#ece8df",
  "Redis-B": "#ffb000",
  "Redis-C": "#8f897e",
};
export const STORE_COLOR = "#7ee787";
