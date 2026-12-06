import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import exceptions from "../security-audit-exceptions.json";

const output = process.env.DEPENDENCY_AUDIT_OUTPUT ?? "test-results/dependency-audit.json";
const child = Bun.spawn(["bun", "audit", "--json"], { stdout: "pipe", stderr: "pipe" });
const [status, body, error] = await Promise.all([
  child.exited,
  new Response(child.stdout).text(),
  new Response(child.stderr).text(),
]);
const audit: Record<string, { url: string; severity: string }[]> = JSON.parse(body);
if (status && !Object.keys(audit).length) throw new Error(error || "Dependency audit failed");
await mkdir(dirname(output), { recursive: true });
await writeFile(output, body + "\n");
const allowed: Record<string, string[]> = exceptions.advisories;
const unreviewed = Object.entries(audit).flatMap(([name, issues]) =>
  issues
    .filter((issue) => !allowed[name]?.includes(issue.url))
    .map((issue) => `${name}: ${issue.severity} ${issue.url}`),
);
if (Object.keys(audit).length && Date.now() >= Date.parse(exceptions.expires))
  throw new Error("Dependency exception review expired");
if (unreviewed.length) throw new Error(unreviewed.join("\n"));
console.log(
  `${Object.keys(audit).length} documented dependency findings; no unreviewed advisories`,
);
