import site from "@content/site.json";
import type { BarberId } from "./barbers";

export const games = [
  {
    id: "filas",
    barber: "filas",
    route: "/hry/filas",
    title: site.cs.games.title,
    name: site.cs.games.filasName,
    play: site.cs.games.play,
  },
  {
    id: "lukas",
    barber: "lukas",
    route: "/hry/lukas",
    title: site.cs.lukasGame.title,
    name: site.cs.games.lukasName,
    play: site.cs.lukasGame.play,
  },
  {
    id: "freezer",
    barber: "freezer",
    route: "/hry/freezer",
    title: site.cs.freezerGame.title,
    name: site.cs.games.freezerName,
    play: site.cs.freezerGame.play,
  },
] as const;
export const gameForBarber = (id: BarberId) => games.find((game) => game.barber === id);
export type GameOrigin = "home" | "barbers";
export const validateGameOrigin = (search: Record<string, unknown>): { from?: GameOrigin } => ({
  from: search.from === "barbers" ? "barbers" : undefined,
});
