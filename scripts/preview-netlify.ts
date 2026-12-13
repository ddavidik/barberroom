import { resolve, sep } from "node:path";
import { readFile } from "node:fs/promises";

const handlerPath = "../.netlify/v1/functions/server.mjs";
const { default: handleRequest } = await import(handlerPath);
const output = resolve("dist/client");
const policy = await readFile(`${output}/_headers`, "utf8");
const rules = policy
  .trim()
  .split(/\n\s*\n/)
  .map((block) => {
    const [path, ...lines] = block.split("\n");
    return {
      path: path!,
      headers: lines.map((line) => {
        const separator = line.indexOf(":");
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()] as const;
      }),
    };
  });
const staticFile = async (pathname: string) => {
  const path = resolve(output, `.${decodeURIComponent(pathname)}`);
  if (path !== output && !path.startsWith(`${output}${sep}`)) return;
  for (const candidate of [path, `${path}/index.html`]) {
    const file = Bun.file(candidate);
    if ((await file.exists()) && (await file.stat()).isFile()) return file;
  }
};
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 4173,
  fetch: async (request) => {
    const pathname = new URL(request.url).pathname;
    const file = await staticFile(pathname);
    if (!file) return handleRequest(request);
    const headers = new Headers({
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=0, must-revalidate",
    });
    for (const rule of rules) {
      const matches = rule.path.endsWith("*")
        ? pathname.startsWith(rule.path.slice(0, -1))
        : rule.path === pathname;
      if (matches) for (const [name, value] of rule.headers) headers.set(name, value);
    }
    if (
      request.headers.get("accept-encoding")?.includes("gzip") &&
      /^(text\/|application\/(javascript|json|xml)|font\/woff)/.test(file.type)
    ) {
      headers.set("Content-Encoding", "gzip");
      headers.set("Vary", "Accept-Encoding");
      return new Response(Bun.gzipSync(new Uint8Array(await file.arrayBuffer())), { headers });
    }
    return new Response(file, { headers });
  },
});
console.log(`Generated Netlify handler + static policy preview at ${server.url}`);
