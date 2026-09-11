import { clsx } from "clsx";
import type { CSSProperties } from "react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSfx } from "~/hooks/useSfx";
import { useSceneSupport } from "~/hooks/useSceneSupport";
import { AvatarBoundary } from "~/components/barbers3d/AvatarBoundary";

const RiggedAvatarCanvas = lazy(() =>
  import("~/components/barbers3d/RiggedAvatarCanvas").then((module) => ({
    default: module.RiggedAvatarCanvas,
  })),
);

export type BarberAvatarConfig = {
  style: "fade" | "mullet" | "beanie";
  color: string;
  /** Rigged GLB with Idle and Select animation clips. */
  modelUrl?: string;
  posterUrl?: string;
  animateSelection?: boolean;
};

export type Barber = {
  id: string;
  name: string;
  motto: string;
  skill: string;
  about: string;
  ig: string;
  igUrl: string;
  reservioUrl: string;
  reservioResourceId: string;
  avatar?: BarberAvatarConfig;
  services: { id: string; label: string; reservioServiceId: string }[];
  photo: string;
  photoPosition: string;
};

type Props = {
  barber: Barber;
  position: "center" | "left" | "right";
  onClick: () => void;
  onBook: () => void;
  bookCta: string;
  /** "select" = tall photo + compact info for the no-scroll character-select screen */
  variant?: "default" | "select";
};

const positionStyles: Record<string, CSSProperties> = {
  center: {
    transform: "translateX(0) rotateY(0deg) scale(1)",
    opacity: 1,
    filter: "blur(0px)",
    zIndex: 10,
    pointerEvents: "auto",
  },
  left: {
    transform: "translateX(-68%) rotateY(35deg) scale(0.82)",
    opacity: 0.52,
    filter: "blur(1.5px)",
    zIndex: 5,
    pointerEvents: "auto",
    cursor: "pointer",
  },
  right: {
    transform: "translateX(68%) rotateY(-35deg) scale(0.82)",
    opacity: 0.52,
    filter: "blur(1.5px)",
    zIndex: 5,
    pointerEvents: "auto",
    cursor: "pointer",
  },
};

