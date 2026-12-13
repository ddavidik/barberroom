import { describe, expect, test } from "bun:test";
import {
  accuracy,
  advance,
  chart,
  createRun,
  DURATION,
  grade,
  hit,
  mood,
  WINDOW,
} from "../src/games/freezer/engine";
const playing = () => {
  const run = createRun();
  run.phase = "running";
  return run;
};
describe("Freezer rhythm", () => {
  test("all chart notes can be hit for a full gold run including doubles", () => {
    const run = playing();
    for (const note of run.notes) hit(run, note.lane, note.at);
    advance(run, DURATION);
    expect(run.phase).toBe("done");
    expect(accuracy(run)).toBe(100);
    expect(grade(run)).toBe("gold");
    expect(run.bestCombo).toBe(run.notes.length);
    expect(run.mistakes).toBe(0);
  });
  test("late hits receive good timing and missed notes count only once", () => {
    const run = playing();
    hit(run, 0, 2.1);
    expect(run.notes[0]!.result).toBe("good");
    advance(run, 2.5 + WINDOW + 0.001);
    expect(run.mistakes).toBe(1);
    advance(run, 2.8);
    expect(run.mistakes).toBe(1);
    expect(run.combo).toBe(0);
  });
  test("wrong lane and repeated strikes cannot earn a second hit", () => {
    const run = playing();
    hit(run, 1, 2);
    expect(run.points).toBe(0);
    hit(run, 0, 2);
    const points = run.points;
    hit(run, 0, 2);
    expect(run.points).toBe(points);
    expect(run.combo).toBe(0);
    expect(run.mistakes).toBe(2);
  });
  test("happy ravens turn judgmental after mistakes and recover after a streak", () => {
    const run = playing();
    for (const note of run.notes.slice(0, 6)) hit(run, note.lane, note.at);
    expect(mood(run)).toBe("happy");
    hit(run, 0, run.elapsed);
    expect(mood(run)).toBe("judging");
    for (const note of run.notes.slice(6, 12)) hit(run, note.lane, note.at);
    expect(mood(run)).toBe("happy");
  });
  test("pause blocks time, missed notes and input; resume preserves chart", () => {
    const run = playing();
    hit(run, 0, 2);
    run.phase = "paused";
    const before = JSON.stringify(run);
    advance(run, 40);
    hit(run, 1, 40);
    expect(JSON.stringify(run)).toBe(before);
    run.phase = "running";
    hit(run, 1, 2.5);
    expect(run.combo).toBe(2);
  });
  test("no input still finishes track; no accidental medal", () => {
    const run = playing();
    advance(run, 45);
    expect(run.phase).toBe("done");
    expect(run.mistakes).toBe(run.notes.length);
    expect(grade(run)).toBe("practice");
    expect(accuracy(run)).toBe(0);
    const before = JSON.stringify(run);
    hit(run, 0, 46);
    expect(JSON.stringify(run)).toBe(before);
  });
  test("chart has offbeats, doubles and a fair visible lead-in", () => {
    const notes = chart();
    expect(notes[0]!.at).toBeGreaterThanOrEqual(1.75);
    expect(notes.at(-1)!.at + WINDOW).toBeLessThan(DURATION);
    expect(notes.some((n) => n.at % 0.5 !== 0)).toBe(true);
    expect(notes.some((n, i) => notes[i + 1]?.at === n.at)).toBe(true);
    for (const lane of [0, 1]) {
      const same = notes.filter((n) => n.lane === lane);
      for (let i = 1; i < same.length; i++)
        expect(same[i]!.at - same[i - 1]!.at).toBeGreaterThanOrEqual(0.25);
    }
  });
  test("mashing reduces accuracy even when every note was hit", () => {
    const run = playing();
    for (const note of run.notes) {
      hit(run, note.lane, note.at);
      hit(run, note.lane, note.at);
    }
    advance(run, 45);
    expect(accuracy(run)).toBeLessThan(90);
    expect(run.combo).toBe(0);
  });
});
