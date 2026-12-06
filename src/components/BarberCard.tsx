import { useState, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useSfx } from "~/hooks/useSfx";
import { SpaciousDetails } from "~/components/SpaciousDetails";
import site from "@content/site.json";
import { gameForBarber } from "~/domain/games";
import { ArtworkImage } from "~/components/ui/ArtworkImage";
import type { Barber } from "~/domain/barbers";

type Props = {
  biographyOpen: boolean;
  onBiographyChange: (open: boolean) => void;
  barber: Barber;
  onBook: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export const BarberCard = ({ barber, onBook, biographyOpen, onBiographyChange }: Props) => {
  const play = useSfx();
  const game = gameForBarber(barber.id);
  const [foregroundFailed, setForegroundFailed] = useState(false);
  return (
    <article
      className="character-card"
      data-selected="true"
      data-barber={barber.id}
      aria-labelledby={`barber-name-${barber.id}`}
    >
      <div className="character-portrait" role="img" aria-labelledby={`barber-name-${barber.id}`}>
        <span className="layered-character" aria-hidden="true">
          <ArtworkImage
            className="layered-character-room"
            asset="room"
            sizes="(max-width: 640px) calc(100vw - 40px), (max-width: 899px) 640px, 54vw"
            alt=""
            fetchPriority="high"
          />
          <span className="character-ground" />
          {foregroundFailed ? (
            <ArtworkImage
              className="character-photo-fallback"
              asset={`${barber.id}-photo`}
              sizes="(max-width: 640px) 160px, 260px"
              style={{ objectPosition: barber.photoPosition }}
              alt=""
            />
          ) : (
            <span className="layered-character-motion">
              <span className="layered-character-person">
                <ArtworkImage
                  asset={`${barber.id}-person`}
                  sizes="(max-width: 640px) 220px, 440px"
                  alt=""
                  onError={() => setForegroundFailed(true)}
                />
              </span>
            </span>
          )}
        </span>
      </div>
      <div className="character-info">
        <div className="character-identity" aria-live="polite" aria-atomic="true">
          <h2 className="character-name" id={`barber-name-${barber.id}`}>
            {barber.name}
          </h2>
          <p className="character-skill">{barber.skill}</p>
        </div>
        <p className="character-motto">„{barber.motto}“</p>
        <Link to="/book" search={{ barber: barber.id }} className="btn-neon" onClick={onBook}>
          {site.cs.barbers.bookCta}
        </Link>
        <SpaciousDetails
          className="character-bio"
          label={barber.profileLabel}
          preview={barber.aboutPreview}
          expanded={biographyOpen}
          onChange={onBiographyChange}
        >
          <p>{barber.about}</p>
          <a
            className="character-instagram"
            onClick={() => play("confirm")}
            href={barber.igUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            {barber.ig}
            <span className="sr-only"> — {site.cs.ui.newTab}</span>
          </a>
        </SpaciousDetails>
        {game && (
          <Link
            className="character-play"
            to={game.route}
            search={{ from: "barbers" }}
            onClick={() => play("confirm")}
          >
            <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true">
              <path
                d="M4 1h16v2h2v10h-2v2h-4v-2H8v2H4v-2H2V3h2Zm2 4v2H4v2h2v2h2V9h2V7H8V5Zm10 1v2h2V6Zm3 3v2h2V9Z"
                fill="currentColor"
              />
            </svg>
            {game.play}
          </Link>
        )}
      </div>
    </article>
  );
};
