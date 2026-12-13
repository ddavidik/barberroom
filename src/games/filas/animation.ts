import { JUMP_SPEED, type Run } from "./engine";

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

const recoveryFrame = (age: number) => {
  // Skip frame 7: its upright pose is taller than riding and causes a rise/drop on recovery.
  if (age < 0.06) return 6;
  if (age < 0.13) return 8;
  if (age < 0.25) return 9;
  return 0;
};

// Physics owns the clock, so pausing also freezes the trick and landing.
export const kickflipPose = (run: Run, reduced: boolean) => {
  const airborne = run.height > 0 || run.velocity > 0;
  const progress = airborne ? clamp((JUMP_SPEED - run.velocity) / (2 * JUMP_SPEED)) : 0;
  const landingAge = run.landedAt === null ? Infinity : run.elapsed - run.landedAt;
  const frame = reduced
    ? 0
    : airborne
      ? progress < 0.07
        ? 1
        : progress < 0.2
          ? 2
          : progress < 0.38
            ? 3
            : progress < 0.72
              ? 4
              : 5
      : recoveryFrame(landingAge);
  // Rise without rolling, pop the nose, flick, then catch before descending.
  const flip = reduced || !airborne ? 0 : ease((progress - 0.28) / 0.42);
  const nose =
    progress < 0.28 ? ease((progress - 0.15) / 0.13) : 1 - ease((progress - 0.28) / 0.25);
  const separation = ease((progress - 0.25) / 0.16) * (1 - ease((progress - 0.55) / 0.17));
  return {
    frame,
    roll: flip * Math.PI * 2,
    pitch: reduced || !airborne || nose === 0 ? 0 : -nose * 0.52,
    boardDrop: reduced || !airborne ? 0 : separation * 13,
    impact: reduced || airborne ? 0 : 1 - clamp(landingAge / 0.2),
  };
};
