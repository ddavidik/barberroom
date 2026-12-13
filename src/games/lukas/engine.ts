export type Point = { x: number; y: number };
export const WIDTH = 864;
export const HEIGHT = 672;
export const CELL = 24;
export const DURATION = 60;
export const RANGE = 76;
export const SPEED = 152;
export const HUT: Point = { x: 84, y: 492 };
export const ROCKS = [
  { x: 228, y: 372, r: 36 },
  { x: 348, y: 228, r: 42 },
  { x: 516, y: 396, r: 34 },
  { x: 180, y: 180, r: 30 },
  { x: 564, y: 156, r: 32 },
  { x: 396, y: 468, r: 27 },
];
export const PATCHES = [
  { x: 132, y: 324 },
  { x: 84, y: 132 },
  { x: 300, y: 84 },
  { x: 444, y: 156 },
  { x: 780, y: 252 },
  { x: 756, y: 588 },
  { x: 420, y: 348 },
  { x: 276, y: 516 },
  { x: 276, y: 276 },
  { x: 492, y: 540 },
  { x: 636, y: 84 },
  { x: 780, y: 84 },
  { x: 828, y: 420 },
  { x: 684, y: 372 },
  { x: 660, y: 636 },
  { x: 540, y: 612 },
  { x: 372, y: 612 },
  { x: 204, y: 612 },
  { x: 60, y: 612 },
  { x: 60, y: 252 },
  { x: 228, y: 84 },
  { x: 444, y: 60 },
  { x: 420, y: 252 },
  { x: 588, y: 300 },
];
export const BIRDS = 8;
export const CHARGE_TIME = 1.2;
export const MAX_RANGE = 174;
export const GOLD_POINTS = 300;
export const BOGS = [
  { x: 318, y: 390, rx: 58, ry: 48 },
  { x: 666, y: 474, rx: 70, ry: 48 },
  { x: 108, y: 228, rx: 54, ry: 32 },
];
export const inBog = (p: Point) =>
  BOGS.some((b) => ((p.x - b.x) / b.rx) ** 2 + ((p.y - b.y) / b.ry) ** 2 < 1);
export type Bird = { patch: number; escapes: number; hop: { from: Point; age: number } | null };
export const chargeRange = (run: Run) => RANGE + ((MAX_RANGE - RANGE) * run.charge) / CHARGE_TIME;
export const goldenActive = (run: Run) =>
  !run.golden.caught && run.elapsed >= run.golden.at && run.elapsed < run.golden.at + 12;
export type Phase = "ready" | "countdown" | "running" | "paused" | "won" | "lost";
export type Run = {
  phase: Phase;
  player: Point;
  path: Point[];
  elapsed: number;
  countdown: number;
  flushed: boolean[];
  birds: Bird[];
  emptied: number[];
  golden: { patch: number; at: number; caught: boolean };
  bonus: number;
  combo: number;
  escaped: number;
  charging: boolean;
  charge: number;
  pulseRange: number;
  returnAt: number | null;
  flights: { id: number; origin: Point; golden: boolean; age: number }[];
  cooldown: number;
  pulse: number;
  walking: boolean;
  facing: number;
};
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const countBirds = (run: Run) => run.flushed.filter(Boolean).length;
export const score = (run: Run) =>
  countBirds(run) * 100 +
  run.bonus +
  (run.phase === "won" ? Math.floor(Math.max(0, DURATION - run.elapsed)) * 10 : 0);
