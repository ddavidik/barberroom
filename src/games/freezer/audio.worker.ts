import { createTrackSamples } from "./audio";

self.onmessage = (event: MessageEvent<number>) => {
  const samples = createTrackSamples(event.data);
  self.postMessage(samples, { transfer: [samples.buffer] });
};
