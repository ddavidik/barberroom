import { describe, expect, test } from "bun:test";
import {
  advance,
  collides,
  createRun,
  jump,
  GOAL_SECONDS,
  APPROACH_SECONDS,
  PLAYER_X,
  speedAt,
  shopOffset,
  obstacleIntervalAt,
} from "../src/games/filas/engine";

const getPhase = (run: ReturnType<typeof createRun>) => run.phase;

describe("Filas runner", () => {
  test("tight groups punish early and late jumps with overhead collisions", () => {
    for (const lead of [0.12, 0.5]) {
      const run = createRun(42);
      run.elapsed = 600;
      run.endless = true;
      run.phase = "running";
      for (let i = 0; i < 60 * 120 && run.phase === "running"; i++) {
        const next = run.obstacles.find((o) => o.kind === "crate" && o.x > PLAYER_X);
        if (next && next.x - PLAYER_X < speedAt(run.elapsed, true) * lead + 18) jump(run);
        advance(run, 1 / 120, 800);
      }
      expect(getPhase(run)).toBe("crashed");
      expect(run.obstacles.some((o) => o.kind === "sign" && collides(run.height, o))).toBe(true);
    }
  });
  test("endless play mixes obstacle phrases without consecutive repeats", () => {
    const run = createRun(42);
    run.phase = "running";
    run.endless = true;
    run.elapsed = GOAL_SECONDS;
    const phrases = new Set<string>();
    let previous = "";
    for (let i = 0; i < 120 * 120 && run.phase === "running"; i++) {
      const next = run.obstacles.find((o) => o.kind === "crate" && o.x > PLAYER_X);
      if (next && next.x - PLAYER_X < speedAt(run.elapsed, true) * 0.3 + 18) jump(run);
      const count = run.spawned;
      advance(run, 1 / 120, 800);
      if (count !== run.spawned) {
        const phrase = run.obstacles
          .filter((o) => o.id >= count)
          .map((o) => o.kind)
          .join("-");
        expect(phrase).not.toBe(previous);
        phrases.add(phrase);
        previous = phrase;
      }
    }
    expect(getPhase(run)).toBe("running");
    expect(phrases).toEqual(
      new Set(["crate", "crate-crate", "crate-sign-crate", "crate-crate-sign-crate"]),
    );
  });
  test("different seeds vary routes while the same seed reproduces a run", () => {
    const sequence = (seed: number) => {
      const run = createRun(seed);
      run.phase = "running";
      const spawns: string[] = [];
      for (let i = 0; i < GOAL_SECONDS * 120; i++) {
        const next = run.obstacles.find((o) => o.kind === "crate" && o.x > PLAYER_X);
        if (next && next.x - PLAYER_X < speedAt(run.elapsed, false) * 0.3 + 18) jump(run);
        const count = run.spawned;
        advance(run, 1 / 120, 800);
        if (run.spawned !== count)
          spawns.push(`${run.obstacles.at(-1)?.kind}:${run.elapsed.toFixed(2)}`);
      }
      return spawns;
    };
    expect(sequence(123)).toEqual(sequence(123));
    expect(sequence(123)).not.toEqual(sequence(456));
  });

  test("difficulty rises on the route and throughout endless without exceeding fair limits", () => {
    const times = [0, GOAL_SECONDS / 4, GOAL_SECONDS / 2, GOAL_SECONDS, 120, 240, 600];
    for (let i = 1; i < times.length; i++) {
      expect(obstacleIntervalAt(times[i]!)).toBeLessThan(obstacleIntervalAt(times[i - 1]!));
    }
    expect(speedAt(240, true)).toBeGreaterThan(speedAt(120, true));
    expect(speedAt(600, true)).toBeGreaterThan(speedAt(240, true));
    expect(speedAt(3600, true)).toBeLessThanOrEqual(440);
    expect(obstacleIntervalAt(3600)).toBeGreaterThanOrEqual(0.9);
  });
  test("the 30-second route slows to the doorway and leaves Filas grounded", () => {
    expect(GOAL_SECONDS).toBe(30);
    const approach = GOAL_SECONDS - APPROACH_SECONDS;
    expect(shopOffset(approach)).toBeGreaterThan(shopOffset(GOAL_SECONDS - 2));
    expect(shopOffset(GOAL_SECONDS)).toBe(0);
    expect(speedAt(GOAL_SECONDS - 2, false)).toBeLessThan(speedAt(approach, false));
    expect(speedAt(approach, false)).toBe(320);
    expect(speedAt(GOAL_SECONDS, false)).toBe(0);
    expect(speedAt(GOAL_SECONDS, true)).toBe(320);
    const run = createRun(42);
    run.phase = "running";
    run.elapsed = GOAL_SECONDS - 1;
    expect(jump(run)).toBe(false);
    for (let i = 0; i < 130; i++) advance(run, 1 / 120, 800);
    expect(getPhase(run)).toBe("won");
    expect(run.height).toBe(0);
    expect(run.obstacles).toHaveLength(0);
  });
  test("shop travel matches the route speed before and during the final slowdown", () => {
    const delta = 0.0001;
    const approach = GOAL_SECONDS - APPROACH_SECONDS;
    for (const elapsed of [0, 5, 15, 18, 22, approach - 0.01, approach, GOAL_SECONDS - 2]) {
      const travel = (shopOffset(elapsed) - shopOffset(elapsed + delta)) / delta;
      expect(travel).toBeCloseTo(speedAt(elapsed, false), 1);
    }
  });
  test("the base run reaches full speed at 18 seconds and cruises until the shop approach", () => {
    expect(speedAt(0, false)).toBe(200);
    expect(speedAt(9, false)).toBe(260);
    expect(speedAt(18, false)).toBe(320);
    expect(speedAt(22, false)).toBe(320);
    expect(shopOffset(18) - shopOffset(22)).toBeCloseTo(320 * 4);
  });
  test("ground and overhead obstacles require opposite actions", () => {
    const crate = { x: PLAYER_X, kind: "crate" as const, id: 0 };
    const sign = { x: PLAYER_X, kind: "sign" as const, id: 1 };
    expect(collides(0, crate)).toBe(true);
    expect(collides(80, crate)).toBe(false);
    expect(collides(0, sign)).toBe(false);
    expect(collides(80, sign)).toBe(true);
    expect(collides(0, { ...crate, x: PLAYER_X + 100 })).toBe(false);
  });
  test("jump cannot retrigger in mid-air and lands on the road", () => {
    const run = createRun(42);
    expect(jump(run)).toBe(false);
    run.phase = "running";
    expect(jump(run)).toBe(true);
    advance(run, 1 / 120, 800);
    expect(jump(run)).toBe(false);
    for (let i = 0; i < 120; i++) advance(run, 1 / 120, 800);
    expect(run.height).toBe(0);
    expect(run.velocity).toBe(0);
    expect(run.landedAt).not.toBeNull();
    expect(jump(run)).toBe(true);
    expect(run.landedAt).toBeNull();
  });
  test("pause freezes countdown, score, physics and obstacles", () => {
    const run = createRun(42);
    run.phase = "running";
    for (let i = 0; i < 120; i++) advance(run, 1 / 120, 800);
    run.phase = "paused";
    const saved = JSON.stringify(run);
    for (let i = 0; i < 600; i++) advance(run, 1 / 120, 800);
    expect(JSON.stringify(run)).toBe(saved);
  });
  test("doing nothing crashes, and a crash freezes the result", () => {
    const run = createRun(42);
    run.phase = "running";
    for (let i = 0; i < 1200; i++) advance(run, 1 / 120, 800);
    expect(getPhase(run)).toBe("crashed");
    const distance = run.distance;
    advance(run, 1 / 120, 800);
    expect(run.distance).toBe(distance);
  });
  for (const seed of [1, 42, 12345, 4294967295]) {
    for (const width of [440, 800, 1200]) {
      test(`varied run ${seed} is survivable through finish and endless at width ${width}`, () => {
        const run = createRun(seed);
        run.phase = "countdown";
        const spawnedKinds: string[] = [];
        const step = () => {
          const next = run.obstacles.find((o) => o.kind === "crate" && o.x > PLAYER_X);
          if (next && next.x - PLAYER_X < speedAt(run.elapsed, run.endless) * 0.3 + 18) jump(run);
          advance(run, 1 / 120, width);
          for (const obstacle of run.obstacles) spawnedKinds[obstacle.id] = obstacle.kind;
        };
        for (let i = 0; i < (GOAL_SECONDS + 4) * 120 && getPhase(run) !== "won"; i++) step();
        expect(getPhase(run)).toBe("won");
        expect(run.elapsed).toBeCloseTo(30, 1);
        expect(run.obstacles).toHaveLength(0);
        expect(run.height).toBe(0);
        run.endless = true;
        run.phase = "countdown";
        run.countdown = 3;
        for (let i = 0; i < 900 * 120; i++) step();
        expect(getPhase(run)).toBe("running");
        expect(run.elapsed).toBeGreaterThan(GOAL_SECONDS + 890);
        for (let i = 1; i < spawnedKinds.length - 1; i++) {
          if (spawnedKinds[i] === "sign") {
            expect(spawnedKinds[i - 1]).toBe("crate");
            expect(spawnedKinds[i + 1]).toBe("crate");
          }
        }
      });
    }
  }
});
