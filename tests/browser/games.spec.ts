import { test, expect } from "@playwright/test";

// Valid silent audio keeps network and Web Audio behavior deterministic offline.
const sprite = Buffer.alloc(44 + 8000 * 9 * 2);
sprite.write("RIFF", 0);
sprite.writeUInt32LE(sprite.length - 8, 4);
sprite.write("WAVEfmt ", 8);
sprite.writeUInt32LE(16, 16);
sprite.writeUInt16LE(1, 20);
sprite.writeUInt16LE(1, 22);
sprite.writeUInt32LE(8000, 24);
sprite.writeUInt32LE(16000, 28);
sprite.writeUInt16LE(2, 32);
sprite.writeUInt16LE(16, 34);
sprite.write("data", 36);
sprite.writeUInt32LE(sprite.length - 44, 40);
const audioResponse = {
  body: sprite,
  contentType: "audio/wav",
  headers: { "Access-Control-Allow-Origin": "*" },
};

test.beforeEach(async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/npm/button-sounds@1.0.2/assets/*.mp3", (route) =>
    route.fulfill(audioResponse),
  );
});

test("games sleep while ready/paused and resume via countdown", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    Object.assign(window, { gameFrames: 0 });
    window.requestAnimationFrame = (callback) =>
      request((time) => {
        (window as unknown as { gameFrames: number }).gameFrames++;
        callback(time);
      });
  });
  for (const [id, start] of [
    ["filas", "Jdeme na to"],
    ["lukas", "Vyrazit do vřesu"],
    ["freezer", "Pustit beat"],
  ]) {
    await page.goto(`/hry/${id}`);
    await expect(page.locator("main[data-interactive=true]")).toBeVisible();
    const startButton = page.getByRole("button", { name: new RegExp(start!) });
    await expect(startButton).toBeVisible();
    await page.waitForTimeout(300);
    const count = await page.evaluate(
      () => (window as unknown as { gameFrames: number }).gameFrames,
    );
    await page.waitForTimeout(500);
    expect(
      (await page.evaluate(() => (window as unknown as { gameFrames: number }).gameFrames)) - count,
    ).toBeLessThan(3);
    await startButton.click();
    await expect(page.locator(".skate-countdown")).toBeVisible();
    await expect(page.locator(".skate-countdown")).toBeHidden({ timeout: 5000 });
    const pause = page.getByRole("button", { name: /^Pauza/ });
    await expect(pause).toBeEnabled();
    await pause.click();
    await expect(page.getByRole("button", { name: /^(Pokračovat|Už jedu!)/ })).toBeVisible();
    await page.waitForTimeout(200);
    const stopped = await page.evaluate(
      () => (window as unknown as { gameFrames: number }).gameFrames,
    );
    await page.waitForTimeout(400);
    expect(
      (await page.evaluate(() => (window as unknown as { gameFrames: number }).gameFrames)) -
        stopped,
    ).toBeLessThan(3);
    await page.getByRole("button", { name: /^(Pokračovat|Už jedu!)/ }).click();
    await expect(page.locator(".skate-countdown")).toBeVisible();
  }
});

test("asset errors offer a retry and booking stays independent", async ({ page }) => {
  await page.route("**/images/optimized/freezer-person-*.webp", (route) => route.abort());
  await page.goto("/hry/freezer");
  await expect(page.getByRole("alert")).toContainText("Freezer se nenačetl");
  await page.unroute("**/images/optimized/freezer-person-*.webp");
  await page.getByRole("button", { name: "Načíst znovu" }).click();
  await expect(page.getByRole("button", { name: /Pustit beat/ })).toBeVisible();
});

