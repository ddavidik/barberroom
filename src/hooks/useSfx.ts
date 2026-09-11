import { useCallback } from "react";
import { useSettings } from "~/context/SettingsContext";

export type SfxName = "select" | "back" | "confirm" | "glitch";

const FILES: Record<SfxName, string> = {
  select: "/sfx/click3.ogg",
  back: "/sfx/rollover4.ogg",
  confirm: "/sfx/confirm.ogg",
  glitch: "/sfx/glitch.ogg",
};

const GAIN = 0.15;

// Module-level singleton — one AudioContext for the whole app
let ctx: AudioContext | null = null;
let unlocked = false;
let binding = false;
const buffers = new Map<SfxName, AudioBuffer>();

// Autoplay policy: AudioContext may only start after a real user gesture.
// Bind one-time unlock listeners; before unlock, play() is a silent no-op.
const unlock = () => {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  unlocked = true;
  for (const [name, url] of Object.entries(FILES) as [SfxName, string][]) {
    if (buffers.has(name)) continue;
    fetch(url)
      .then((res) => res.arrayBuffer())
      .then((data) => ctx!.decodeAudioData(data))
      .then((buf) => buffers.set(name, buf))
      .catch(() => {
        // Missing/corrupt asset — stay silent rather than throw
      });
  }
};

if (typeof window !== "undefined" && !binding) {
  binding = true;
  const onGesture = () => {
    if (!unlocked) unlock();
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
    window.removeEventListener("touchstart", onGesture);
  };
  window.addEventListener("pointerdown", onGesture);
  window.addEventListener("keydown", onGesture);
  window.addEventListener("touchstart", onGesture);
}

/** Game-menu blips. Respects the sound toggle from SettingsContext; no-op before first user gesture. */
export const useSfx = () => {
  const { sound } = useSettings();

  return useCallback(
    (name: SfxName, enabled = sound) => {
      if (!enabled || !unlocked || !ctx) return;
      const buf = buffers.get(name);
      if (!buf) return;
      const source = ctx.createBufferSource();
      source.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.value = GAIN;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    },
    [sound],
  );
};
