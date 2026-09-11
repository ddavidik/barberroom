import { useCallback } from "react";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { BookingProgress } from "~/components/BookingProgress";
import { ServiceSelect } from "~/components/ServiceSelect";
import barbersData from "@content/barbers.json";
import type { Barber } from "~/components/BarberCard";
import site from "@content/site.json";

const barbers = barbersData as Barber[];

type BookSearch = {
  barber?: string;
};

const validateSearch = (search: Record<string, unknown>): BookSearch => ({
  barber: typeof search.barber === "string" ? search.barber : undefined,
});

const BookPage = () => {
  const { barber: barberId } = Route.useSearch();
  const navigate = useNavigate();

  const activeBarber = barbers.find((b) => b.id === barberId);
  const backToBarbers = useCallback(
    () => navigate({ to: "/barbers", search: { barber: barberId } }),
    [navigate, barberId],
  );

  // Unknown/missing barber — straight back to character select
  if (!activeBarber) return <Navigate to="/barbers" replace />;

  return (
    <section className="game-screen booking-screen">
      <BookingProgress step={1} barber={barberId} />
      <div className="booking-layout">
        <aside className="booking-identity">
          <img
            src={activeBarber.photo}
            alt=""
            style={{ objectPosition: activeBarber.photoPosition }}
          />
          <div>
            <p className="kicker-yellow">{site.cs.ui.selected}</p>
            <h2>{activeBarber.name}</h2>
            <p>{activeBarber.skill}</p>
          </div>
        </aside>
        <ServiceSelect barber={activeBarber} onBack={backToBarbers} />
      </div>
    </section>
  );
};

export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [{ title: `${site.cs.booking.serviceSelect.heading} — ${site.seo.siteName}` }],
  }),
  validateSearch,
  component: BookPage,
});
