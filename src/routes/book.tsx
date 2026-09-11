import { useCallback } from "react";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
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
  const backToBarbers = useCallback(() => navigate({ to: "/barbers" }), [navigate]);

  // Unknown/missing barber — straight back to character select
  if (!activeBarber) return <Navigate to="/barbers" replace />;

  return (
    <div className="relative flex h-dvh flex-col items-center justify-center overflow-hidden px-4 py-14">
      <div className="w-full max-w-xl relative overflow-hidden bg-(--surface-card) border border-(--surface-card-edge) border-t-2 border-t-[rgba(255,247,0,0.15)] shadow-[0_8px_48px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,247,0,0.08),0_0_40px_rgba(255,34,0,0.25)]">
        <ServiceSelect
          barber={activeBarber}
          copy={site.cs.booking}
          onBack={backToBarbers}
          onDone={() => {}}
        />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [{ title: `${site.cs.booking.serviceSelect.heading} — ${site.seo.siteName}` }],
  }),
  validateSearch,
  component: BookPage,
});