test("muted gestures and Cold Beats never create audio or workers", async ({ page }) => {
  await page.addInitScript(() => {
    const Audio = window.AudioContext;
    const WorkerClass = window.Worker;
    Object.assign(window, { audioContexts: 0, audioWorkers: 0 });
    window.AudioContext = class extends Audio {
      constructor(...args: ConstructorParameters<typeof Audio>) {
        super(...args);
        (window as unknown as { audioContexts: number }).audioContexts++;
      }
    };
    window.Worker = class extends WorkerClass {
      constructor(...args: ConstructorParameters<typeof WorkerClass>) {
        super(...args);
        (window as unknown as { audioWorkers: number }).audioWorkers++;
      }
    };
  });
  await page.goto("/hry/freezer");
  await expect(page.getByRole("button", { name: /Pustit beat/ })).toBeVisible();
  await page.getByRole("button", { name: /Pustit beat/ }).click();
  await expect(page.locator(".skate-countdown")).toBeHidden({ timeout: 5000 });
  expect(
    await page.evaluate(() => (window as unknown as { audioContexts: number }).audioContexts),
  ).toBe(0);
  expect(
    await page.evaluate(() => (window as unknown as { audioWorkers: number }).audioWorkers),
  ).toBe(0);
  await page.getByRole("button", { name: /^Zvuk:/ }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { audioWorkers: number }).audioWorkers))
    .toBe(1);
  await expect(page.getByRole("button", { name: /^Pauza/ })).toBeEnabled();
});

test("late sound load cannot play after mute and failed loads retry", async ({ page }) => {
  await page.addInitScript(() => {
    const Audio = window.AudioContext;
    Object.assign(window, { startedSounds: 0 });
    window.AudioContext = class extends Audio {
      override createBufferSource() {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        source.start = (...args) => {
          (window as unknown as { startedSounds: number }).startedSounds++;
          start(...args);
        };
        return source;
      }
    };
  });
  let release: (() => void) | undefined;
  let failures = 0;
  await page.route("**/guitar-toggle-on.mp3", async (route) => {
    failures++;
    if (failures === 1) {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      await route.abort();
    } else await route.fulfill(audioResponse);
  });
  await page.goto("/?screen=settings");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  const toggle = page.getByRole("switch", { name: "Zvuk", exact: true });
  await toggle.click();
  await expect.poll(() => failures).toBe(1);
  await toggle.click();
  release!();
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(() => (window as unknown as { startedSounds: number }).startedSounds),
  ).toBe(1); // Only the deliberate guitar-off acknowledgement may play.
  await toggle.click();
  await expect.poll(() => failures).toBe(2);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { startedSounds: number }).startedSounds))
    .toBe(2);
});

test("canvas failure leaves the menu and booking journey usable", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { value: () => null }),
  );
  for (const id of ["filas", "lukas", "freezer"]) {
    await page.goto(`/hry/${id}`);
    await expect(page.getByRole("alert")).toContainText(/plátno/);
    await page.getByRole("link", { name: "Barber Room Prague — domů" }).click();
    await page.getByRole("link", { name: "Rezervovat", exact: true }).click();
    await expect(page.getByRole("link", { name: "Vybrat službu" })).toBeVisible();
  }
});

test("Cold Beats completes without input, sleeps at results and retries", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    Object.assign(window, { resultFrames: 0 });
    window.requestAnimationFrame = (callback) =>
      request((time) => {
        (window as unknown as { resultFrames: number }).resultFrames++;
        callback(time);
      });
  });
  await page.clock.install();
  await page.goto("/hry/freezer");
  await page.getByRole("button", { name: /Pustit beat/ }).click();
  await page.clock.runFor(49_000);
  await expect(page.getByRole("button", { name: /Další pokus/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rezervovat u Freezera/ })).toHaveAttribute(
    "href",
    "/book?barber=freezer",
  );
  const stopped = await page.evaluate(
    () => (window as unknown as { resultFrames: number }).resultFrames,
  );
  await page.clock.runFor(1000);
  expect(
    (await page.evaluate(() => (window as unknown as { resultFrames: number }).resultFrames)) -
      stopped,
  ).toBeLessThan(3);
  await page.getByRole("button", { name: /Další pokus/ }).click();
  await expect(page.locator(".skate-countdown")).toBeVisible();
});

test("200 percent layout remains usable with visible controls and no overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  for (const path of [
    "/?screen=menu",
    "/barbers",
    "/book?barber=filas",
    "/hry/filas",
    "/hry/lukas",
    "/hry/freezer",
  ]) {
    await page.goto(path);
    await expect(page.locator("main[data-interactive=true]")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      640,
    );
    await expect(page.getByRole("link", { name: "Barber Room Prague — domů" })).toBeVisible();
  }
});
