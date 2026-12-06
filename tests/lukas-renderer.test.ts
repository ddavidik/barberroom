import { expect, test } from "bun:test";
import sharp from "sharp";
import artwork from "../src/generated/artwork.json";
import site from "../content/site.json";
import { createRun } from "../src/games/lukas/engine";
import { drawMoor } from "../src/games/lukas/renderer";

for (const asset of ["lukas-person", "lukas-whistle"] as const)
  for (const variant of artwork[asset].srcSet.split(", ")) {
    const [path] = variant.split(" ");
    test(`Lukáš remains visible with delivered sprite ${path}`, async () => {
      const { width, height } = await sharp(`public${path}`).metadata();
      const sprite = { naturalWidth: width, naturalHeight: height } as HTMLImageElement;
      const draws: unknown[][] = [];
      const ctx = new Proxy({} as CanvasRenderingContext2D, {
        get: (_, property) => {
          if (property === "drawImage") return (...args: unknown[]) => draws.push(args);
          return () => {};
        },
      });
      const run = createRun(42);
      run.phase = "running";
      run.walking = true;
      run.pulse = asset === "lukas-whistle" ? 0.5 : 0;
      drawMoor(ctx, run, sprite, sprite, false, site.cs.lukasGame);

      expect(draws).toHaveLength(1);
      const [, x, y, cropWidth, cropHeight] = draws[0] as [
        HTMLImageElement,
        number,
        number,
        number,
        number,
      ];
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + cropWidth).toBeLessThanOrEqual(width!);
      expect(y + cropHeight).toBeLessThanOrEqual(height!);
      const { channels } = await sharp(`public${path}`)
        .extract({
          left: Math.floor(x),
          top: Math.floor(y),
          width: Math.floor(cropWidth),
          height: Math.floor(cropHeight),
        })
        .stats();
      expect(channels[3]?.max).toBe(255);
    });
  }
