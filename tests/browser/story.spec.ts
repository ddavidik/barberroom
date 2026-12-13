import { test, expect } from "@playwright/test";
import site from "../../content/site.json" with { type: "json" };

const opening = site.cs.about.paragraphs[0]!.match(/^.*?[.!?](?=\s|$)/u)![0];

test("story intro finishes without moving copy and replays after reload", async ({ page }) => {
  const time = new Date("2026-10-22T12:00:00Z");
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 1));
  await page.goto("/?screen=about");
  await expect(page.locator('main[data-interactive="true"]')).toBeVisible();

  const intro = page.locator(".story-intro");
  const prose = page.locator(".arcade-prose");
  await expect(intro).toHaveAttribute("data-typing", "true");
  await expect(intro.locator(".sr-only")).toHaveText(opening);
  await expect(intro.locator(".story-intro-visual")).toHaveAttribute("aria-hidden", "true");
  await expect(prose.locator("p").last()).toHaveText(site.cs.about.paragraphs.at(-1)!);
  const height = await prose.evaluate((element) => element.getBoundingClientRect().height);
  const booking = page.getByRole("link", { name: "Rezervovat", exact: true });
  await booking.click({ trial: true });

  await page.clock.runFor(1100);
  await expect(intro).not.toHaveAttribute("data-typing", "true");
  expect(await prose.evaluate((element) => element.getBoundingClientRect().height)).toBeCloseTo(
    height,
    1,
  );
  await expect(intro.locator(".story-intro-character").first()).toHaveCSS("opacity", "1");
  await page.reload();
  await expect(page.locator('main[data-interactive="true"]')).toBeVisible();
  await expect(intro).toHaveAttribute("data-typing", "true");
  await page.clock.runFor(1100);
  await expect(intro).not.toHaveAttribute("data-typing", "true");
});

test("reduced motion shows the complete static opening", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?screen=about");
  await expect(page.locator('main[data-interactive="true"]')).toBeVisible();
  const intro = page.locator(".story-intro");
  await expect(intro).not.toHaveAttribute("data-typing", "true");
  for (const character of await intro.locator(".story-intro-character").all()) {
    await expect(character).toHaveCSS("opacity", "1");
    await expect(character).toHaveCSS("animation-name", "none");
  }
});

test("story and reservation remain readable without JavaScript", async ({ browser, page }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: page.viewportSize(),
  });
  const staticPage = await context.newPage();
  await staticPage.goto("/?screen=about");
  await expect(staticPage.locator(".story-intro-visual")).toHaveText(opening);
  for (const character of await staticPage.locator(".story-intro-character").all())
    await expect(character).toHaveCSS("opacity", "1");
  await expect(staticPage.locator(".arcade-prose p").last()).toHaveText(
    site.cs.about.paragraphs.at(-1)!,
  );
  await expect(staticPage.getByRole("link", { name: "Rezervovat", exact: true })).toHaveAttribute(
    "href",
    "/barbers",
  );
  await context.close();
});
