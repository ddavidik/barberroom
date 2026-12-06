import { createFileRoute } from "@tanstack/react-router";
import { validateGameOrigin } from "~/domain/games";
import { pageHead } from "~/domain/seo";
import { FilasGame } from "~/games/filas/FilasGame";

const FilasPage = () => <FilasGame from={Route.useSearch().from ?? "home"} />;
export const Route = createFileRoute("/hry/filas")({
  validateSearch: validateGameOrigin,
  head: () => pageHead("filas"),
  component: FilasPage,
});
