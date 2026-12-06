import { describe, expect, test } from "bun:test";
import sharp from "sharp";
import artwork from "../src/generated/artwork.json";
import { kickflipPose } from "../src/games/filas/animation";
import { advance, createRun, jump } from "../src/games/filas/engine";

describe("Filas kickflip", () => {
  test("delivered landing frames keep their feet planted and never overshoot riding height", async () => {
    const { data, info } = await sharp(`public${artwork["filas-kickflip"].src}`)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const width = info.width / 5;
    const height = info.height / 2;
    const bounds = (frame: number) => {
      let top = height;
      let bottom = 0;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const pixel =
            ((Math.floor(frame / 5) * height + y) * info.width + (frame % 5) * width + x) * 4;
          if (data[pixel + 3]! > 128) {
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      return { top, bottom };
    };
    const run = createRun(42);
    run.phase = "running";
    run.nextSpawn = Infinity;
    jump(run);
    while (run.height > 0 || run.velocity > 0) advance(run, 1 / 120, 800);
    const riding = bounds(kickflipPose(createRun(42), false).frame);
    let previousTop = height;
    for (let i = 0; i < 40; i++) {
      const pose = kickflipPose(run, false);
      const frame = bounds(pose.frame);
      // Smaller y means taller: recovery must approach the riding height monotonically.
      expect(frame.top).toBeGreaterThanOrEqual(riding.top);
      expect(frame.top).toBeLessThanOrEqual(previousTop);
      expect(Math.abs(frame.bottom - riding.bottom)).toBeLessThanOrEqual(1);
      previousTop = frame.top;
      advance(run, 1 / 120, 800);
    }
  });

  test("a full jump catches one complete board rotation and recovers after landing", () => {
    const run = createRun(42);
    run.phase = "running";
    run.nextSpawn = Infinity;
    const frames = new Set([kickflipPose(run, false).frame]);
    let previousRoll = 0;
    let caught = false;
    jump(run);
    for (let i = 0; i < 150; i++) {
      const pose = kickflipPose(run, false);
      frames.add(pose.frame);
      if (run.height > 0) {
        expect(pose.roll).toBeGreaterThanOrEqual(previousRoll);
        previousRoll = pose.roll;
        // Keep the caught landing stance until contact, avoiding an upright flash.
        if (run.velocity < 0) expect(pose.frame).not.toBe(7);
        if (pose.frame === 5) {
          caught = true;
          expect(run.velocity).toBeLessThan(0);
          expect(pose.roll).toBeCloseTo(2 * Math.PI);
          expect(pose.boardDrop).toBeCloseTo(0);
        }
      }
      advance(run, 1 / 120, 800);
    }
    expect(caught).toBe(true);
    expect(frames).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 8, 9]));
    expect(run.height).toBe(0);
    expect(kickflipPose(run, false).frame).toBe(0);
    expect(kickflipPose(run, false).impact).toBe(0);
  });

  test("reduced motion keeps rider and board steady through the same jump", () => {
    const run = createRun(42);
    run.phase = "running";
    run.nextSpawn = Infinity;
    jump(run);
    let peak = 0;
    for (let i = 0; i < 150; i++) {
      const pose = kickflipPose(run, true);
      expect(pose).toEqual({ frame: 0, roll: 0, pitch: 0, boardDrop: 0, impact: 0 });
      peak = Math.max(peak, run.height);
      advance(run, 1 / 120, 800);
    }
    expect(peak).toBeGreaterThan(140);
    expect(run.height).toBe(0);
  });

  test("the board rises unrolled, pops its nose, flips, then levels for the catch", () => {
    const run = createRun(42);
    run.phase = "running";
    run.nextSpawn = Infinity;
    jump(run);
    const step = (count: number) => {
      for (let i = 0; i < count; i++) advance(run, 1 / 120, 800);
      return kickflipPose(run, false);
    };
    const rise = step(12);
    expect(run.height).toBeGreaterThan(0);
    expect(rise.roll).toBe(0);
    expect(rise.pitch).toBe(0);
    expect(rise.boardDrop).toBe(0);
    const pop = step(12);
    expect(pop.pitch).toBeLessThan(-0.2);
    expect(pop.roll).toBe(0);
    const flick = step(12);
    expect(flick.roll).toBeGreaterThan(0);
    expect(flick.roll).toBeLessThan(2 * Math.PI);
    expect(flick.boardDrop).toBeGreaterThan(0);
    const catchPose = step(42);
    expect(run.height).toBeGreaterThan(0);
    expect(catchPose.roll).toBeCloseTo(2 * Math.PI);
    expect(catchPose.pitch).toBe(0);
    expect(catchPose.boardDrop).toBe(0);
    expect(catchPose.frame).toBe(5);
  });
});
