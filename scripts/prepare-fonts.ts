import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";

await rm("public/fonts/optimized", { recursive: true, force: true });
await mkdir("public/fonts/optimized", { recursive: true });
const fonts = [
  {
    key: "heading",
    source: "TT Octosquares Trial Variable.woff",
    family: "TT Octosquares Trial",
    format: "woff",
    weight: "100 900",
    extension: "woff",
  },
  {
    key: "wordmark",
    source: "Nunito-ExtraLight.woff2",
    family: "Nunito",
    format: "woff2",
    weight: "200",
    extension: "woff2",
  },
];
const manifest: Record<string, string> = {};
const rules: Record<string, string> = {};
for (const font of fonts) {
  const source = await readFile(`public/fonts/${font.source}`);
  const hash = createHash("sha256").update(source).digest("hex").slice(0, 12);
  const path = `/fonts/optimized/${font.key}-${hash}.${font.extension}`;
  await writeFile(`public${path}`, source);
  manifest[font.key] = path;
  rules[font.key] =
    `@font-face { font-family: "${font.family}"; font-style: normal; font-weight: ${font.weight}; font-display: swap; src: url("${path}") format("${font.format}"); }`;
}
await writeFile("src/generated/fonts.json", `${JSON.stringify(manifest, null, 2)}\n`);
await writeFile("src/styles/fonts.css", `${rules.wordmark}\n`);

await writeFile("src/styles/heading-font.css", `${rules.heading}\n`);
