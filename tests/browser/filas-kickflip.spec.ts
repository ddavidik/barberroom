import { test, expect } from "@playwright/test";

test("the shop doorway arrives at the rider at 30 seconds and departs in endless mode", async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => {
    Math.random = () => 42 / 4294967296;
    const evidence = { doorX: 0, playerX: 0 };
    Object.assign(window, { filasArrival: evidence });
    let crates: number[] = [];
    let doorX: number | undefined;
    let previousCrate: number | undefined;
    let previousTime = 0;
    let speed = 200;
    CanvasRenderingContext2D.prototype.fillRect = new Proxy(
      CanvasRenderingContext2D.prototype.fillRect,
      {
        apply: (draw, ctx, args: number[]) => {
          if (args[0] === 0 && args[1] === 0 && args[3] === 440) {
            crates = [];
            doorX = undefined;
          }
          if (args[1] === 306 && args[2] === 50 && args[3] === 48) crates.push(args[0]! + 3);
          return Reflect.apply(draw, ctx, args);
        },
      },
    );
    CanvasRenderingContext2D.prototype.translate = new Proxy(
      CanvasRenderingContext2D.prototype.translate,
      {
        apply: (translate, ctx, args: number[]) => {
          if (args[1] === 354) doorX = args[0];
          return Reflect.apply(translate, ctx, args);
        },
      },
    );
    CanvasRenderingContext2D.prototype.drawImage = new Proxy(
      CanvasRenderingContext2D.prototype.drawImage,
      {
        apply: (draw, ctx: CanvasRenderingContext2D, args) => {
          const result = Reflect.apply(draw, ctx, args);
          const image = args[0];
          if (!(image instanceof HTMLImageElement) || !image.src.includes("filas-kickflip"))
            return result;
          const transform = ctx.getTransform();
          const playerX = transform.e / transform.a;
          if (doorX !== undefined) Object.assign(evidence, { doorX, playerX });
          const now = performance.now();
          const firstCrate = crates[0];
          if (firstCrate !== undefined && previousCrate !== undefined && now > previousTime) {
            const movement = previousCrate - firstCrate;
            if (movement > 0) speed = (movement / (now - previousTime)) * 1000;
          }
          previousCrate = firstCrate;
          previousTime = now;
          const next = crates.find((x) => x > playerX);
          const grounded = Math.abs(transform.f / transform.d - 340) < 0.01;
          // Play from visible obstacles and actual scrolling speed, through the real input handler.
          if (grounded && next !== undefined && next - playerX < speed * 0.3 + 18)
            ctx.canvas.dispatchEvent(
              new KeyboardEvent("keydown", { code: "Space", bubbles: true }),
            );
          return result;
        },
      },
    );
  });
  await page.clock.install({ time: new Date("2026-10-22T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-10-22T12:00:01Z"));
  await page.goto("/hry/filas");
  await page.getByRole("button", { name: /Jdeme na to/ }).click();
  await page.clock.runFor(32000);
  await expect(page.locator(".skate-stage")).toHaveAttribute("data-arrived", "false");
  await expect(page.getByRole("button", { name: /^Pauza/ })).toBeEnabled();
  await page.clock.runFor(2000);
  await expect(page.getByRole("heading", { name: "Na směně včas." })).toBeVisible();
  const booking = page.getByRole("link", { name: "Rezervovat u Filase", exact: true });
  await expect(booking).toHaveClass("skate-primary");
  await expect(booking).toHaveAttribute("href", "/book?barber=filas");
  await expect(page.getByRole("button", { name: /Jet dál/ })).toHaveText(
    "Jet dál · nekonečná jízda",
  );
  const arrival = await page.evaluate(() =>
    Object.assign(
      {},
      (window as unknown as { filasArrival: { doorX: number; playerX: number } }).filasArrival,
    ),
  );
  expect(arrival.doorX).toBeCloseTo(arrival.playerX, 1);
  await page
    .locator(".skate-cabinet")
    .screenshot({ path: testInfo.outputPath("filas-arrival.png") });
  await page.getByRole("button", { name: /Jet dál/ }).click();
  await page.clock.runFor(3600);
  await expect(page.getByRole("button", { name: /^Pauza/ })).toBeEnabled();
  expect(
    await page.evaluate(
      () => (window as unknown as { filasArrival: { doorX: number } }).filasArrival.doorX,
    ),
  ).toBeLessThan(arrival.doorX);
});

