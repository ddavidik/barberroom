import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BarberSelect } from "~/components/BarberSelect";
import { GlitchTransition } from "~/components/GlitchTransition";
import { useSfx } from "~/hooks/useSfx";
import type { Barber } from "~/components/BarberCard";
import barbersData from "@content/barbers.json";
import site from "@content/site.json";

const barbers = barbersData as Barber[];

// Glitch beat between character select and service select
const GLITCH_MS = 900;

const CharacterSelectPage = () => {
  const navigate = useNavigate();
  const { barber: initialBarber } = Route.useSearch();
  const play = useSfx();
  const [pendingName, setPendingName] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  const openBook = useCallback(
    (barberId: string) => {
      if (pendingName !== null) return;
      const barber = barbers.find((b) => b.id === barberId);
      if (!barber) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void navigate({ to: "/book", search: { barber: barberId } });
        return;
      }
      play("glitch");
      setPendingName(barber.name);
      timerRef.current = window.setTimeout(() => {
        navigate({ to: "/book", search: { barber: barberId } });
      }, GLITCH_MS);
    },
    [navigate, pendingName, play],
  );

  return (
    <>
      <BarberSelect onBook={openBook} initialBarber={initialBarber} />
      {/* Hand-off FX — barber name glitch before the reserve screen */}
      {pendingName && (
        <GlitchTransition label={pendingName} durationMs={GLITCH_MS} variant="character" />
      )}
    </>
  );
};

export const Route = createFileRoute("/barbers")({
  validateSearch: (search: Record<string, unknown>): { barber?: string } => ({
    barber:
      typeof search.barber === "string" && barbers.some((barber) => barber.id === search.barber)
        ? search.barber
        : undefined,
  }),
  head: () => ({
    meta: [{ title: `${site.cs.barbers.heading} — ${site.seo.siteName}` }],
  }),
  component: CharacterSelectPage,
});
