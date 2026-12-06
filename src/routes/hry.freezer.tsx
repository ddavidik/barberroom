import { createFileRoute } from "@tanstack/react-router";
import { validateGameOrigin } from "~/domain/games";
import { pageHead } from "~/domain/seo";
import { FreezerGame } from "~/games/freezer/FreezerGame";
const FreezerPage = () => <FreezerGame from={Route.useSearch().from ?? "home"} />;
export const Route = createFileRoute("/hry/freezer")({
  validateSearch: validateGameOrigin,
  head: () => pageHead("freezer"),
  component: FreezerPage,
});
