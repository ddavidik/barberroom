import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { barbers } from "../src/domain/barbers";

const output = "public/images/optimized";
await rm("public/images/optimized", { recursive: true, force: true });
await mkdir(output, { recursive: true });
await mkdir("src/generated", { recursive: true });
type Asset = { src: string; srcSet: string; width: number; height: number; bytes: number };
const manifest: Record<string, Asset> = {};
const convert = async (key: string, input: Buffer, widths: number[], quality = 80) => {
  const { width, height } = await sharp(input).metadata();
  if (!width || !height) throw new Error(`Missing dimensions: ${key}`);
  const variants = [];
  for (const size of new Set(widths.map((requested) => Math.min(requested, width)))) {
    const buffer = await sharp(input)
      .resize({ width: size })
      .webp({ quality, effort: 5 })
      .toBuffer();
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 12);
    const src = `/images/optimized/${key}-${size}-${hash}.webp`;
    await writeFile(`public${src}`, buffer);
    variants.push({ src, width: size, bytes: buffer.length });
  }
  const fallback = variants.find((v) => v.width >= 320) ?? variants[0]!;
  manifest[key] = {
    src: fallback.src,
    srcSet: variants.map((v) => `${v.src} ${v.width}w`).join(", "),
    width,
    height,
    bytes: fallback.bytes,
  };
};
const foreground = async (source: string, mask?: string) => {
  const raster = await readFile(`public${source}`);
  if (!mask) return raster;
  const { width, height } = await sharp(raster).metadata();
  const silhouette = await sharp(await readFile(`public${mask}`))
    .resize(width, height)
    .png()
    .toBuffer();
  return sharp(raster)
    .ensureAlpha()
    .composite([{ input: silhouette, blend: "dest-in" }])
    .png()
    .toBuffer();
};
await convert(
  "room",
  await readFile(`public${barbers[0]!.artwork.background}`),
  [320, 576, 640, 960],
  60,
);
for (const barber of barbers) {
  const person = await foreground(barber.artwork.foreground, barber.artwork.mask);
  await convert(`${barber.id}-person`, person, [320, 640, 960]);
  await convert(
    `${barber.id}-photo`,
    await readFile(`public${barber.photo}`),
    [160, 240, 320, 640],
  );
}
for (const [key, source, widths] of [
  ["razor", "/images/menu-razor.png", [86, 172]],
  ["logo", "/images/logo-trans.png", [64, 128, 192]],
  ["shop", "/images/shop-graffiti-sign-clean.png", [320, 640]],
  ["lukas-whistle", "/images/lukas-whistle.png", [320, 640]],
  ["filas-kickflip", "/images/filas-kickflip.png", [1600]],
  ["filas-pause", "/images/filas-pause.png", [320, 640]],
  ["filas-deck", "/images/filas-deck.png", [124]],
] as const)
  await convert(key, await readFile(`public${source}`), [...widths]);
await writeFile("src/generated/artwork.json", `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Generated ${Object.keys(manifest).length} responsive assets`);
