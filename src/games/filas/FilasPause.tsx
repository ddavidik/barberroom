import { useEffect, useId, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArtworkImage } from "~/components/ui/ArtworkImage";
import { mainMenuDestination } from "~/domain/navigation";
import site from "@content/site.json";
import { GOAL_SECONDS } from "./engine";

const copy = site.cs.games;

export const FilasPause = ({
  distance,
  elapsed,
  endless,
  onResume,
}: {
  distance: number;
  elapsed: number;
  endless: boolean;
  onResume: () => void;
}) => {
  const id = useId();
  const resume = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    resume.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.code === "Escape" && !event.repeat) {
        event.preventDefault();
        onResume();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onResume]);
  return (
    <div className="skate-overlay skate-pause-overlay">
      <section className="skate-pause-dialog" aria-labelledby={id}>
        <ArtworkImage
          asset="filas-pause"
          sizes="(max-width: 640px) 132px, 320px"
          className="skate-pause-portrait"
          alt=""
        />
        <div className="skate-pause-copy">
          <h2 id={id}>{copy.pausedTitle}</h2>
          <p className="skate-pause-quote">{copy.pausedBody}</p>
          <div className="skate-pause-actions">
            <button ref={resume} className="skate-primary" onClick={onResume}>
              {copy.pausedResume}
              <span aria-hidden="true">↗</span>
            </button>
            <Link className="skate-secondary" {...mainMenuDestination}>
              {copy.home}
            </Link>
          </div>
          <dl className="skate-pause-stats">
            <div>
              <dt>{copy.distance}</dt>
              <dd>
                {distance} {copy.unit}
              </dd>
            </div>
            <div>
              <dt>{endless ? copy.endless : copy.time}</dt>
              <dd>
                {endless ? elapsed : Math.max(0, GOAL_SECONDS - elapsed)}
                {copy.secondsUnit}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
};
