import { createRing, HASH_SPACE, ownerOf } from "@/lib/typeahead/hash-ring";
import { allKeys, NODE_IDS, type RequestResult, type SimState } from "@/lib/typeahead/simulation";
import { CENTRE, HUBS, KAFKA, NODE_COLOR, pointAt, RING_RADIUS, STORE_COLOR, turnOf, type Point } from "./ring-geometry";

const MAX_DPR = 2;
const REVEAL_MS = 1500;
const MOVE_MS = 1000;
const MOVE_STAGGER_MS = 450;
const LEG_MS = 420; // one leg of a request's trip
const TAIL = 7; // dots drawn behind a pulse
const DEAD_COLOR = "#3b3833";
const LABEL_COLOR = "#ece8df";

interface Strand {
  readonly start: Point;
  readonly turn: number;
  readonly from: Point;
  readonly to: Point;
  readonly movedAt: number;
  readonly owner: string | null;
  readonly isWarm: boolean;
}

interface Pulse {
  readonly path: readonly Leg[];
  readonly startedAt: number;
}

interface Leg {
  readonly from: Point;
  readonly to: Point;
  readonly bend: number; // 0 is straight; 1 pulls fully to the centre
  readonly color: string;
}

export interface RingPainter {
  readonly resize: () => void;
  readonly reveal: () => void;
  readonly sync: (state: SimState) => void;
  readonly highlight: (key: string) => void;
  readonly pulse: (result: RequestResult) => void;
  readonly pulseWrite: () => void;
  readonly destroy: () => void;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const mix = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

const STRAND_BEND = 0.4;
const control = (from: Point, to: Point, bend: number): Point => mix(mix(from, to, 0.5), CENTRE, bend);

function along(leg: Leg, t: number): Point {
  const bend = control(leg.from, leg.to, leg.bend);
  return mix(mix(leg.from, bend, t), mix(bend, leg.to, t), t);
}

const homeOf = (owner: string | null): Point => (owner ? HUBS[owner] : CENTRE);

const TICKS = createRing(NODE_IDS).map((entry) => ({ ...entry, turn: entry.position / HASH_SPACE }));

// Draws the ring. It only runs frames while something is moving, so a paused
// or off-screen hero costs nothing.
export function createRingPainter(canvas: HTMLCanvasElement, isAnimated: boolean): RingPainter | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const font = getComputedStyle(canvas).fontFamily;

  let size = 0;
  let frame = 0;
  let revealedAt: number | null = isAnimated ? null : -Infinity;
  let strands: ReadonlyMap<string, Strand> = new Map();
  let pulses: readonly Pulse[] = [];
  let alive: ReadonlySet<string> = new Set(NODE_IDS);
  let active = "";
  let movingUntil = 0;

  const strandEnd = (strand: Strand, now: number) => mix(strand.from, strand.to, easeOut(clamp((now - strand.movedAt) / MOVE_MS)));

  const drawTicks = (progress: number) => {
    for (const nodeId of NODE_IDS) {
      const isAlive = alive.has(nodeId);
      ctx.beginPath();
      for (const tick of TICKS) {
        if (tick.nodeId !== nodeId || tick.turn > progress) continue;
        const inner = pointAt(tick.turn, RING_RADIUS);
        const outer = pointAt(tick.turn, RING_RADIUS + (isAlive ? 0.026 : 0.01));
        ctx.moveTo(inner.x * size, inner.y * size);
        ctx.lineTo(outer.x * size, outer.y * size);
      }
      ctx.globalAlpha = isAlive ? 0.95 : 0.8;
      ctx.strokeStyle = isAlive ? NODE_COLOR[nodeId] : DEAD_COLOR;
      ctx.lineWidth = Math.max(1, size / 480);
      ctx.stroke();
    }
  };

