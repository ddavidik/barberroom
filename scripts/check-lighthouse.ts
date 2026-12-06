import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const output = process.env.LIGHTHOUSE_OUTPUT ?? "test-results/lighthouse";
type Stats = { median: number; worst: number };
type Page = {
  profile: string;
  name: string;
  categories: Record<string, Stats>;
  metrics: Record<string, Stats>;
};
const summary: { pages: Page[] } = JSON.parse(await readFile(`${output}/summary.json`, "utf8"));
assert.equal(summary.pages.length, 16, "Eight routes, mobile and desktop, must be audited");
const failures: string[] = [];
for (const page of summary.pages) {
  const check = (valid: boolean, message: string) => {
    if (!valid) failures.push(`${page.profile}/${page.name}: ${message}`);
  };
  check(
    page.categories.performance!.median >= 95 && page.categories.performance!.worst >= 90,
    "Performance median <95 or worst <90",
  );
  for (const category of [
    "accessibility",
    "best-practices",
    ...(page.name.startsWith("book-") ? [] : ["seo"]),
  ])
    check(page.categories[category]!.worst === 100, `${category} <100`);
  if (page.profile === "mobile") {
    for (const [metric, budget] of [
      ["largest-contentful-paint", 2500],
      ["cumulative-layout-shift", 0.1],
      ["total-blocking-time", 200],
    ] as const)
      check(page.metrics[metric]!.median <= budget, `${metric} above ${budget}`);
    if (page.name === "barbers")
      check(page.metrics["total-byte-weight"]!.worst < 1_000_000, "Roster transfer exceeds 1 MB");
  }
}
if (failures.length) throw new Error(failures.join("\n"));
console.log("Lighthouse route/profile score and mobile transfer/paint budgets pass");
