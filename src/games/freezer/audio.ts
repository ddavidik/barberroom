import { BEAT, DURATION, chart } from "./engine";
// Original synthesized backing track. Note accents use the same chart as gameplay.
export const createTrackSamples = (rate: number) => {
  const data = new Float32Array(Math.ceil(DURATION * rate));
  let random = 808;
  const sound = (
    at: number,
    duration: number,
    frequency: number,
    volume: number,
    kind: "kick" | "noise" | "tone",
  ) => {
    const start = Math.round(at * rate);
    for (let i = 0; i < duration * rate && start + i < data.length; i++) {
      const t = i / rate;
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const wave =
        kind === "noise"
          ? (random / 0xffffffff) * 2 - 1
          : Math.sin(
              2 * Math.PI * (frequency * t + (kind === "kick" ? 8 * (1 - Math.exp(-t * 30)) : 0)),
            );
      data[start + i]! +=
        wave * volume * Math.exp(-t * (kind === "kick" ? 16 : kind === "noise" ? 45 : 12));
    }
  };
  for (let b = 0; b < DURATION / BEAT; b++) {
    const at = b * BEAT;
    if (b % 2 === 0) sound(at, 0.3, 48, 0.42, "kick");
    else sound(at, 0.14, 0, 0.2, "noise");
    sound(at, 0.06, 0, 0.05, "noise");
    sound(at + 0.25, 0.06, 0, 0.04, "noise");
    if (b % 4 === 0) sound(at, 0.5, [55, 65.41, 49, 73.42][Math.floor(b / 8) % 4]!, 0.2, "tone");
  }
  for (const note of chart()) sound(note.at, 0.2, note.lane === 0 ? 220 : 329.63, 0.16, "tone");
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i]!);
  return data;
};
