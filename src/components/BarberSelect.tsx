import { clsx } from "clsx";
import { useCarousel } from "~/hooks/useCarousel";
import { useSfx } from "~/hooks/useSfx";
import { BarberCard } from "~/components/BarberCard";
import type { Barber } from "~/components/BarberCard";
import barbersData from "@content/barbers.json";
import site from "@content/site.json";

const barbers = barbersData as Barber[];
const COUNT = barbers.length;
const { heading, bookCta } = site.cs.barbers;

const headingParts = heading.split(" ");
const headingLast = headingParts.pop() ?? "";
const headingStart = headingParts.join(" ");

const Arrow = ({ direction, onClick }: { direction: "left" | "right"; onClick: () => void }) => {
  const play = useSfx();
  return (
    <button
      onClick={() => {
        play("select");
        onClick();
      }}
      aria-label={direction === "left" ? "Předchozí barber" : "Další barber"}
      className="relative z-20 flex items-center justify-center w-12 h-12 shrink-0 cursor-pointer border-2 border-[rgba(255,247,0,0.5)] bg-[rgba(17,19,24,0.7)] text-(--neon-yellow) shadow-[0_0_12px_rgba(255,34,0,0.3)] backdrop-blur-xs transition-all duration-200 hover:scale-110 active:scale-95"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {direction === "left" ? (
          <polyline points="15 18 9 12 15 6" />
        ) : (
          <polyline points="9 18 15 12 9 6" />
        )}
      </svg>
    </button>
  );
};

const Dots = ({
  count,
  active,
  onDot,
}: {
  count: number;
  active: number;
  onDot: (i: number) => void;
}) => {
  const play = useSfx();
  return (
    <div className="flex items-center gap-3" role="tablist" aria-label="barbers">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          role="tab"
          aria-selected={i === active}
          aria-label={barbers[i]?.name ?? `barber ${i + 1}`}
          onClick={() => {
            play("select");
            onDot(i);
          }}
          className={clsx(
            "h-2 w-2 cursor-pointer border-none p-0 skew-x-[-8deg] transition-all duration-300",
            i === active && "w-7 bg-(--neon-yellow) shadow-[0_0_8px_var(--neon-glow)]",
            i !== active && "w-2 bg-[rgba(255,247,0,0.3)]",
          )}
        />
      ))}
    </div>
  );
};

/** Character-select screen: no scroll, center barber + side peeks, 3D avatars */
export const BarberSelect = ({ onBook }: { onBook: (barberId: string) => void }) => {
  // Start with Filas (index 1) centered
  const { activeIndex, prev, next, goTo, getPosition, onDragStart, onDragEnd } = useCarousel(
    COUNT,
    1,
  );

  return (
    <section
      id="barbers"
      className="relative flex h-dvh flex-col justify-center overflow-hidden px-6 py-16"
    >
      {/* Header */}
      <div className="text-center mb-4 md:mb-6">
        <h2 className="font-graffiti text-(--text-primary) reveal in reveal-delay-1 text-[clamp(1.6rem,4.5vw,3rem)] leading-[1.1]">
          {headingStart} <span className="text-(--neon-yellow)">{headingLast}</span>
        </h2>
      </div>

      {/* Carousel */}
      <div className="relative reveal in reveal-delay-2">
        <div
          className="relative grid justify-items-center perspective-distant"
          onMouseDown={(e) => onDragStart(e.clientX)}
          onMouseUp={(e) => onDragEnd(e.clientX)}
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (t) onDragStart(t.clientX);
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0];
            if (t) onDragEnd(t.clientX);
          }}
        >
          {barbers.map((barber, i) => (
            <BarberCard
              key={barber.id}
              barber={barber}
              bookCta={bookCta}
              position={getPosition(i)}
              onClick={() => goTo(i)}
              onBook={() => onBook(barber.id)}
              variant="select"
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6 mt-4 md:mt-6">
          <Arrow direction="left" onClick={prev} />
          <Dots count={COUNT} active={activeIndex} onDot={goTo} />
          <Arrow direction="right" onClick={next} />
        </div>
      </div>
    </section>
  );
};
