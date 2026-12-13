import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { disposeSfx, playSfx, setSfxEnabled } from "../src/audio/sfx";

const contexts: FakeAudioContext[] = [];
const originalAudioContext = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const createSource = () => ({
  buffer: null,
  connect: mock(),
  disconnect: mock(),
  start: mock(),
  stop: mock(),
  onended: null,
});

class FakeAudioContext {
  state = "running";
  destination = {};
  sources: ReturnType<typeof createSource>[] = [];
  resume = mock(async () => {});
  close = mock(async () => {});
  decodeAudioData = mock(async () => ({}) as AudioBuffer);
  createGain = () => ({ gain: { value: 0 }, connect: mock(), disconnect: mock() });
  createBufferSource = () => {
    const source = createSource();
    this.sources.push(source);
    return source;
  };
  constructor() {
    contexts.push(this);
  }
}

beforeEach(() => {
  contexts.length = 0;
  Object.defineProperty(globalThis, "AudioContext", {
    value: FakeAudioContext,
    configurable: true,
  });
  spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(async () => new Response(new ArrayBuffer(1)), { preconnect: mock() }),
  );
  spyOn(Math, "random").mockReturnValue(0.999);
});

afterEach(() => {
  disposeSfx();
  mock.restore();
  if (originalAudioContext) Object.defineProperty(globalThis, "AudioContext", originalAudioContext);
  else Reflect.deleteProperty(globalThis, "AudioContext");
});

test("muted gestures create no audio context or network requests", () => {
  for (const name of ["select", "toggleOn", "toggleOff", "glitch"] as const) playSfx(name);
  expect(contexts).toHaveLength(0);
  expect(fetch).not.toHaveBeenCalled();
});

test("pinned CDN sounds play one down sample, while the portal retains its local sound", async () => {
  setSfxEnabled(true);
  for (const [name, file, offset] of [
    ["select", "ps5-double.mp3", 8],
    ["confirm", "ps5-double.mp3", 8],
    ["back", "sd-squelchy.mp3", 6],
    ["toggleOn", "guitar-toggle-on.mp3", 6],
    ["toggleOff", "guitar-toggle-off.mp3", 6],
  ] as const) {
    playSfx(name);
    await settle();
    expect(fetch).toHaveBeenCalledWith(
      `https://cdn.jsdelivr.net/npm/button-sounds@1.0.2/assets/${file}`,
    );
    expect(contexts[0]!.sources.at(-1)!.start).toHaveBeenCalledWith(0, offset, 0.19);
  }
  expect(fetch).toHaveBeenCalledTimes(4);
  playSfx("glitch");
  await settle();
  expect(fetch).toHaveBeenCalledWith("/sfx/glitch.ogg");
  expect(contexts[0]!.sources.at(-1)!.start).toHaveBeenCalledWith();
});

test("failed shared loads retry on the next gesture", async () => {
  const request = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response(new ArrayBuffer(1)));
  setSfxEnabled(true);
  playSfx("select");
  playSfx("confirm");
  await settle();
  expect(request).toHaveBeenCalledTimes(1);
  expect(contexts[0]!.sources).toHaveLength(0);
  playSfx("select");
  await settle();
  expect(request).toHaveBeenCalledTimes(2);
  expect(contexts[0]!.sources).toHaveLength(1);
});

test("cached clicks start before navigation can unmount their caller", async () => {
  setSfxEnabled(true);
  playSfx("select");
  await settle();
  let mounted = true;
  playSfx("confirm", () => mounted);
  mounted = false;
  expect(contexts[0]!.sources).toHaveLength(2);
  expect(contexts[0]!.resume).toHaveBeenCalledTimes(1);
});

test("re-enabling cannot revive a gesture that was loading before mute", async () => {
  let release!: (response: Response) => void;
  spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve;
        }),
      { preconnect: mock() },
    ),
  );
  setSfxEnabled(true);
  playSfx("select");
  setSfxEnabled(false);
  setSfxEnabled(true);
  release(new Response(new ArrayBuffer(1)));
  await settle();
  expect(contexts[0]!.sources).toHaveLength(0);
  playSfx("select");
  await settle();
  expect(contexts[0]!.sources).toHaveLength(1);
});

test("sound switches acknowledge on and off once; ordinary toggles still respect mute", async () => {
  setSfxEnabled(true, true);
  await settle();
  expect(contexts[0]!.sources).toHaveLength(1);
  setSfxEnabled(false, true);
  playSfx("toggleOff");
  await settle();
  expect(contexts[0]!.sources[0]!.stop).toHaveBeenCalledTimes(1);
  expect(contexts[0]!.sources).toHaveLength(2);
  setSfxEnabled(false, true);
  await settle();
  expect(contexts[0]!.sources).toHaveLength(2);
});

test("unmounted callers and disposed contexts cannot play late audio", async () => {
  setSfxEnabled(true);
  playSfx("select", () => false);
  await settle();
  expect(contexts[0]!.sources).toHaveLength(0);
  playSfx("back");
  disposeSfx();
  await settle();
  expect(contexts[0]!.sources).toHaveLength(0);
  expect(contexts[0]!.close).toHaveBeenCalledTimes(1);
  setSfxEnabled(true);
  playSfx("select");
  await settle();
  expect(contexts).toHaveLength(2);
  expect(contexts[1]!.sources).toHaveLength(1);
  expect(fetch).toHaveBeenCalledTimes(3);
});
