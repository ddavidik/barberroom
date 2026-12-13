import { test, expect } from "@playwright/test";

test("carousel requires horizontal intent and clears cancelled gestures", async ({ page }) => {
  await page.goto("/barbers?barber=filas");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  const roster = page.locator(".character-roster");
  const selected = page.locator(".character-card[data-selected=true]");
  const initial = await selected.getAttribute("aria-labelledby");
  const gesture = async (end: { clientX: number; clientY: number }, cancel = false) => {
    await roster.dispatchEvent("touchstart", {
      touches: [{ identifier: 1, clientX: 200, clientY: 300 }],
    });
    if (cancel) await roster.dispatchEvent("touchcancel");
    await roster.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, ...end }] });
  };
  await gesture({ clientX: 160, clientY: 100 });
  await expect(selected).toHaveAttribute("aria-labelledby", initial!);
  await gesture({ clientX: 50, clientY: 295 }, true);
  await expect(selected).toHaveAttribute("aria-labelledby", initial!);
  await roster.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: 200, clientY: 300 }],
  });
  await roster.dispatchEvent("touchend", { changedTouches: [] });
  await roster.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: 50, clientY: 295 }],
  });
  await expect(selected).toHaveAttribute("aria-labelledby", initial!);
  await gesture({ clientX: 50, clientY: 295 });
  await expect(selected).not.toHaveAttribute("aria-labelledby", initial!);
});

test("biography preference belongs to roster across barber and viewport changes", async ({
  page,
}) => {
  await page.goto("/barbers?barber=filas");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  const disclosure = page.locator(".character-bio .disclosure-toggle");
  await expect(disclosure).toHaveAccessibleName("Poznej Filase");
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await disclosure.click();
  await expect(disclosure).toHaveAttribute("aria-expanded", "true");
  await page
    .locator(".barber-selector")
    .getByRole("button", { name: "Lukáš", exact: true })
    .click();
  await expect(disclosure).toHaveAttribute("aria-expanded", "true");
  await page.setViewportSize({ width: 1200, height: 1000 });
  await expect(disclosure).toHaveAccessibleName("Poznej Lukáše");
  await disclosure.click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".character-card")).toHaveCount(1);
  await expect(page.locator(".disclosure-body")).toHaveCount(1);
  await expect(page.locator(".disclosure-body")).toBeHidden();
});

test("personal profile previews expand by keyboard and expose Instagram handles", async ({
  page,
}) => {
  await page.goto("/barbers?barber=filas");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  for (const profile of [
    {
      name: "Filas",
      label: "Poznej Filase",
      handle: "@filasmoree",
      url: "https://www.instagram.com/filasmoree/",
    },
    {
      name: "Lukáš",
      label: "Poznej Lukáše",
      handle: "@lukasstrestik_",
      url: "https://www.instagram.com/lukasstrestik_/",
    },
    {
      name: "Freezer",
      label: "Poznej Freezera",
      handle: "@freezerbeats808",
      url: "https://www.instagram.com/m/freezerbeats808/",
    },
  ]) {
    await page
      .locator(".barber-selector")
      .getByRole("button", { name: profile.name, exact: true })
      .click();
    const disclosure = page.getByRole("button", { name: profile.label, exact: true });
    await expect(disclosure).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".disclosure-preview")).toBeVisible();
    await disclosure.focus();
    const toggleTop = await disclosure.evaluate(
      (element) => element.getBoundingClientRect().top + window.scrollY,
    );
    await page.keyboard.press("Enter");
    await expect(disclosure).toHaveAttribute("aria-expanded", "true");
    const expandedTop = await disclosure.evaluate(
      (element) => element.getBoundingClientRect().top + window.scrollY,
    );
    expect(Math.abs(expandedTop - toggleTop)).toBeLessThan(1);
    await expect(page.locator(".disclosure-preview")).toHaveCount(0);
    const instagram = page.getByRole("link", { name: new RegExp(profile.handle) });
    await expect(instagram).toBeVisible();
    await expect(instagram).toHaveAttribute("href", profile.url);
    await expect(instagram.locator("svg")).toBeVisible();
    await page.keyboard.press("Space");
    await expect(disclosure).toHaveAttribute("aria-expanded", "false");
    await expect(instagram).toBeHidden();
  }
});

test("mobile booking remains above optional details and pages fit narrow screens", async ({
  page,
}) => {
  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 430, height: 932 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    await page.goto("/barbers?barber=filas");
    await expect(page.locator("main[data-interactive=true]")).toBeVisible();
    const link = page.getByRole("link", { name: "Vybrat službu" });
    await expect(link).toBeVisible();
    if (size.width === 390) {
      const bounds = await link.boundingBox();
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(size.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      size.width,
    );
    await page.goto("/book?barber=filas");
    await expect(page.locator(".service-list a").last()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      size.width,
    );
  }
});

test("portraits keep source proportions, visible names and isolated profile controls", async ({
  page,
}) => {
  await page.goto("/barbers?barber=freezer");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  for (const id of ["freezer", "lukas", "filas"]) {
    await page
      .locator(".barber-selector")
      .getByRole("button", {
        name: { freezer: "Freezer", lukas: "Lukáš", filas: "Filas" }[id]!,
        exact: true,
      })
      .click();
    const selected = page.locator(".character-card[data-selected=true]");
    await expect(selected.locator(".character-portrait")).toHaveAttribute("role", "img");
    await expect(selected.getByRole("button")).toHaveCount(1);
    await expect(page.locator(".barber-selector [aria-pressed=true]")).toHaveCount(1);
    await expect(selected.locator(".layered-character-person img").first()).toHaveCSS(
      "object-fit",
      "contain",
    );
    await expect(page.getByRole("link", { name: "Vybrat službu" })).toHaveCount(1);
    await expect(
      page.getByRole("heading", {
        name: { freezer: "Freezer", lukas: "Lukáš", filas: "Filas" }[id]!,
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Vybrat službu" })).toHaveAttribute(
      "href",
      `/book?barber=${id}`,
    );
  }
});

test("roster keyboard selection keeps focus and booking tied to the selected barber", async ({
  page,
}) => {
  await page.goto("/barbers?barber=filas");
  await expect(page.locator("main[data-interactive=true]")).toBeVisible();
  const selector = page.locator(".barber-selector");
  await selector.getByRole("button", { name: "Filas", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  const freezer = selector.getByRole("button", { name: "Freezer", exact: true });
  await expect(freezer).toBeFocused();
  await expect(freezer).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "Vybrat službu" })).toHaveAttribute(
    "href",
    "/book?barber=freezer",
  );
  await page.keyboard.press("ArrowRight");
  const lukas = selector.getByRole("button", { name: "Lukáš", exact: true });
  await expect(lukas).toBeFocused();
  await expect(lukas).toHaveAttribute("aria-pressed", "true");
  await expect(selector.locator("[aria-pressed=true]")).toHaveCount(1);
  await expect(page.locator(".character-status")).toHaveCount(0);
});
