import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const output = process.env.DEPENDENCY_AUDIT_OUTPUT ?? "test-results/dependency-audit.json";
const child = Bun.spawn(["bun", "audit", "--json"], { stdout: "pipe", stderr: "pipe" });
const [status, body, error] = await Promise.all([
  child.exited,
  new Response(child.stdout).text(),
  new Response(child.stderr).text(),
]);
if (!body.trim()) throw new Error(error || "Dependency audit returned no results");
const audit: Record<string, { url: string; severity: string }[]> = JSON.parse(body);
if (status && !Object.keys(audit).length) throw new Error(error || "Dependency audit failed");
await mkdir(dirname(output), { recursive: true });
await writeFile(output, body + "\n");
const findings = Object.entries(audit).flatMap(([name, issues]) =>
  issues.map((issue) => `${name}: ${issue.severity} ${issue.url}`),
);
if (findings.length) throw new Error(findings.join("\n"));
console.log("No dependency advisories");
