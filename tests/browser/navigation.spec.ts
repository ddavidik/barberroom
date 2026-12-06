import { test, expect } from "@playwright/test";

const visit = async (page: import("@playwright/test").Page, path: string) => {
  await page.goto(path);
  await expect(page.locator('main[data-interactive="true"]')).toBeVisible();
};

const openMenu = async (page: import("@playwright/test").Page) => {
  await visit(page, "/");
  const entry = page.getByRole("button", { name: "Vstoupit do menu", exact: true });
  if (await entry.isVisible()) await entry.click();
};

test("logo returns from Hry to the main menu", async ({ page }) => {
  await openMenu(page);
  await page.getByRole("button", { name: "Hry", exact: true }).click();
  await page.getByRole("link", { name: "Barber Room Prague — domů" }).click();
  await expect(page.getByRole("navigation", { name: "Hlavní menu", exact: true })).toBeVisible();
});

test("Enter activates focused reservation despite another hovered option", async ({ page }) => {
  await openMenu(page);
  await page.getByRole("link", { name: "Rezervovat", exact: true }).focus();
  await page.getByRole("button", { name: "O nás", exact: true }).hover();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/barbers/);
});

test("booking links preserve their real provider destinations", async ({ page }) => {
  for (const barber of ["filas", "lukas", "freezer"]) {
    await visit(page, `/book?barber=${barber}`);
    const links = page.locator(".service-list a");
    await expect(links.first()).toBeVisible();
    for (const link of await links.all()) {
      const url = new URL((await link.getAttribute("href"))!);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toMatch(
        barber === "freezer" ? /instagram\.com$/ : /reservio\.(com|cz)$/,
      );
    }
  }
});

test("explicit menu survives denied storage and all return paths", async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"])
      Object.defineProperty(window, key, {
        get() {
          throw new DOMException("Denied", "SecurityError");
        },
      });
  });
  for (const path of [
    "/?screen=games",
    "/?screen=about",
    "/?screen=location",
    "/?screen=settings",
    "/barbers",
    "/book?barber=filas",
    "/hry/filas",
    "/hry/lukas",
    "/hry/freezer",
  ]) {
    await visit(page, path);
    const logo = page.getByRole("link", { name: "Barber Room Prague — domů" });
    await expect(logo).toHaveAttribute("href", "/?screen=menu");
    await logo.click();
    await expect(page.getByRole("navigation", { name: "Hlavní menu", exact: true })).toBeVisible();
  }
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Hlavní menu", exact: true })).toBeVisible();
});

test("home panels preserve history and normalize invalid search", async ({ page }) => {
  await visit(page, "/?screen=menu");
  await page.getByRole("button", { name: "Hry", exact: true }).click();
  await expect(page).toHaveURL(/screen=games/);
  await page.goBack();
  await expect(page.getByRole("navigation", { name: "Hlavní menu", exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("navigation", { name: "Hry", exact: true })).toBeVisible();
  await page.goto("/?screen=invalid");
  await expect(page).toHaveURL(/screen=menu/);
});

test("booking works without JavaScript and never needs arcade entry", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("link", { name: "Vybrat barbera", exact: true }).click();
  const fallback = page.locator(".no-script-roster");
  await expect(fallback).toBeVisible();
  await expect(fallback.getByRole("link")).toHaveCount(3);
  await fallback.getByRole("link", { name: /Freezer/ }).click();
  await expect(page.getByRole("heading", { name: "Co to bude?" })).toBeVisible();
  await expect(page.locator(".service-list a").first()).toHaveAttribute(
    "href",
    "https://www.instagram.com/m/freezerbeats808/",
  );
  await context.close();
});

test("sound menu supports keyboard, persists preference and returns to menu", async ({ page }) => {
  await visit(page, "/?screen=settings");
  const sound = page.getByRole("switch", { name: "Zvuk", exact: true });
  await expect(sound).toHaveAttribute("aria-checked", "false");
  await expect(sound).toHaveText("ZvukVYP.");
  await sound.focus();
  await page.keyboard.press("Space");
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await expect(sound).toHaveText("ZvukZAP.");
  await page.reload();
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await sound.focus();
  await page.keyboard.press("Enter");
  await expect(sound).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("ArrowRight");
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(sound).toHaveAttribute("aria-checked", "false");
  const back = page.getByRole("button", { name: "Zpět do menu", exact: true });
  await page.keyboard.press("ArrowDown");
  await expect(back).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(sound).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Hlavní menu", exact: true })).toBeVisible();
});

test("reduced motion and modified booking clicks retain link semantics", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page, "/barbers?barber=filas");
  const booking = page.getByRole("link", { name: "Vybrat službu" });
  await expect(booking).toHaveAttribute("href", "/book?barber=filas");
  await booking.click({ modifiers: ["Meta"] });
  await expect(page).toHaveURL(/barbers/);
  await booking.click({ button: "middle" });
  await expect(page).toHaveURL(/barbers/);
  const destination = (await booking.getAttribute("href"))!;
  const anotherTab = await page.context().newPage();
  await anotherTab.goto(destination);
  await expect(anotherTab).toHaveURL(/book\?barber=filas/);
  await anotherTab.close();
  await booking.click();
  await expect(page).toHaveURL(/book\?barber=filas/);
});
