export const homePanels = ["menu", "games", "about", "location", "settings"] as const;
export type HomePanel = (typeof homePanels)[number];
export type HomeSearch = { screen?: HomePanel };
export const isHomePanel = (value: unknown): value is HomePanel =>
  typeof value === "string" && homePanels.some((panel) => panel === value);
export const validateHomeSearch = (search: Record<string, unknown>): HomeSearch => ({
  screen:
    search.screen === undefined ? undefined : isHomePanel(search.screen) ? search.screen : "menu",
});
export const mainMenuDestination = { to: "/", search: { screen: "menu" } } as const;
