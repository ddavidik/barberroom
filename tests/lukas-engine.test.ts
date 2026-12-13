import { describe, expect, test } from "bun:test";
import {
  advance,
  startCharge,
  cancelCharge,
  CHARGE_TIME,
  MAX_RANGE,
  goldenActive,
  GOLD_POINTS,
  inBog,
  begin,
  BIRDS,
  CELL,
  countBirds,
  createRun,
  distance,
  DURATION,
  findPath,
  HEIGHT,
  HUT,
  PATCHES,
  pause,
  RANGE,
  ROCKS,
  score,
  setTarget,
  walkable,
  whistle,
  WIDTH,
  type Run,
  type Point,
} from "../src/games/lukas/engine";

const classicRun = () => {
  const run = createRun(1);
  run.birds = PATCHES.slice(0, BIRDS).map((_, patch) => ({ patch, escapes: 0, hop: null }));
  return run;
};
const walkTo = (run: Run, point: Point) => {
  expect(setTarget(run, point)).toBe(true);
  for (let i = 0; i < 3600 && run.path.length && run.phase === "running"; i++) {
    advance(run, 1 / 60);
    expect(walkable(run.player)).toBe(true);
  }
};
const getPhase = (run: ReturnType<typeof createRun>) => run.phase;

describe("Lukáš moor", () => {
  test("whistle counts unique birds only within radius and observes cooldown", () => {
    const run = classicRun();
    expect(whistle(run)).toBe(-1);
    run.phase = "running";
    const bird = PATCHES[0]!;
    run.player = { x: bird.x + RANGE + 0.1, y: bird.y };
    expect(whistle(run)).toBe(0);
    advance(run, 1.2);
    run.player = { ...bird };
    expect(whistle(run)).toBe(1);
    expect(whistle(run)).toBe(-1);
    advance(run, 1.2);
    expect(whistle(run)).toBe(0);
    expect(countBirds(run)).toBe(1);
    expect(score(run)).toBe(100);
  });
  test("all walkable grid cells connect to hut and every patch is reachable", () => {
    for (let y = CELL / 2; y < HEIGHT; y += CELL)
      for (let x = CELL / 2; x < WIDTH; x += CELL) {
        if (walkable({ x, y })) expect(findPath(HUT, { x, y }).length).toBeGreaterThan(0);
      }
    for (const patch of PATCHES) expect(findPath(HUT, patch).length).toBeGreaterThan(0);
  });
  test("tap path routes around rocks and keyboard cannot tunnel through or leave map", () => {
    const run = classicRun();
    run.phase = "running";
    walkTo(run, { x: 420, y: 372 });
    expect(distance(run.player, { x: 420, y: 372 })).toBeLessThan(1);
    const existing = JSON.stringify(run.path);
    expect(setTarget(run, ROCKS[0]!)).toBe(false);
    expect(JSON.stringify(run.path)).toBe(existing);
    run.player = { x: 120, y: 372 };
    advance(run, 1, { x: 1, y: 0 });
    expect(run.player.x).toBeLessThan(ROCKS[0]!.x - ROCKS[0]!.r);
    for (let i = 0; i < 100; i++) {
      advance(run, 0.1, { x: -1, y: -1 });
      expect(walkable(run.player)).toBe(true);
    }
  });
  test("diagonal keyboard motion is normalized and takes over tap paths", () => {
    const a = createRun(),
      b = createRun();
    a.phase = b.phase = "running";
    a.player = { x: 84, y: 84 };
    b.player = { ...a.player };
    setTarget(a, { x: 600, y: 500 });
    advance(a, 0.1, { x: 1, y: 0 });
    advance(b, 0.1, { x: 1, y: 1 });
    expect(a.path).toHaveLength(0);
    expect(distance(a.player, { x: 84, y: 84 })).toBeCloseTo(
      distance(b.player, { x: 84, y: 84 }),
      4,
    );
  });
  test("randomized maps with escapees and bogs can be completed within the time budget", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const run = createRun(seed);
      begin(run);
      for (let i = 0; i < 181; i++) advance(run, 1 / 60);
      let attempts = 0;
      while (countBirds(run) < BIRDS && run.phase === "running" && attempts++ < 20) {
        const next = run.birds
          .map((bird, id) => ({ bird, id }))
          .filter(({ id }) => !run.flushed[id])
          .sort(
            (a, b) =>
              distance(run.player, PATCHES[a.bird.patch]!) -
              distance(run.player, PATCHES[b.bird.patch]!),
          )[0]!;
        walkTo(run, PATCHES[next.bird.patch]!);
        while ((run.cooldown > 0 || run.birds.some((b) => b.hop)) && run.phase === "running")
          advance(run, 1 / 60);
        whistle(run);
      }
      expect(countBirds(run)).toBe(BIRDS);
      expect(run.returnAt).not.toBeNull();
      walkTo(run, HUT);
      expect(getPhase(run)).toBe("won");
      expect(run.elapsed).toBeLessThan(55);
      expect(score(run)).toBe(800 + run.bonus + Math.floor(DURATION - run.elapsed) * 10);
      const saved = JSON.stringify(run);
      advance(run, 2);
      expect(JSON.stringify(run)).toBe(saved);
    }
  });
  test("timeout keeps only partial bird score and deadline takes priority over return", () => {
    const run = classicRun();
    run.phase = "running";
    run.flushed[0] = true;
    run.elapsed = 59.99;
    advance(run, 0.1);
    expect(getPhase(run)).toBe("lost");
    expect(run.elapsed).toBe(60);
    expect(score(run)).toBe(100);
    const full = createRun();
    full.phase = "running";
    full.flushed.fill(true);
    full.elapsed = 59.99;
    advance(full, 0.1);
    expect(getPhase(full)).toBe("lost");
    expect(score(full)).toBe(800);
  });
  test("pause freezes timer, movement, flights, whistle cooldown and countdown", () => {
    const run = classicRun();
    run.phase = "running";
    run.player = { ...PATCHES[0]! };
    whistle(run);
    setTarget(run, HUT);
    pause(run);
    const saved = JSON.stringify(run);
    advance(run, 5, { x: 1, y: 1 });
    expect(JSON.stringify(run)).toBe(saved);
    expect(whistle(run)).toBe(-1);
    expect(setTarget(run, HUT)).toBe(false);
    begin(run);
    advance(run, 1);
    expect(run.countdown).toBe(2);
    expect(run.elapsed).toBe(0);
    pause(run);
    advance(run, 5);
    expect(run.countdown).toBe(2);
    begin(run);
    expect(run.countdown).toBe(3);
  });
  test("fresh retries have no birds, score, cooldown, or previous route", () => {
    const run = classicRun();
    expect(countBirds(run)).toBe(0);
    expect(score(run)).toBe(0);
    expect(run.player).toEqual(HUT);
    expect(run.path).toHaveLength(0);
    expect(run.cooldown).toBe(0);
  });
});

