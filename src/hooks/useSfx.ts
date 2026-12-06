import { useCallback, useEffect, useRef } from "react";
import { useSettings } from "~/context/SettingsContext";

export type SfxName = "select" | "back" | "confirm" | "glitch";
const files: Record<SfxName, string> = {
  select: "/sfx/click3.ogg",
  back: "/sfx/rollover4.ogg",
  confirm: "/sfx/rollover4.ogg",
  glitch: "/sfx/glitch.ogg",
};
let context: AudioContext | null = null;
let consumers = 0;
const buffers = new Map<string, AudioBuffer>();
const loads = new Map<string, Promise<AudioBuffer>>();
const sources = new Set<AudioBufferSourceNode>();
const load = (audio: AudioContext, path: string) => {
  const cached = buffers.get(path);
  if (cached) return Promise.resolve(cached);
  const pending = loads.get(path);
  if (pending) return pending;
  const request = fetch(path)
    .then((response) => {
      if (!response.ok) throw new Error(`Sound unavailable: ${path}`);
      return response.arrayBuffer();
    })
    .then((data) => audio.decodeAudioData(data))
    .then((buffer) => {
      if (context === audio) buffers.set(path, buffer);
      return buffer;
    })
    .finally(() => {
      if (loads.get(path) === request) loads.delete(path);
    });
  loads.set(path, request);
  return request;
};
const silence = () => {
  for (const source of sources) {
    try {
      source.stop();
    } catch {}
  }
  sources.clear();
};
const playBuffer = (audio: AudioContext, buffer: AudioBuffer) => {
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  gain.gain.value = 0.15;
  source.buffer = buffer;
  source.connect(gain);
  gain.connect(audio.destination);
  sources.add(source);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    sources.delete(source);
  };
  source.start();
};
export const useSfx = () => {
  const { sound } = useSettings();
  const preference = useRef(sound);
  const mounted = useRef(false);
  preference.current = sound;
  useEffect(() => {
    mounted.current = true;
    consumers++;
    return () => {
      mounted.current = false;
      if (--consumers === 0) {
        silence();
        const previous = context;
        context = null;
        buffers.clear();
        loads.clear();
        void previous?.close().catch(() => {});
      }
    };
  }, []);
  useEffect(() => {
    if (!sound) silence();
  }, [sound]);
  return useCallback((name: SfxName, enabled = preference.current) => {
    if (!enabled) return;
    try {
      const audio = context ?? new AudioContext();
      context = audio;
      void Promise.all([audio.resume(), load(audio, files[name])])
        .then(([, buffer]) => {
          if (
            mounted.current &&
            preference.current &&
            context === audio &&
            audio.state === "running"
          )
            playBuffer(audio, buffer);
        })
        .catch(() => {});
    } catch {}
  }, []);
};
