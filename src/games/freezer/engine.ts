export const DURATION = 45;
export const BEAT = 0.5;
export const WINDOW = 0.16;
export type Lane = 0 | 1;
export type Judgment = "perfect" | "good" | "miss";
export type Note = { at: number; lane: Lane; result?: Judgment };
export type Run = {
  phase: "ready" | "countdown" | "running" | "paused" | "done";
  elapsed: number;
  notes: Note[];
  combo: number;
  bestCombo: number;
  points: number;
  earned: number;
  mistakes: number;
  feedback: Judgment | null;
  feedbackAt: number;
  flashes: [number, number];
};
// Four authored phrases: straight beats, syncopation, breathing room, final doubles.
export const chart = (): Note[] => {
  const notes: Note[] = [];
  for (let beat = 4; beat < 88; beat++) {
    const at = beat * BEAT;
    if (beat >= 48 && beat < 64 && beat % 2 === 1) continue;
    notes.push({ at, lane: (beat % 2) as Lane });
    if (beat >= 24 && beat < 48 && beat % 4 === 3) notes.push({ at: at + BEAT / 2, lane: 0 });
    if (beat >= 64 && beat % 4 === 2) notes.push({ at, lane: ((beat + 1) % 2) as Lane });
  }
  return notes.sort((a, b) => a.at - b.at);
};
export const createRun = (): Run => ({
  phase: "ready",
  elapsed: 0,
  notes: chart(),
  combo: 0,
  bestCombo: 0,
  points: 0,
  earned: 0,
  mistakes: 0,
  feedback: null,
  feedbackAt: -10,
  flashes: [-10, -10],
});
const miss = (run: Run) => {
  run.combo = 0;
  run.mistakes++;
  run.feedback = "miss";
  run.feedbackAt = run.elapsed;
};
export const advance = (run: Run, time: number) => {
  if (run.phase !== "running") return;
  run.elapsed = Math.min(DURATION, Math.max(run.elapsed, time));
  for (const note of run.notes)
    if (!note.result && run.elapsed > note.at + WINDOW) {
      note.result = "miss";
      miss(run);
    }
  if (run.elapsed >= DURATION) run.phase = "done";
};
export const hit = (run: Run, lane: Lane, time: number) => {
  if (run.phase !== "running") return;
  advance(run, time);
  if (run.phase !== "running") return;
  run.flashes[lane] = run.elapsed;
  const note = run.notes.find(
    (n) => n.lane === lane && !n.result && Math.abs(n.at - run.elapsed) <= WINDOW + 1e-9,
  );
  if (!note) {
    miss(run);
    return;
  }
  const result = Math.abs(note.at - run.elapsed) <= 0.065 + 1e-9 ? "perfect" : "good";
  note.result = result;
  run.combo++;
  run.bestCombo = Math.max(run.combo, run.bestCombo);
  run.earned += result === "perfect" ? 1 : 0.65;
  run.points += (result === "perfect" ? 100 : 65) * (1 + Math.min(3, Math.floor(run.combo / 10)));
  run.feedback = result;
  run.feedbackAt = run.elapsed;
};
export const accuracy = (run: Run) =>
  Math.max(0, Math.round((100 * (run.earned - run.mistakes * 0.15)) / run.notes.length));
export const grade = (run: Run) =>
  accuracy(run) >= 90
    ? "gold"
    : accuracy(run) >= 70
      ? "silver"
      : accuracy(run) >= 45
        ? "bronze"
        : "practice";
export const mood = (run: Run) =>
  run.feedback === "miss" && run.elapsed - run.feedbackAt < 1.4
    ? "judging"
    : run.combo >= 5
      ? "happy"
      : "watching";
export const phrase = (time: number) => (time < 12 ? 0 : time < 24 ? 1 : time < 32 ? 2 : 3);