  const drawStrand = (key: string, strand: Strand, now: number, progress: number) => {
    const isActive = key === active;
    const end = strandEnd(strand, now);
    const bend = control(strand.start, end, STRAND_BEND);
    const color = strand.owner ? NODE_COLOR[strand.owner] : STORE_COLOR;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isActive ? 2.5 : 1;
    ctx.globalAlpha = (isActive ? 1 : strand.isWarm ? 0.42 : 0.13) * progress;
    ctx.beginPath();
    ctx.moveTo(strand.start.x * size, strand.start.y * size);
    ctx.quadraticCurveTo(bend.x * size, bend.y * size, end.x * size, end.y * size);
    ctx.stroke();
    ctx.globalAlpha = (isActive || strand.isWarm ? 1 : 0.4) * progress;
    ctx.beginPath();
    ctx.arc(strand.start.x * size, strand.start.y * size, isActive ? 5 : 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawLabel = (key: string, strand: Strand) => {
    const spot = pointAt(strand.turn, RING_RADIUS + 0.04);
    const isRight = spot.x >= 0.5;
    const fontSize = Math.max(12, size / 40);
    ctx.font = `600 ${fontSize}px ${font}`;
    ctx.textBaseline = "middle";
    const width = ctx.measureText(key).width;
    const left = isRight ? spot.x * size : spot.x * size - width;
    ctx.globalAlpha = 1;
    ctx.fillStyle = LABEL_COLOR;
    ctx.fillText(key, Math.min(size - width - 2, Math.max(2, left)), spot.y * size);
  };

  const drawPulse = (pulse: Pulse, now: number) => {
    const elapsed = (now - pulse.startedAt) / LEG_MS;
    for (let i = 0; i < TAIL; i++) {
      const t = elapsed - i * 0.035;
      const leg = pulse.path[Math.floor(t)];
      if (t < 0 || !leg) continue;
      const spot = along(leg, t % 1);
      ctx.globalAlpha = 1 - i / TAIL;
      ctx.fillStyle = leg.color;
      ctx.beginPath();
      ctx.arc(spot.x * size, spot.y * size, Math.max(1.2, (size / 170) * (1 - i / (TAIL * 1.4))), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const draw = (now: number) => {
    frame = 0;
    if (!size || revealedAt === null) return;
    const progress = easeOut(clamp((now - revealedAt) / REVEAL_MS));
    pulses = pulses.filter((pulse) => now - pulse.startedAt < (pulse.path.length + 0.3) * LEG_MS);

    ctx.clearRect(0, 0, size, size);
    for (const [key, strand] of strands) if (key !== active) drawStrand(key, strand, now, progress);
    drawTicks(progress);
    for (const pulse of pulses) drawPulse(pulse, now);
    const activeStrand = strands.get(active);
    if (activeStrand) {
      drawStrand(active, activeStrand, now, progress);
      drawLabel(active, activeStrand);
    }

    if (progress < 1 || pulses.length || now < movingUntil) schedule();
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  const addPulse = (path: readonly Leg[]) => {
    if (!isAnimated || revealedAt === null) return;
    pulses = [...pulses, { path, startedAt: performance.now() }];
    schedule();
  };

  return {
    resize: () => {
      size = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      schedule();
    },
    reveal: () => {
      revealedAt ??= performance.now();
      schedule();
    },
    sync: (state) => {
      const now = performance.now();
      alive = new Set(state.alive);
      strands = new Map(
        allKeys(state).map((key): [string, Strand] => {
          const previous = strands.get(key);
          const owner = ownerOf(state.ring, key);
          const isWarm = state.warm.has(key);
          if (previous?.owner === owner) return [key, { ...previous, isWarm }];
          const turn = turnOf(key);
          const to = homeOf(owner);
          if (previous) movingUntil = now + MOVE_MS + MOVE_STAGGER_MS;
          return [
            key,
            {
              start: pointAt(turn, RING_RADIUS - 0.012),
              turn,
              from: previous ? strandEnd(previous, now) : to,
              to,
              movedAt: previous && isAnimated ? now + Math.random() * MOVE_STAGGER_MS : -Infinity,
              owner,
              isWarm,
            },
          ];
        }),
      );
      schedule();
    },
    highlight: (key) => {
      active = key;
      schedule();
    },
    pulse: ({ key, nodeId, isHit }) => {
      const start = pointAt(turnOf(key), RING_RADIUS);
      const home = homeOf(nodeId);
      const inbound: Leg = { from: start, to: home, bend: STRAND_BEND, color: nodeId ? NODE_COLOR[nodeId] : STORE_COLOR };
      if (isHit || !nodeId) addPulse([inbound]);
      else addPulse([inbound, { from: home, to: CENTRE, bend: 0, color: STORE_COLOR }, { from: CENTRE, to: home, bend: 0, color: STORE_COLOR }]);
    },
    pulseWrite: () => addPulse([{ from: KAFKA, to: CENTRE, bend: 0, color: STORE_COLOR }]),
    destroy: () => cancelAnimationFrame(frame),
  };
}
