import { afterEach, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";

const temporaryDirectories: string[] = [];
const check = async (body: string, status = 0, error = "") => {
  const directory = await mkdtemp(join(tmpdir(), "barberroom-audit-"));
  temporaryDirectories.push(directory);
  const fixture = join(directory, "audit.json");
  const output = join(directory, "evidence", "audit.json");
  await writeFile(fixture, body);
  await writeFile(
    join(directory, "bun"),
    '#!/bin/sh\ncat "$AUDIT_FIXTURE"\nprintf "%s" "$AUDIT_ERROR" >&2\nexit "$AUDIT_STATUS"\n',
    { mode: 0o755 },
  );
  const child = Bun.spawn(
    [process.execPath, resolve(import.meta.dir, "../scripts/check-dependencies.ts")],
    {
      env: {
        ...process.env,
        PATH: `${directory}${delimiter}${process.env.PATH}`,
        AUDIT_FIXTURE: fixture,
        AUDIT_ERROR: error,
        AUDIT_STATUS: String(status),
        DEPENDENCY_AUDIT_OUTPUT: output,
      },
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { exitCode, stdout, stderr, output };
};

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

test("clean dependency audits pass and save evidence without a calendar deadline", async () => {
  const result = await check("{}");
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain("No dependency advisories");
  expect(await readFile(result.output, "utf8")).toBe("{}\n");
});

test("all advisories fail with their package, severity and URL, including previously exempt ones", async () => {
  const body = JSON.stringify({
    "node-forge": [{ severity: "high", url: "https://github.com/advisories/GHSA-86w9-cpqp-85rv" }],
    example: [{ severity: "low", url: "https://example.com/advisory" }],
  });
  const result = await check(body, 1);
  expect(result.exitCode).not.toBe(0);
  expect(result.stderr).toContain(
    "node-forge: high https://github.com/advisories/GHSA-86w9-cpqp-85rv",
  );
  expect(result.stderr).toContain("example: low https://example.com/advisory");
  expect(await readFile(result.output, "utf8")).toBe(`${body}\n`);
});

test("a failed audit with an empty report cannot pass", async () => {
  const result = await check("{}", 1, "Registry unavailable");
  expect(result.exitCode).not.toBe(0);
  expect(result.stderr).toContain("Registry unavailable");
});

test("missing audit output reports the underlying failure", async () => {
  const result = await check("", 1, "Registry timeout");
  expect(result.exitCode).not.toBe(0);
  expect(result.stderr).toContain("Registry timeout");
});
