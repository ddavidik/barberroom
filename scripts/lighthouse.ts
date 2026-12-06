import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const baseUrl = process.env.TEST_BASE_URL ?? "http://127.0.0.1:4173";
const output = process.env.LIGHTHOUSE_OUTPUT ?? "test-results/lighthouse";
const html = await readFile("dist/client/index.html", "utf8");
const buildFingerprint = createHash("sha256").update(html).digest("hex");
const clientEntry = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
if (!clientEntry) throw new Error("Missing production client entry");
const routes = [
  ["home", "/"],
  ["barbers", "/barbers"],
  ["book-filas", "/book?barber=filas"],
  ["book-lukas", "/book?barber=lukas"],
  ["book-freezer", "/book?barber=freezer"],
  ["filas", "/hry/filas"],
  ["lukas", "/hry/lukas"],
  ["freezer", "/hry/freezer"],
] as const;
const categoryNames = ["performance", "accessibility", "best-practices", "seo"] as const;
type Category = (typeof categoryNames)[number];
type Report = {
  requestedUrl: string;
  lighthouseVersion: string;
  fetchTime: string;
  userAgent: string;
  configSettings: unknown;
  categories: Record<Category, { score: number }>;
  audits: Record<string, { numericValue?: number; details?: { items?: { url?: string }[] } }>;
};
const measuredValue = (report: Report, audit: string) => {
  const value = report.audits[audit]?.numericValue;
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new Error(`Missing Lighthouse metric: ${audit}`);
  return value;
};
const summaries = [];
await mkdir(output, { recursive: true });
for (const profile of ["mobile", "desktop"])
  for (const [name, path] of routes) {
    if (
      process.env.LIGHTHOUSE_FILTER &&
      !`${profile}/${name}`.includes(process.env.LIGHTHOUSE_FILTER)
    )
      continue;
    const runs: Report[] = [];
    for (let run = 1; run <= 3; run++) {
      const file = `${output}/${profile}-${name}-${run}.json`;
      if (process.env.LIGHTHOUSE_RESUME === "1") {
        const cached: Report | undefined = await readFile(file, "utf8")
          .then((body) => JSON.parse(body))
          .catch(() => undefined);
        const isSameBuild = cached?.audits["network-requests"]?.details?.items?.some(
          (item) => item.url && new URL(item.url).pathname === clientEntry,
        );
        if (
          cached?.lighthouseVersion === "13.5.0" &&
          cached.requestedUrl === new URL(path, baseUrl).href &&
          isSameBuild &&
          categoryNames.every((key) => typeof cached.categories?.[key]?.score === "number")
        ) {
          console.log(
            `${profile}/${name}: retain completed cold run ${run}/3 from same client artifact`,
          );
          runs.push(cached);
          continue;
        }
      }
      const args = [
        "bunx",
        "lighthouse@13.5.0",
        new URL(path, baseUrl).href,
        "--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage",
        "--only-categories=performance,accessibility,best-practices,seo",
        "--output=json",
        `--output-path=${file}`,
        "--quiet",
      ];
      if (profile === "desktop") args.push("--preset=desktop");
      console.log(`${profile}/${name}: cold run ${run}/3`);
      for (let attempt = 0; attempt < 2; attempt++) {
        const child = Bun.spawn(args, { stdout: "ignore", stderr: "pipe" });
        const [status, error] = await Promise.all([
          child.exited,
          new Response(child.stderr).text(),
        ]);
        if (!status) break;
        if (attempt === 0 && /Target closed|Session closed/.test(error)) {
          console.log(
            `${profile}/${name}: browser infrastructure closed; retry cold run ${run} once`,
          );
          continue;
        }
        throw new Error(`Lighthouse failed: ${error}`);
      }
      const report: Report = JSON.parse(await readFile(file, "utf8"));
      runs.push(report);
    }
    const median = (values: number[]) => [...values].sort((a, b) => a - b)[1]!;
    const categories = Object.fromEntries(
      categoryNames.map((key) => [
        key,
        {
          median: Math.round(median(runs.map((r) => r.categories[key].score)) * 100),
          worst: Math.round(Math.min(...runs.map((r) => r.categories[key].score)) * 100),
        },
      ]),
    );
    const metrics = Object.fromEntries(
      [
        "largest-contentful-paint",
        "cumulative-layout-shift",
        "total-blocking-time",
        "total-byte-weight",
      ].map((key) => [
        key,
        {
          median: median(runs.map((r) => measuredValue(r, key))),
          worst: Math.max(...runs.map((r) => measuredValue(r, key))),
        },
      ]),
    );
    summaries.push({ profile, name, path, categories, metrics, settings: runs[0]!.configSettings });
    await writeFile(
      `${output}/summary.json`,
      JSON.stringify(
        {
          environment: {
            baseUrl,
            buildFingerprint,
            lighthouse: runs[0]!.lighthouseVersion,
            userAgent: runs[0]!.userAgent,
            coldRuns: 3,
            source:
              "Generated Netlify function/static preview; gzip static assets. Production CDN unverified.",
          },
          pages: summaries,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(`${profile}/${name}: ${JSON.stringify(categories)}`);
  }