// Seeded shuffling keeps replay layouts reproducible for fairness checks.
export const createRun = (seed = Math.floor(Math.random() * 0xffffffff)): Run => {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const patches = PATCHES.map((_, id) => id);
  for (let i = patches.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [patches[i], patches[j]] = [patches[j]!, patches[i]!];
  }
  return {
    phase: "ready",
    player: { ...HUT },
    path: [],
    elapsed: 0,
    countdown: 3,
    flushed: Array<boolean>(BIRDS).fill(false),
    birds: patches
      .slice(0, BIRDS)
      .map((patch, id) => ({ patch, escapes: id < 2 ? 1 : 0, hop: null })),
    emptied: [],
    golden: { patch: patches[BIRDS]!, at: 18 + Math.floor(random() * 5), caught: false },
    bonus: 0,
    combo: 0,
    escaped: 0,
    charging: false,
    charge: 0,
    pulseRange: RANGE,
    returnAt: null,
    flights: [],
    cooldown: 0,
    pulse: 0,
    walking: false,
    facing: 1,
  };
};
export const startCharge = (run: Run) => {
  if (run.phase !== "running" || run.cooldown > 0 || run.charging) return false;
  run.charging = true;
  run.charge = 0;
  return true;
};
export const cancelCharge = (run: Run) => {
  run.charging = false;
  run.charge = 0;
};
export const walkable = (p: Point) =>
  p.x >= 12 &&
  p.y >= 12 &&
  p.x <= WIDTH - 12 &&
  p.y <= HEIGHT - 12 &&
  ROCKS.every((rock) => distance(p, rock) > rock.r + 12);