export const BarberCard = ({
  barber,
  position,
  onClick,
  onBook,
  bookCta,
  variant = "default",
}: Props) => {
  const isCenter = position === "center";
  const isSelect = variant === "select";
  const photoHeight = isSelect ? "clamp(240px, 36dvh, 420px)" : "360px";
  const play = useSfx();
  const supportsScene = useSceneSupport();
  const stageRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const booking = useRef(false);
  const completed = useRef(false);
  const bookRef = useRef(onBook);
  bookRef.current = onBook;
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(false);
  const modelUrl = barber.avatar?.modelUrl;
  const showScene = Boolean(modelUrl && supportsScene && visible && !failed);

  useEffect(() => {
    if (!showScene) setReady(false);
  }, [showScene]);

  useEffect(() => {
    const element = stageRef.current;
    if (!element || !modelUrl) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(Boolean(entry?.isIntersecting)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [modelUrl]);

  useEffect(() => {
    if (!isCenter) {
      if (timer.current) clearTimeout(timer.current);
      booking.current = false;
      completed.current = false;
      setSelected(false);
    }
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [isCenter]);

  const finishSelection = useCallback(() => {
    if (!booking.current || completed.current) return;
    completed.current = true;
    if (timer.current) clearTimeout(timer.current);
    bookRef.current();
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  const handleError = useCallback(() => {
    setFailed(true);
    setReady(false);
    finishSelection();
  }, [finishSelection]);

  const handleBook = () => {
    if (!isCenter || booking.current) return;
    booking.current = true;
    play("select");
    if (showScene && ready && barber.avatar?.animateSelection !== false) {
      setSelected(true);
      // Booking remains reachable if rendering stops before the clip finishes.
      timer.current = setTimeout(finishSelection, 1800);
    } else {
      finishSelection();
    }
  };

  return (
    <article
      className="carousel-card w-full max-w-[400px] [grid-area:1_/_1]"
      style={positionStyles[position]}
      onClick={!isCenter ? onClick : undefined}
      aria-label={isCenter ? barber.name : `Zobrazit ${barber.name}`}
      role={!isCenter ? "button" : undefined}
      tabIndex={!isCenter ? 0 : undefined}
      onKeyDown={
        !isCenter
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") onClick();
            }
          : undefined
      }
    >
      {/* Card shell */}
      <div
        className={clsx(
          "relative flex flex-col overflow-hidden border border-(--surface-card-edge) border-t-2 border-t-[rgba(255,247,0,0.15)] bg-(--surface-card)",
          isCenter
            ? "shadow-[0_8px_48px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,247,0,0.08)]"
            : "shadow-[0_4px_20px_rgba(0,0,0,0.4)]",
        )}
      >
        {/* Keep a still visible until the first 3D frame, or when motion is disabled. */}
        <div ref={stageRef} className="relative overflow-hidden" style={{ height: photoHeight }}>
          <img
            src={barber.avatar?.posterUrl ?? barber.photo}
            alt={barber.name}
            className={clsx("w-full h-full", modelUrl ? "object-contain" : "object-cover")}
            style={{
              objectPosition: barber.photoPosition,
              opacity: showScene && ready ? 0 : 1,
            }}
            loading="lazy"
          />
          {showScene && modelUrl && (
            <div className="absolute inset-0 pointer-events-none">
              <AvatarBoundary onError={handleError}>
                <Suspense fallback={null}>
                  <RiggedAvatarCanvas
                    modelUrl={modelUrl}
                    active={isCenter && visible}
                    selected={selected}
                    onReady={handleReady}
                    onSelectComplete={finishSelection}
                    onError={handleError}
                  />
                </Suspense>
              </AvatarBoundary>
            </div>
          )}
          {/* Bottom gradient for text legibility */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_35%,rgba(17,19,24,0.6)_70%,var(--surface-card)_100%)]" />
          {/* Name overlay at bottom of photo */}
          <div className="absolute bottom-0 left-0 right-0 px-5 pb-3">
            <h3
              className={clsx(
                "font-graffiti leading-tight text-[clamp(1.8rem,4vw,2.4rem)] text-(--neon-yellow)",
                isCenter
                  ? "[text-shadow:0_0_20px_var(--neon-glow),0_0_40px_var(--neon-glow)]"
                  : "[text-shadow:none]",
              )}
            >
              {barber.name}
            </h3>
          </div>
        </div>

        {/* Info block — only fully visible on center card */}
        <div
          className={`px-5 pt-4 flex flex-col [transition:opacity_0.4s_ease] ${isCenter ? "opacity-100" : "opacity-0"} ${isSelect ? "gap-2.5 pb-4" : "gap-4 pb-6"}`}
        >
          {/* Skill badge */}
          <div className="flex items-center gap-2">
            <span className="inline-block border border-[rgba(255,247,0,0.3)] bg-[rgba(255,247,0,0.1)] px-2 py-0.5 text-xs font-bold uppercase tracking-[0.15em] text-(--accent-yellow)">
              {barber.skill}
            </span>
          </div>

          {/* Motto */}
          <p
            className={clsx(
              "italic font-[system-ui,sans-serif] text-[0.95rem] leading-snug",
              isCenter ? "text-[#d4d0c4]" : "text-(--text-on-card-muted)",
            )}
          >
            &ldquo;{barber.motto}&rdquo;
          </p>

          {/* About */}
          <p
            className={clsx(
              "font-[system-ui,sans-serif] text-[0.88rem] leading-relaxed",
              isCenter ? "text-[#f8f4ea]" : "text-(--text-on-card)",
            )}
          >
            {barber.about}
          </p>

          {/* IG link */}
          <a
            href={barber.igUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={clsx(
              "flex items-center gap-2 font-[system-ui,sans-serif] text-[0.85rem] transition-colors duration-200 hover:text-(--accent-yellow)",
              isCenter ? "text-[#d4d0c4]" : "text-(--text-on-card-muted)",
            )}
          >
            {/* Instagram icon */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
            </svg>
            {barber.ig}
          </a>

          {/* Booking CTA — advances the game-menu flow to service select */}
          <button
            type="button"
            onClick={handleBook}
            disabled={!isCenter || selected}
            className="btn-neon mt-2 self-start"
          >
            {bookCta}
          </button>
        </div>
      </div>
    </article>
  );
};
