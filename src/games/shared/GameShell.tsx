import { Link } from "@tanstack/react-router";
import { useId, type ReactNode } from "react";
import { Scene } from "~/components/ui/Scene";
import { mainMenuDestination } from "~/domain/navigation";
import type { BarberId } from "~/domain/barbers";
import type { GameOrigin } from "~/domain/games";
import site from "@content/site.json";
import { BackLabel } from "~/components/ui/BackLabel";

export const GameShell = ({
  barber,
  from,
  title,
  subtitle,
  eyebrow,
  className = "",
  shellClass = "",
  children,
}: {
  barber: BarberId;
  from: GameOrigin;
  title: string;
  subtitle: string;
  eyebrow: string;
  className?: string;
  shellClass?: string;
  children: ReactNode;
}) => (
  <Scene className={`skate-page ${className}`}>
    <div className={`skate-shell ${shellClass}`}>
      <header className="skate-heading">
        <div>
          <p className="skate-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="skate-subtitle">{subtitle}</p>
        </div>
        {from === "barbers" ? (
          <Link className="back-action skate-back" to="/barbers" search={{ barber }}>
            <BackLabel>{site.cs.games.back}</BackLabel>
          </Link>
        ) : (
          <Link className="back-action skate-back" {...mainMenuDestination}>
            <BackLabel>{site.cs.games.home}</BackLabel>
          </Link>
        )}
      </header>
      {children}
    </div>
  </Scene>
);

export const GameDialog = ({
  title,
  body,
  eyebrow,
  children,
}: {
  title: string;
  body: string;
  eyebrow?: string;
  children: ReactNode;
}) => {
  const id = useId();
  return (
    <div className="skate-overlay">
      <div className="skate-dialog" role="region" aria-labelledby={id}>
        {eyebrow && <p className="skate-eyebrow">{eyebrow}</p>}
        <h2 id={id} aria-live="polite">
          {title}
        </h2>
        <p>{body}</p>
        {children}
      </div>
    </div>
  );
};

export const GameAssetGate = ({
  status,
  loading,
  error,
  canvasError,
  onRetry,
  children,
}: {
  status: string;
  loading: string;
  error: string;
  canvasError?: string;
  onRetry: () => void;
  children: ReactNode;
}) =>
  canvasError ? (
    <p role="alert">{canvasError}</p>
  ) : status === "loading" ? (
    <p role="status">{loading}</p>
  ) : status === "error" ? (
    <>
      <p role="alert">{error}</p>
      <button className="skate-primary" onClick={onRetry}>
        {site.cs.games.reload}
      </button>
    </>
  ) : (
    <>{children}</>
  );
