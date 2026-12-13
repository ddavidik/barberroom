import { existsSync } from "node:fs";
import assert from "node:assert/strict";

const handlerPath = "../.netlify/v1/functions/server.mjs";
const { default: handler, config } = await import(handlerPath);
assert.equal(config.preferStatic, true);
assert.equal(existsSync("dist/client/book/index.html"), false);
for (const [id, name] of [
  ["filas", "Filas"],
  ["lukas", "Lukáš"],
  ["freezer", "Freezer"],
]) {
  const response = await handler(
    new Request(`https://barberroomprague.netlify.app/book?barber=${id}`),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("netlify-cdn-cache-control"), "no-store");
  const policy = response.headers.get("content-security-policy-report-only");
  const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce);
  const html = await response.text();
  assert.ok(html.includes(`nonce="${nonce}"`));
  for (const script of html.matchAll(/<script\b([^>]*)>/g))
    assert.ok(script[1]?.includes(`nonce="${nonce}"`));
  assert.ok(html.includes(name!) && html.includes("service-list"));
  console.log(`Netlify handler SSR /book?barber=${id}: content present`);
}
for (const path of ["/book", "/book?barber=invalid"]) {
  const response = await handler(new Request(`https://barberroomprague.netlify.app${path}`));
  assert.ok(response.status >= 300 && response.status < 400);
  assert.ok(response.headers.get("location")?.endsWith("/barbers"));
}
for (const id of ["filas", "lukas", "freezer"]) {
  const response = await handler(new Request(`https://barberroomprague.netlify.app/hry/${id}`));
  assert.equal(response.status, 200);
}
console.log("Netlify route checks passed");
