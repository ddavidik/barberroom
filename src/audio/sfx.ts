export type SfxName = "select" | "back" | "confirm" | "glitch" | "toggleOn" | "toggleOff";

const CDN = "https://cdn.jsdelivr.net/npm/button-sounds@1.0.2/assets";
const PRESS_DURATION_SECONDS = 0.19;
const sounds: Record<SfxName, { url: string; samples?: number }> = {
  select: { url: `${CDN}/ps5-double.mp3`, samples: 8 },
  confirm: { url: `${CDN}/ps5-double.mp3`, samples: 8 },
  back: { url: `${CDN}/sd-squelchy.mp3`, samples: 6 },
  toggleOn: { url: `${CDN}/guitar-toggle-on.mp3`, samples: 6 },
  toggleOff: { url: `${CDN}/guitar-toggle-off.mp3`, samples: 6 },
  glitch: { url: "/sfx/glitch.ogg" },
};

let context: AudioContext | null = null;
let enabled = false;
let revision = 0;
const buffers = new Map<string, AudioBuffer>();
const loads = new Map<string, Promise<AudioBuffer>>();
const sources = new Set<AudioBufferSourceNode>();

const load = (audio: AudioContext, url: string) => {
  const cached = buffers.get(url);
  if (cached) return Promise.resolve(cached);
  const pending = loads.get(url);
  if (pending) return pending;
  const request = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`Sound unavailable: ${url}`);
      return response.arrayBuffer();
    })
    .then((data) => audio.decodeAudioData(data))
    .then((buffer) => {
      if (context === audio) buffers.set(url, buffer);
      return buffer;
    })
    .finally(() => {
      if (loads.get(url) === request) loads.delete(url);
    });
  loads.set(url, request);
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

const play = (name: SfxName, canPlay = () => true, allowMuted = false) => {
  if (!enabled && !allowMuted) return;
  const requestRevision = revision;
  const sound = sounds[name];
  try {
    const audio = context ?? new AudioContext();
    context = audio;
    const start = (buffer: AudioBuffer) => {
      if (
        !canPlay() ||
        requestRevision !== revision ||
        context !== audio ||
        audio.state !== "running" ||
        (!enabled && !allowMuted)
      )
        return;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.value = 0.25;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(audio.destination);
      sources.add(source);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        sources.delete(source);
      };
      if (sound.samples) {
        // Each sprite starts with silence, then one down/up pair per second.
        const offset = 1 + Math.floor(Math.random() * sound.samples);
        source.start(0, offset, PRESS_DURATION_SECONDS);
      } else source.start();
    };
    const cached = buffers.get(sound.url);
    if (cached && audio.state === "running") {
      start(cached);
      return;
    }
    void Promise.all([audio.resume(), load(audio, sound.url)])
      .then(([, buffer]) => start(buffer))
      .catch(() => {});
  } catch {}
};

export const playSfx = (name: SfxName, canPlay?: () => boolean) => play(name, canPlay);

export const setSfxEnabled = (on: boolean, announce = false) => {
  if (on === enabled) return;
  enabled = on;
  revision++;
  silence();
  if (!announce) return;
  // Only the explicit mute gesture may finish its short off acknowledgement.
  play(on ? "toggleOn" : "toggleOff", undefined, !on);
  if (on && context)
    for (const sound of Object.values(sounds)) void load(context, sound.url).catch(() => {});
};

export const disposeSfx = () => {
  enabled = false;
  revision++;
  silence();
  const previous = context;
  context = null;
  buffers.clear();
  loads.clear();
  void previous?.close().catch(() => {});
};
