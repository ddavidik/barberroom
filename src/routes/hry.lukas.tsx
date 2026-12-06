import { createFileRoute } from "@tanstack/react-router";
import { validateGameOrigin } from "~/domain/games";
import { pageHead } from "~/domain/seo";
import { LukasGame } from "~/games/lukas/LukasGame";

const LukasPage = () => <LukasGame from={Route.useSearch().from ?? "home"} />;
export const Route = createFileRoute("/hry/lukas")({
  validateSearch: validateGameOrigin,
  head: () => pageHead("lukas"),
  component: LukasPage,
});
