import { ArtworkImage } from "~/components/ui/ArtworkImage";
import { BackLabel } from "~/components/ui/BackLabel";
import { StoryIntro } from "~/components/home/StoryIntro";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import site from "@content/site.json";
import { games } from "~/domain/games";
import type { HomePanel } from "~/domain/navigation";
import { useSfx } from "~/hooks/useSfx";
import { useSettings } from "~/context/SettingsContext";

const copy = site.cs.hero;
const settingsCopy = site.cs.booking.options;
const firstParagraph = site.cs.about.paragraphs[0] ?? "";
const openingSentence = firstParagraph.match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? firstParagraph;
const menuItems = [
  { id: "reserve", label: copy.reserve, kind: "link", to: "/barbers" },
  { id: "about", label: copy.about, kind: "panel", panel: "about" },
  { id: "location", label: copy.location, kind: "panel", panel: "location" },
  { id: "settings", label: copy.settings, kind: "panel", panel: "settings" },
  { id: "games", label: site.cs.games.menu, kind: "panel", panel: "games" },
] as const;
export const Razors = () => (
  <>
    <ArtworkImage className="menu-razor menu-razor-left" asset="razor" sizes="43px" alt="" />
    <ArtworkImage className="menu-razor menu-razor-right" asset="razor" sizes="43px" alt="" />
  </>
);
export const HomeMenu = ({ onOpen }: { onOpen: (panel: HomePanel) => void }) => {
  const play = useSfx();
  return (
    <nav className="arcade-menu" aria-label={copy.menu}>
      {menuItems.map((item) =>
        item.kind === "link" ? (
          <Link
            key={item.id}
            to={item.to}
            className="arcade-option"
            onClick={() => play("confirm")}
          >
            <Razors />
            <span>{item.label}</span>
          </Link>
        ) : (
          <button
            key={item.id}
            type="button"
            className="arcade-option"
            onClick={() => onOpen(item.panel)}
          >
            <Razors />
            <span>{item.label}</span>
          </button>
        ),
      )}
    </nav>
  );
};
export const GameMenu = ({ onBack }: { onBack: () => void }) => {
  const play = useSfx();
  return (
    <nav className="arcade-menu arcade-game-menu" aria-label={site.cs.games.menu}>
      <h2>{site.cs.games.menu}</h2>
      {games.map((game) => (
        <Link
          key={game.id}
          className="arcade-option"
          to={game.route}
          onClick={() => play("confirm")}
        >
          <Razors />
          <span>
            {game.title}
            <small>{game.name}</small>
          </span>
        </Link>
      ))}
      <button type="button" className="back-action arcade-back" onClick={onBack}>
        <BackLabel>{copy.back}</BackLabel>
      </button>
    </nav>
  );
};
const SettingsPanel = () => {
  const languageLabel = useId();
  const { sound, setSound } = useSettings();
  const updateSound = (on: boolean) => {
    if (on === sound) return;
    setSound(on);
  };
  return (
    <div className="arcade-settings">
      <div className="arcade-setting-row" role="group" aria-labelledby={languageLabel}>
        <span id={languageLabel}>{settingsCopy.language}</span>
        <div className="arcade-setting-value">
          <span>{settingsCopy.cs}</span>
          <span className="arcade-language-unavailable">{settingsCopy.enComingSoon}</span>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        className="arcade-option arcade-setting-row"
        aria-label={settingsCopy.sound}
        aria-checked={sound}
        onClick={() => updateSound(!sound)}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          updateSound(event.key === "ArrowRight");
        }}
      >
        <Razors />
        <span>{settingsCopy.sound}</span>
        <span className="arcade-setting-value" aria-hidden="true">
          {sound ? settingsCopy.onShort : settingsCopy.offShort}
        </span>
      </button>
    </div>
  );
};
export const InformationPanel = ({
  panel,
  onBack,
}: {
  panel: "about" | "location" | "settings";
  onBack: () => void;
}) => {
  const play = useSfx();

  return (
    <section className="arcade-panel" aria-label={copy[panel]}>
      <h2>{copy[panel]}</h2>
      {panel === "about" && (
        <div className="information-card">
          <div className="information-card-body">
            <div className="arcade-prose">
              {site.cs.about.paragraphs.map((paragraph, index) => (
                <p key={paragraph}>
                  {index === 0 ? (
                    <>
                      <strong>
                        <StoryIntro text={openingSentence} />
                      </strong>
                      {paragraph.slice(openingSentence.length)}
                    </>
                  ) : (
                    paragraph
                  )}
                </p>
              ))}
            </div>
            <Link className="btn-neon" to="/barbers" onClick={() => play("confirm")}>
              {copy.reserve}
            </Link>
          </div>
        </div>
      )}
      {panel === "location" && (
        <div className="information-card">
          <div className="information-card-body">
            <div className="arcade-prose">
              <p>{site.cs.flow.start.addressLine}</p>
            </div>
            <a
              className="btn-neon"
              href={copy.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play("confirm")}
            >
              {copy.directions} ↗<span className="sr-only"> — {site.cs.ui.newTab}</span>
            </a>
          </div>
        </div>
      )}
      {panel === "settings" && <SettingsPanel />}
      <button type="button" className="back-action arcade-back" onClick={onBack}>
        <BackLabel>{copy.back}</BackLabel>
      </button>
    </section>
  );
};
