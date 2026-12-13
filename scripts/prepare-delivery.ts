import { canonicalUrl, indexablePages } from "../src/domain/seo";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { securityHeaders, contentSecurityPolicy } from "../src/server/security";

const output = "dist/client";
const blocks: string[] = [];
const headerBlock = (path: string, headers: Record<string, string>) =>
  `${path}\n${Object.entries(headers)
    .map(([name, value]) => `  ${name}: ${value}`)
    .join("\n")}`;
blocks.push(headerBlock("/*", securityHeaders));
for await (const path of new Bun.Glob("**/*.html").scan(output)) {
  const html = await readFile(`${output}/${path}`, "utf8");
  const scriptHashes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attributes, body]) => !/\bsrc\s*=/.test(attributes!) && body?.trim())
    .map(
      ([, , body]) =>
        `'sha256-${createHash("sha256").update(body!.replace(/\r\n?/g, "\n").replace(/\0/g, "\uFFFD")).digest("base64")}'`,
    );
  const route =
    path === "index.html" ? "/" : `/${path.replace(/\/index\.html$/, "").replace(/\.html$/, "")}`;
  const headers = {
    "Cache-Control": "public, max-age=0, must-revalidate",
    "Content-Security-Policy-Report-Only": contentSecurityPolicy([...new Set(scriptHashes)]),
  };
  blocks.push(headerBlock(route, headers));
  if (route !== "/") blocks.push(headerBlock(`${route}/`, headers));
}
for (const path of ["/assets/*", "/images/optimized/*", "/fonts/optimized/*"]) {
  blocks.push(headerBlock(path, { "Cache-Control": "public, max-age=31536000, immutable" }));
}
await writeFile(`${output}/_headers`, `${blocks.join("\n\n")}\n`);
console.log("Prepared static CSP hashes and versioned asset caching");

await writeFile(
  `${output}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.values(indexablePages)
    .map((path) => `<url><loc>${canonicalUrl(path)}</loc></url>`)
    .join("")}</urlset>
`,
);
await writeFile(
  `${output}/robots.txt`,
  `User-agent: *
Allow: /
Sitemap: ${canonicalUrl("/sitemap.xml")}
`,
);
