import { useState } from "react";
import { useCarousel } from "~/hooks/useCarousel";
import { useSfx } from "~/hooks/useSfx";
import { BarberCard, type Barber } from "~/components/BarberCard";
import { BookingProgress } from "~/components/BookingProgress";
import barbersData from "@content/barbers.json";
import site from "@content/site.json";
const barbers = barbersData as Barber[];

export const BarberSelect = ({
  onBook,
  initialBarber,
}: {
  onBook: (barberId: string) => void;
  initialBarber?: string;
}) => {
  const { activeIndex, goTo, getPosition, onDragStart, onDragEnd } = useCarousel(
    barbers.length,
    Math.max(
      0,
      barbers.findIndex((b) => b.id === (initialBarber ?? "filas")),
    ),
  );
  const [biographyOpen, setBiographyOpen] = useState<boolean>();
  const selected = barbers[activeIndex]?.id;
  const play = useSfx();
  const select = (id: string) => {
    goTo(barbers.findIndex((b) => b.id === id));
    play("select");
  };
  return (
    <section id="barbers" className="game-screen roster-screen">
      <BookingProgress step={0} />
      <header className="screen-heading">
        <h1>{site.cs.barbers.heading}</h1>
        <p>{site.cs.ui.rosterHint}</p>
      </header>
      <div className="mobile-roster" role="group" aria-label={site.cs.barbers.heading}>
        {barbers.map((barber) => (
          <button
            key={barber.id}
            type="button"
            aria-pressed={selected === barber.id}
            onClick={() => select(barber.id)}
          >
            <img src={barber.photo} alt="" style={{ objectPosition: barber.photoPosition }} />
            <span>{barber.name}</span>
          </button>
        ))}
      </div>
      <div
        className="character-roster"
        onTouchStart={(e) => e.touches[0] && onDragStart(e.touches[0].clientX)}
        onTouchEnd={(e) => e.changedTouches[0] && onDragEnd(e.changedTouches[0].clientX)}
      >
        {barbers.map((barber, index) => (
          <BarberCard
            key={barber.id}
            barber={barber}
            biographyOpen={biographyOpen}
            onBiographyChange={setBiographyOpen}
            position={getPosition(index)}
            selected={selected === barber.id}
            onSelect={() => select(barber.id)}
            onBook={() => {
              goTo(index);
              onBook(barber.id);
            }}
          />
        ))}
      </div>
    </section>
  );
};