const clearSegment = (a: Point, b: Point) => {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 4));
  for (let i = 0; i <= steps; i++) {
    if (!walkable({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }))
      return false;
  }
  return true;
};
const columns = WIDTH / CELL;
const rows = HEIGHT / CELL;
const center = (id: number): Point => ({
  x: (id % columns) * CELL + CELL / 2,
  y: Math.floor(id / columns) * CELL + CELL / 2,
});
const nodes = Array.from({ length: columns * rows }, (_, id) => id).filter((id) =>
  walkable(center(id)),
);
const nodeSet = new Set(nodes);
export const findPath = (start: Point, target: Point): Point[] => {
  if (!walkable(target)) return [];
  const nearest = (point: Point) =>
    [...nodes]
      .sort((a, b) => distance(point, center(a)) - distance(point, center(b)))
      .find((id) => clearSegment(point, center(id)));
  const first = nearest(start);
  const last = nearest(target);
  if (first === undefined || last === undefined) return [];
  const queue = [first];
  const parent = new Map<number, number>([[first, -1]]);
  for (let index = 0; index < queue.length && !parent.has(last); index++) {
    const id = queue[index]!;
    for (const next of [id - columns, id + columns, id - 1, id + 1]) {
      if (
        !nodeSet.has(next) ||
        parent.has(next) ||
        distance(center(id), center(next)) > CELL + 1 ||
        !clearSegment(center(id), center(next))
      )
        continue;
      parent.set(next, id);
      queue.push(next);
    }
  }
  if (!parent.has(last)) return [];
  const path: Point[] = [{ ...target }];
  for (let id = last; id !== -1; id = parent.get(id)!) path.unshift(center(id));
  // Remove intermediate nodes only where the full segment is collision-free.
  const result: Point[] = [];
  let anchor = start;
  while (path.length) {
    let end = path.length - 1;
    while (end > 0 && !clearSegment(anchor, path[end]!)) end--;
    anchor = path[end]!;
    result.push(anchor);
    path.splice(0, end + 1);
  }
  return result;
};
export const setTarget = (run: Run, target: Point) => {
  if (run.phase !== "running") return false;
  const path = findPath(run.player, target);
  if (!path.length) return false;
  run.path = path;
  return true;
};
export const pause = (run: Run) => {
  if (run.phase === "running" || run.phase === "countdown") {
    run.phase = "paused";
    run.walking = false;
    cancelCharge(run);
  }
};
export const begin = (run: Run) => {
  run.phase = "countdown";
  run.countdown = 3;
};
export const whistle = (run: Run) => {
  if (run.phase !== "running" || run.cooldown > 0) return -1;
  const radius = chargeRange(run);
  run.cooldown = 1.1 + (run.charge / CHARGE_TIME) * 1.1;
  run.pulseRange = radius;
  cancelCharge(run);
  run.pulse = 0.65;
  run.escaped = 0;
  let found = 0;
  // Capture candidates before moving escapees; one blast cannot hit a bird twice.
  const candidates = run.birds
    .map((bird, id) => ({ bird, id }))
    .filter(
      ({ bird, id }) =>
        !run.flushed[id] && !bird.hop && distance(run.player, PATCHES[bird.patch]!) <= radius,
    );
  for (const { bird, id } of candidates) {
    const origin = PATCHES[bird.patch]!;
    if (bird.escapes > 0) {
      const target = PATCHES.map((point, patch) => ({ point, patch }))
        .filter(
          ({ patch }) =>
            patch !== bird.patch &&
            patch !== run.golden.patch &&
            !run.birds.some((other, otherId) => !run.flushed[otherId] && other.patch === patch),
        )
        .sort((a, b) => distance(origin, a.point) - distance(origin, b.point))[0];
      if (target) {
        run.emptied.push(bird.patch);
        bird.patch = target.patch;
        bird.escapes--;
        bird.hop = { from: { ...origin }, age: 0 };
        run.escaped++;
        continue;
      }
    }
    run.flushed[id] = true;
    run.emptied.push(bird.patch);
    run.flights.push({ id, origin: { ...origin }, golden: false, age: 0 });
    found++;
  }
  run.combo = found;
  if (found > 1) run.bonus += (found - 1) * 100;
  if (goldenActive(run) && distance(run.player, PATCHES[run.golden.patch]!) <= radius) {
    run.golden.caught = true;
    run.bonus += GOLD_POINTS;
    run.flights.push({
      id: BIRDS,
      origin: { ...PATCHES[run.golden.patch]! },
      golden: true,
      age: 0,
    });
  }
  if (countBirds(run) === BIRDS && run.returnAt === null) run.returnAt = run.elapsed;
  return found;
};
export const advance = (run: Run, delta: number, direction: Point = { x: 0, y: 0 }) => {
  if (!Number.isFinite(delta) || delta <= 0) return;
  if (run.phase === "countdown") {
    run.countdown = Math.max(0, run.countdown - delta);
    if (run.countdown === 0) run.phase = "running";
    return;
  }
  if (run.phase !== "running") return;
  const dt = Math.min(delta, DURATION - run.elapsed);
  run.elapsed = Math.min(DURATION, run.elapsed + dt);
  run.cooldown = Math.max(0, run.cooldown - dt);
  run.pulse = Math.max(0, run.pulse - dt);
  if (run.charging) run.charge = Math.min(CHARGE_TIME, run.charge + dt);
  for (const bird of run.birds) {
    if (bird.hop) {
      bird.hop.age += dt;
      if (bird.hop.age >= 0.8) bird.hop = null;
    }
  }
  run.flights = run.flights
    .map((flight) => ({ ...flight, age: flight.age + dt }))
    .filter((flight) => flight.age < 1.5);
  const before = { ...run.player };
  const magnitude = Math.hypot(direction.x, direction.y);
  if (magnitude) run.path = [];
  // Small time steps apply bog speed consistently to keyboard and tap movement.
  const steps = Math.max(1, Math.ceil((SPEED * dt) / 3));
  for (let i = 0; i < steps; i++) {
    const travel = ((SPEED * dt) / steps) * (inBog(run.player) ? 0.58 : 1);
    if (magnitude) {
      const x = run.player.x + (direction.x / magnitude) * travel;
      const y = run.player.y + (direction.y / magnitude) * travel;
      if (walkable({ x, y: run.player.y })) run.player.x = x;
      if (walkable({ x: run.player.x, y })) run.player.y = y;
    } else {
      let remaining = travel;
      while (remaining > 0 && run.path.length) {
        const next = run.path[0]!;
        const length = distance(run.player, next);
        if (length <= remaining) {
          run.player = { ...next };
          run.path.shift();
          remaining -= length;
        } else {
          run.player.x += ((next.x - run.player.x) / length) * remaining;
          run.player.y += ((next.y - run.player.y) / length) * remaining;
          remaining = 0;
        }
      }
    }
  }
  run.walking = distance(before, run.player) > 0.01;
  if (Math.abs(before.x - run.player.x) > 0.01) run.facing = run.player.x < before.x ? -1 : 1;
  // Deadline wins ties; every bird alone is insufficient without the return.
  if (run.elapsed >= DURATION) run.phase = "lost";
  else if (countBirds(run) === BIRDS && distance(run.player, HUT) <= 28) run.phase = "won";
  if (run.phase !== "running") cancelCharge(run);
};