describe("Lukáš expanded mechanics", () => {
  test("seeded layouts are unique, reproducible, varied and reserve a bonus bush", () => {
    expect(createRun(42)).toEqual(createRun(42));
    expect(createRun(42).birds).not.toEqual(createRun(43).birds);
    for (let seed = 0; seed < 100; seed++) {
      const run = createRun(seed);
      expect(new Set(run.birds.map((b) => b.patch)).size).toBe(BIRDS);
      expect(run.birds.some((b) => b.patch === run.golden.patch)).toBe(false);
      expect(run.birds.filter((b) => b.escapes).length).toBe(2);
    }
  });
  test("charged whistle grows range, caps power, earns combos and increases cooldown", () => {
    const run = classicRun();
    run.phase = "running";
    run.player = { x: 216, y: 90 };
    expect(startCharge(run)).toBe(true);
    advance(run, CHARGE_TIME + 0.5);
    expect(run.charge).toBe(CHARGE_TIME);
    const found = whistle(run);
    expect(found).toBe(2);
    expect(run.pulseRange).toBe(MAX_RANGE);
    expect(run.cooldown).toBeCloseTo(2.2);
    expect(run.bonus).toBe(100);
    expect(score(run)).toBe(300);
    expect(run.charging).toBe(false);
    expect(startCharge(run)).toBe(false);
    expect(whistle(run)).toBe(-1);
    advance(run, 2.3);
    expect(whistle(run)).toBe(0);
    expect(score(run)).toBe(300);
  });
  test("escapees relocate once, cannot be counted in transit or twice in one blast", () => {
    const run = classicRun();
    run.phase = "running";
    run.birds[0]!.escapes = 1;
    run.player = { ...PATCHES[0]! };
    expect(whistle(run)).toBe(0);
    expect(countBirds(run)).toBe(0);
    const bird = run.birds[0]!;
    expect(bird.patch).not.toBe(0);
    expect(bird.hop).not.toBeNull();
    expect(bird.escapes).toBe(0);
    expect(run.escaped).toBe(1);
    run.player = { ...PATCHES[bird.patch]! };
    run.cooldown = 0;
    expect(whistle(run)).toBe(0);
    advance(run, 1.2);
    expect(whistle(run)).toBe(1);
    expect(countBirds(run)).toBe(1);
    expect(run.flights[0]!.origin).toEqual(PATCHES[bird.patch]!);
  });
  test("golden grouse exists for twelve seconds, pays once and is never required", () => {
    const run = classicRun();
    run.phase = "running";
    run.golden.patch = 10;
    run.player = { ...PATCHES[10]! };
    expect(goldenActive(run)).toBe(false);
    expect(whistle(run)).toBe(0);
    run.elapsed = run.golden.at;
    run.cooldown = 0;
    expect(goldenActive(run)).toBe(true);
    whistle(run);
    expect(run.golden.caught).toBe(true);
    expect(score(run)).toBe(GOLD_POINTS);
    expect(countBirds(run)).toBe(0);
    advance(run, 1.2);
    whistle(run);
    expect(score(run)).toBe(GOLD_POINTS);
    const late = classicRun();
    late.phase = "running";
    late.elapsed = late.golden.at + 12;
    late.player = { ...PATCHES[late.golden.patch]! };
    whistle(late);
    expect(late.golden.caught).toBe(false);
    expect(goldenActive(late)).toBe(false);
  });
  test("bogs slow both controls equally without blocking a path", () => {
    const a = classicRun(),
      b = classicRun(),
      dry = classicRun();
    a.phase = b.phase = dry.phase = "running";
    a.player = { x: 318, y: 390 };
    b.player = { ...a.player };
    dry.player = { x: 84, y: 84 };
    expect(inBog(a.player)).toBe(true);
    setTarget(b, { x: 340, y: 390 });
    advance(a, 0.1, { x: 1, y: 0 });
    advance(b, 0.1);
    advance(dry, 0.1, { x: 1, y: 0 });
    expect(a.player.x - 318).toBeCloseTo((dry.player.x - 84) * 0.58);
    expect(a.player.x).toBeCloseTo(b.player.x);
  });
  test("pause cancels a held charge and freezes bonus, hopping and fog clocks", () => {
    const run = classicRun();
    run.phase = "running";
    startCharge(run);
    advance(run, 0.6);
    pause(run);
    expect(run.charging).toBe(false);
    expect(run.charge).toBe(0);
    const saved = JSON.stringify(run);
    advance(run, 20);
    expect(JSON.stringify(run)).toBe(saved);
    begin(run);
    advance(run, 3);
    startCharge(run);
    cancelCharge(run);
    expect(run.charge).toBe(0);
    expect(run.cooldown).toBe(0);
  });
});
