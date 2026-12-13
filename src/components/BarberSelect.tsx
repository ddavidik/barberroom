import { useState, type MouseEvent } from "react";
import { useCarousel } from "~/hooks/useCarousel";
import { useSfx } from "~/hooks/useSfx";
import { BarberCard } from "~/components/BarberCard";
import { BookingProgress } from "~/components/BookingProgress";
import { ArtworkImage } from "~/components/ui/ArtworkImage";
import { Link } from "@tanstack/react-router";
import { barbers, type BarberId } from "~/domain/barbers";
import site from "@content/site.json";

export const BarberSelect = ({
  onBook,
  initialBarber,
}: {
  onBook: (event: MouseEvent<HTMLAnchorElement>, barberId: BarberId) => void;
  initialBarber?: string;
}) => {
  const { activeIndex, goTo, onDragStart, onDragEnd, onDragCancel } = useCarousel(
    barbers.length,
    Math.max(
      0,
      barbers.findIndex((barber) => barber.id === (initialBarber ?? "filas")),
    ),
  );
  const [biographyOpen, setBiographyOpen] = useState(false);
  const selected = barbers[activeIndex]!;
  const play = useSfx();
  const select = (id: string) => {
    goTo(barbers.findIndex((barber) => barber.id === id));
    play("select");
  };
  return (
    <section id="barbers" className="game-screen roster-screen">
      <BookingProgress step={0} />
      <header className="screen-heading">
        <h1>{site.cs.barbers.heading}</h1>
        <p>{site.cs.ui.rosterHint}</p>
      </header>
      <noscript>
        <nav className="no-script-roster" aria-label={site.cs.barbers.heading}>
          {barbers.map((barber) => (
            <Link key={barber.id} to="/book" search={{ barber: barber.id }}>
              {barber.name} — {site.cs.barbers.bookCta}
            </Link>
          ))}
        </nav>
      </noscript>
      <div className="barber-selector" role="group" aria-label={site.cs.barbers.heading}>
        {barbers.map((barber, index) => (
          <button
            key={barber.id}
            type="button"
            aria-pressed={selected.id === barber.id}
            onClick={() => select(barber.id)}
            onKeyDown={(event) => {
              const next =
                event.key === "ArrowRight"
                  ? (index + 1) % barbers.length
                  : event.key === "ArrowLeft"
                    ? (index + barbers.length - 1) % barbers.length
                    : event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? barbers.length - 1
                        : undefined;
              if (next === undefined) return;
              event.preventDefault();
              select(barbers[next]!.id);
              event.currentTarget.parentElement
                ?.querySelectorAll("button")
                [next]?.focus({ preventScroll: true });
            }}
          >
            <ArtworkImage
              asset={`${barber.id}-photo`}
              sizes="(max-width: 640px) 32px, 44px"
              fetchPriority="low"
              alt=""
              style={{ objectPosition: barber.photoPosition }}
            />
            <span>{barber.name}</span>
          </button>
        ))}
      </div>
      <div
        className="character-roster"
        onTouchCancel={onDragCancel}
        onTouchStart={(event) => {
          const touch = event.touches.length === 1 ? event.touches[0] : undefined;
          if (!touch) return onDragCancel();
          onDragStart({ x: touch.clientX, y: touch.clientY });
        }}
        onTouchEnd={(event) => {
          const touch = event.changedTouches[0];
          if (!touch) return onDragCancel();
          onDragEnd({ x: touch.clientX, y: touch.clientY });
        }}
      >
        <BarberCard
          key={selected.id}
          barber={selected}
          biographyOpen={biographyOpen}
          onBiographyChange={setBiographyOpen}
          onBook={(event) => onBook(event, selected.id)}
        />
      </div>
    </section>
  );
};
