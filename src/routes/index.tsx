import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { pageHead, localBusiness } from "~/domain/seo";
import fonts from "~/generated/fonts.json";
import site from "@content/site.json";
import { useSfx } from "~/hooks/useSfx";
import { Scene } from "~/components/ui/Scene";
import { HomeMenu, GameMenu, InformationPanel, Razors } from "~/components/home/HomePanels";
import { validateHomeSearch, type HomePanel } from "~/domain/navigation";

let enteredThisSession = false;
const StartPage = () => {
  const { screen: panel } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [entered, setEntered] = useState(false);
  const screen = panel ?? (entered ? "menu" : "title");
  const controls = useRef<HTMLDivElement>(null);
  const play = useSfx();
  useEffect(() => {
    try {
      enteredThisSession ||= sessionStorage.getItem("br.entered") === "yes";
    } catch {}
    setEntered(enteredThisSession);
  }, []);
  const open = (next: HomePanel) => {
    play(next === "menu" && screen !== "title" ? "back" : "confirm");
    void navigate({ to: "/", search: { screen: next } });
    if (next === "menu") {
      enteredThisSession = true;
      try {
        sessionStorage.setItem("br.entered", "yes");
      } catch {}
    }
  };
  useEffect(() => {
    if (screen !== "title")
      controls.current?.querySelector<HTMLElement>("a,button")?.focus({ preventScroll: true });
  }, [screen]);
  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && screen !== "title" && screen !== "menu") {
      event.preventDefault();
      open("menu");
    }
    if (
      (screen === "menu" || screen === "games" || screen === "settings") &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      const items = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(
          ".arcade-option:not(:disabled), .back-action",
        ),
      );
      const current = items.findIndex((item) => item === document.activeElement);
      if (!items.length) return;
      event.preventDefault();
      items[(current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus({
        preventScroll: true,
      });
    }
  };
  return (
    <Scene className="arcade-home" screen={screen}>
      <header className="arcade-brand">
        <p>{site.cs.ui.location}</p>
        <h1>
          <span>{site.cs.ui.brand[0]}</span>
          <span>{site.cs.ui.brand[1]}</span>
        </h1>
      </header>
      <div className="arcade-vignette" aria-hidden="true" />
      <div ref={controls} className="arcade-controls" onKeyDown={handleMenuKeyDown}>
        {screen === "title" ? (
          <div className="arcade-start">
            <p className="arcade-tagline">{site.cs.hero.tagline}</p>
            <Link
              className="arcade-option arcade-reserve"
              to="/barbers"
              onClick={() => play("confirm")}
            >
              <Razors />
              <span>{site.cs.flow.start.cta}</span>
            </Link>
            <button
              type="button"
              className="arcade-option arcade-enter"
              onClick={() => open("menu")}
            >
              <Razors />
              <span>{site.cs.hero.start}</span>
            </button>
          </div>
        ) : screen === "menu" ? (
          <HomeMenu onOpen={open} />
        ) : screen === "games" ? (
          <GameMenu onBack={() => open("menu")} />
        ) : (
          <InformationPanel panel={screen} onBack={() => open("menu")} />
        )}
      </div>
      <footer className="arcade-footer">
        <span>{site.cs.footer.copyright}</span>
      </footer>
    </Scene>
  );
};
export const Route = createFileRoute("/")({
  validateSearch: validateHomeSearch,
  head: () => ({
    ...pageHead("home"),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(localBusiness) }],
    links: [
      ...pageHead("home").links,
      {
        rel: "preload",
        href: fonts.wordmark,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: StartPage,
});
