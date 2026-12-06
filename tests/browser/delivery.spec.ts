import { test, expect } from "@playwright/test";
import site from "../../content/site.json" with { type: "json" };
import artwork from "../../src/generated/artwork.json" with { type: "json" };

test("canonical URLs, noindex booking and sitemap describe the same index policy", async ({
  page,
  request,
}) => {
  for (const path of [
    "/?screen=games",
    "/barbers?barber=lukas",
    "/hry/filas?from=barbers",
    "/hry/lukas",
    "/hry/freezer",
  ]) {
    await page.goto(path);
    await expect(page.locator("main[data-interactive=true]")).toBeVisible();
    const canonical = new URL(path, site.seo.siteUrl);
    canonical.search = "";
    await expect(page.locator("link[rel=canonical]")).toHaveCount(1);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", canonical.href);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      canonical.href,
    );
    await expect(page.locator("meta[name=description]")).toHaveCount(1);
  }
  for (const barber of ["filas", "lukas", "freezer"]) {
    const response = await request.get(`/book?barber=${barber}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("noindex, follow");
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<loc>/g)).toHaveLength(5);
  for (const [, url] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g))
    expect(url).not.toMatch(/\?|\/book/);
  await page.goto("/");
  const business = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}",
  );
  expect(business.address.streetAddress).toBe(site.cs.business.streetAddress);
  expect(business).not.toHaveProperty("aggregateRating");
  const missing = await request.get("/not-a-page");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["x-robots-tag"]).toBe("noindex");
  expect(await missing.text()).toContain(site.seo.pages.notFound.title);
});

test("generated static policy and SSR nonce allow navigation, worker and sound", async ({
  page,
  request,
}) => {
  const violations: string[] = [];
  await page.exposeFunction("recordCspViolation", (directive: string) =>
    violations.push(directive),
  );
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      void (
        window as unknown as { recordCspViolation: (value: string) => Promise<void> }
      ).recordCspViolation(
        `${event.documentURI}: ${event.effectiveDirective}: ${event.blockedURI} line ${event.lineNumber} sample ${event.sample}`,
      );
    });
  });
  const home = await request.get("/");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
  expect(home.headers()["content-security-policy-report-only"]).toContain("'sha256-");
  const image = await request.get(artwork.logo.src);
  expect(image.headers()["cache-control"]).toContain("immutable");
  const booking = await request.get("/book?barber=filas");
  expect(booking.headers()["cache-control"]).toBe("private, no-store");
  expect(booking.headers()["content-security-policy-report-only"]).toContain("'nonce-");
  await page.goto("/?screen=menu");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  await page.getByRole("button", { name: "Hry", exact: true }).click();
  await page.getByRole("link", { name: /Cold Beats/ }).click();
  await page.getByRole("button", { name: /Pustit beat/ }).click();
  await page.getByRole("button", { name: /^Zvuk:/ }).click();
  await expect(page.locator(".skate-countdown")).toBeHidden({ timeout: 5000 });
  await page.getByRole("button", { name: /^Pauza/ }).click();
  await page.goto("/book?barber=lukas");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  expect(violations).toEqual([]);
});