test("Filas sound shares the menu preference and retains the game rocker", async ({
  page,
}, testInfo) => {
  await page.goto("/?screen=settings");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  const settingsSwitch = page.getByRole("switch", { name: "Zvuk", exact: true });
  await expect(settingsSwitch).not.toBeChecked();
  await settingsSwitch.click();
  await expect(settingsSwitch).toBeChecked();
  await page
    .locator(".arcade-settings")
    .screenshot({ path: testInfo.outputPath("settings-sound-menu.png") });
  await page.goto("/hry/filas");
  const gameSwitch = page.getByRole("switch", { name: "Zvuk", exact: true });
  await expect(gameSwitch).toBeChecked();
  await expect(page.locator(".skate-sound-control")).toHaveCSS("display", "flex");
  await expect(page.locator(".skate-sound-label")).toHaveCSS("text-transform", "uppercase");
  const gameRocker = await gameSwitch.locator(".arcade-rocker").boundingBox();
  expect(gameRocker?.width).toBe(88);
  expect(gameRocker?.height).toBe(48);
  await page
    .locator(".skate-control-bar")
    .screenshot({ path: testInfo.outputPath("filas-sound-on.png") });
  await gameSwitch.focus();
  await page.keyboard.press("Space");
  await expect(gameSwitch).not.toBeChecked();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Zvuk", exact: true })).not.toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  await page
    .locator(".skate-control-bar")
    .screenshot({ path: testInfo.outputPath("filas-sound-off.png") });
});

for (const reduced of [false, true]) {
  test(`Filas jump controls respect reduced motion: ${reduced}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
    await page.addInitScript(() => {
      const frames: string[] = [];
      const deckPrints: string[] = [];
      Object.assign(window, { kickflipFrames: frames, deckPrints });
      CanvasRenderingContext2D.prototype.drawImage = new Proxy(
        CanvasRenderingContext2D.prototype.drawImage,
        {
          apply: (draw, ctx, args) => {
            const image = args[0];
            if (image instanceof HTMLImageElement && image.src.includes("filas-kickflip")) {
              frames.push(`${args[1]},${args[2]}`);
            }
            if (image instanceof HTMLImageElement && image.src.includes("filas-deck")) {
              deckPrints.push(image.src);
            }
            return Reflect.apply(draw, ctx, args);
          },
        },
      );
    });
    await page.clock.install();
    await page.goto("/hry/filas");
    await page.getByRole("button", { name: /Jdeme na to/ }).click();
    await page.clock.runFor(3200);
    await expect(page.locator(".skate-countdown")).toBeHidden();
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: /Skočit/ }).click();
    } else {
      await page.locator("canvas").press("Space");
    }
    await page.clock.runFor(420);
    if (!reduced)
      await page.locator("canvas").screenshot({ path: testInfo.outputPath("filas-flick.png") });
    await page.clock.runFor(780);
    expect(
      await page.evaluate(
        () => new Set((window as unknown as { kickflipFrames: string[] }).kickflipFrames).size,
      ),
    ).toBe(reduced ? 1 : 9);
    expect(
      await page.evaluate(
        () => (window as unknown as { deckPrints: string[] }).deckPrints.length > 0,
      ),
    ).toBe(!reduced);
    await expect(page.getByRole("button", { name: /^Pauza/ })).toBeEnabled();
  });
}

test("Filas sprite failure offers a working retry", async ({ page }) => {
  await page.route("**/images/optimized/filas-kickflip-*.webp", (route) => route.abort());
  await page.goto("/hry/filas");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.unroute("**/images/optimized/filas-kickflip-*.webp");
  await page.getByRole("button", { name: "Načíst znovu" }).click();
  await expect(page.getByRole("button", { name: /Jdeme na to/ })).toBeVisible();
});

test("the meme pause panel keeps the run frozen and resumes with Escape", async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await page.goto("/hry/filas");
  await expect(page.getByText("30s", { exact: true })).toBeVisible();
  await expect(page.getByText("Třicet vteřin do šichty. Žádný čas na držkopád.")).toBeVisible();
  await page.getByRole("button", { name: /Jdeme na to/ }).click();
  await page.clock.runFor(3200);
  const pause = page.getByRole("button", { name: "Pauza", exact: true });
  await expect(pause).toHaveText("");
  await expect(pause.locator("svg")).toBeVisible();
  await page
    .locator(".skate-control-bar")
    .screenshot({ path: testInfo.outputPath("filas-controls.png") });
  await pause.click();
  const panel = page.getByRole("region", { name: "DĚLEEEJ!" });
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("Už jsi tam měl bejt 4 minuty ty magore!");
  await expect(panel).not.toContainText("ŠÉF VOLÁ");
  await expect(page.getByRole("button", { name: /Už jedu!/ })).toBeFocused();
  await expect(panel.locator("img")).toHaveJSProperty("complete", true);
  const stats = await panel.locator("dl").innerText();
  await page.clock.runFor(2000);
  await expect(panel.locator("dl")).toHaveText(stats, { useInnerText: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  await page.locator(".skate-stage").screenshot({ path: testInfo.outputPath("filas-pause.png") });
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page.locator(".skate-countdown")).toBeVisible();
});
