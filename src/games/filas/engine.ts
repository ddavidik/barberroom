export const FLOOR = 354;
export const PLAYER_X = 96;
export const PLAYER_HEIGHT = 116;
export const GRAVITY = 1450;
export const JUMP_SPEED = 640;
export const GOAL_SECONDS = 30;
export const APPROACH_SECONDS = 4;
export const ENDLESS_RAMP_SECONDS = 100;
const ROUTE_RAMP_SECONDS = 18;
const LAST_SPAWN_SECONDS = GOAL_SECONDS - 10;
const START_SPEED = 200;
const ROUTE_SPEED = 320;
export const obstacleIntervalAt = (elapsed: number) =>
  elapsed <= GOAL_SECONDS
    ? 2.2 - Math.min(1, elapsed / LAST_SPAWN_SECONDS) * 1.2
    : 0.9 + 0.1 * Math.exp(-(elapsed - GOAL_SECONDS) / ENDLESS_RAMP_SECONDS);
export const speedAt = (elapsed: number, endless: boolean) =>
  endless
    ? ROUTE_SPEED +
      120 * (1 - Math.exp(-Math.max(0, elapsed - GOAL_SECONDS) / ENDLESS_RAMP_SECONDS))
    : Math.min(
        ROUTE_SPEED,
        START_SPEED + elapsed * ((ROUTE_SPEED - START_SPEED) / ROUTE_RAMP_SECONDS),
      ) * Math.min(1, Math.max(0, (GOAL_SECONDS - elapsed) / APPROACH_SECONDS));
export const endlessTravel = (elapsed: number) => {
  const time = Math.max(0, elapsed - GOAL_SECONDS);
  return 440 * time - 120 * ENDLESS_RAMP_SECONDS * (1 - Math.exp(-time / ENDLESS_RAMP_SECONDS));
};
// Integral of the route speed, including the final four-second deceleration.
export const shopOffset = (elapsed: number) => {
  const remaining = Math.max(0, GOAL_SECONDS - elapsed);
  if (remaining <= APPROACH_SECONDS) return (ROUTE_SPEED / (2 * APPROACH_SECONDS)) * remaining ** 2;
  const rampElapsed = Math.min(elapsed, ROUTE_RAMP_SECONDS);
  const rampRemaining = ROUTE_RAMP_SECONDS - rampElapsed;
  const cruiseRemaining = GOAL_SECONDS - APPROACH_SECONDS - Math.max(elapsed, ROUTE_RAMP_SECONDS);
  // Include the cruise after the faster ramp, keeping the doorway at the 30-second finish.
  return (
    (ROUTE_SPEED * APPROACH_SECONDS) / 2 +
    ROUTE_SPEED * cruiseRemaining +
    START_SPEED * rampRemaining +
    ((ROUTE_SPEED - START_SPEED) / (2 * ROUTE_RAMP_SECONDS)) *
      (ROUTE_RAMP_SECONDS ** 2 - rampElapsed ** 2)
  );
};
export type Phase = "ready" | "countdown" | "running" | "paused" | "won" | "crashed";
export type Obstacle = { x: number; kind: "crate" | "sign"; id: number };
export type Run = {
  phase: Phase;
  elapsed: number;
  distance: number;
  height: number;
  velocity: number;
  landedAt: number | null;
  countdown: number;
  nextSpawn: number;
  spawned: number;
  endless: boolean;
  obstacles: Obstacle[];
  randomState: number;
  lastPattern: number;
};

// Seeded variety stays reproducible for timing and reachability checks.
const nextRandom = (run: Run) => {
  run.randomState = (Math.imul(run.randomState, 1664525) + 1013904223) >>> 0;
  return run.randomState / 4294967296;
};
export const createRun = (seed = Math.floor(Math.random() * 4294967296)): Run => ({
  phase: "ready",
  elapsed: 0,
  distance: 0,
  height: 0,
  velocity: 0,
  landedAt: null,
  countdown: 3,
  nextSpawn: 0.4,
  spawned: 0,
  endless: false,
  obstacles: [],
  randomState: seed >>> 0,
  lastPattern: -1,
});
export const jump = (run: Run) => {
  if (
    run.phase !== "running" ||
    run.height > 0 ||
    (!run.endless && run.elapsed >= GOAL_SECONDS - 1)
  )
    return false;
  run.velocity = JUMP_SPEED;
  run.landedAt = null;
  return true;
};
export const collides = (height: number, obstacle: Obstacle) => {
  const width = obstacle.kind === "crate" ? 44 : 76;
  if (obstacle.x + width < PLAYER_X - 18 || obstacle.x > PLAYER_X + 18) return false;
  // Small forgiving insets keep transparent sprite edges out of the hitbox.
  return obstacle.kind === "crate" ? height < 42 : height + PLAYER_HEIGHT > 144;
};
export const advance = (run: Run, delta: number, viewWidth: number) => {
  if (run.phase === "countdown") {
    run.countdown = Math.max(0, run.countdown - delta);
    if (run.countdown === 0) run.phase = "running";
    return;
  }
  if (run.phase !== "running") return;
  run.elapsed += delta;
  const speed = speedAt(run.elapsed, run.endless);
  run.distance += (speed * delta) / 12;
  const wasAirborne = run.height > 0;
  run.height = Math.max(0, run.height + run.velocity * delta - (GRAVITY * delta * delta) / 2);
  run.velocity = run.height > 0 ? run.velocity - GRAVITY * delta : 0;
  if (wasAirborne && run.height === 0) run.landedAt = run.elapsed;
  run.nextSpawn -= delta;
  if (run.nextSpawn <= 0 && (run.endless || run.elapsed < LAST_SPAWN_SECONDS)) {
    const start = viewWidth + 80;
    const predictedSpeed = Math.min(440, speedAt(run.elapsed + viewWidth / speed + 2, run.endless));
    const groupSpeed = Math.max(speed, predictedSpeed);
    const add = (kind: Obstacle["kind"], x: number) => {
      run.obstacles.push({ x, kind, id: run.spawned++ });
    };
    // Mix singles, double jumps, sandwiches, and a double-jump sandwich.
    // Avoid repeating a whole phrase; every sign still sits between crates.
    let pattern = 0;
    if (run.elapsed > 3.5) {
      const choices = [0, 1, 2, 3].filter(
        (value) =>
          value !== run.lastPattern &&
          (run.endless || run.elapsed < LAST_SPAWN_SECONDS - 6 || value !== 3),
      );
      pattern = choices[Math.floor(nextRandom(run) * choices.length)]!;
    }
    run.lastPattern = pattern;
    let tail = start;
    add("crate", tail);
    if (pattern === 1 || pattern === 3) {
      // A full landing between jumps, with a changing rhythm.
      tail += groupSpeed * (1.04 + nextRandom(run) * 0.14);
      add("crate", tail);
    }
    if (pattern >= 2) {
      // Preserve the tight landing/takeoff window around overhead signs.
      const landingGap = 0.66 - Math.min(1, run.elapsed / 180) * 0.04;
      const signX = tail + groupSpeed * (landingGap + nextRandom(run) * 0.025);
      tail = signX + 112 + groupSpeed * (0.38 + nextRandom(run) * 0.025);
      add("sign", signX);
      add("crate", tail);
    }
    run.nextSpawn =
      (tail - start) / speed + Math.max(1, obstacleIntervalAt(run.elapsed)) + nextRandom(run) * 0.3;
  }
  for (const obstacle of run.obstacles) {
    obstacle.x -= speed * delta;
    if (collides(run.height, obstacle)) run.phase = "crashed";
  }
  run.obstacles = run.obstacles.filter((obstacle) => obstacle.x > -100);
  if (run.phase === "running" && !run.endless && run.elapsed >= GOAL_SECONDS) run.phase = "won";
};
