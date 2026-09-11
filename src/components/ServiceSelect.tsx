import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import type { Barber } from "~/components/BarberCard";
import { GlitchTransition } from "~/components/GlitchTransition";
import { useSfx } from "~/hooks/useSfx";

type BookableService = Barber["services"][number];

type BookingCopy = {
  serviceSelect: {
    heading: string;
    confirmCta: string;
    backCta: string;
    loadingCta: string;
  };
  freezerFallback: {
    cta: string;
  };
};

type Props = {
  barber: Barber;
  copy: BookingCopy;
  onBack: () => void;
  onDone: () => void;
};

// Brief in-page beat before hand-off — full glitch/flash FX lands in Phase 4
const TRANSITION_MS = 900;

const buildTargetUrl = (barber: Barber, service: BookableService): string => {
  if (!service.reservioServiceId) return barber.igUrl;

  const base = barber.reservioUrl.endsWith("/") ? barber.reservioUrl : `${barber.reservioUrl}/`;
  // resourceId pins the staff member (skips Reservio's "Kdokoliv dostupný" picker when the barber is solo)
  const resource = barber.reservioResourceId
    ? `&resourceId=${encodeURIComponent(barber.reservioResourceId)}`
    : "";
  return `${base}/booking?step=2&serviceId=${encodeURIComponent(service.reservioServiceId)}${resource}`;
};

export const ServiceSelect = ({ barber, copy, onBack, onDone }: Props) => {
  const { heading, confirmCta, backCta, loadingCta } = copy.serviceSelect;
  const { cta: fallbackCta } = copy.freezerFallback;
  const play = useSfx();

  const hasReservio = barber.services.some((s) => s.reservioServiceId !== "");
  const [pending, setPending] = useState<BookableService | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  const handleSelect = (service: BookableService) => {
    if (pending) return;
    play("glitch");
    setPending(service);
    const url = buildTargetUrl(barber, service);
    timerRef.current = window.setTimeout(() => {
      window.open(url, "_blank", "noopener,noreferrer");
      setPending(null);
      onDone();
    }, TRANSITION_MS);
  };

  return (
    <div className="relative flex flex-col p-6 md:p-8" aria-busy={pending !== null}>
      {/* Header */}
      <p className="kicker-yellow mb-2">{barber.name}</p>
      <h2 className="font-graffiti text-(--neon-yellow) mb-1 text-[clamp(1.5rem,4vw,2.1rem)] leading-[1.15]">
        {heading}
      </h2>

      {/* Service list */}
      <ul role="list" className="flex flex-col gap-3 mt-5 mb-2">
        {barber.services.map((service) => (
          <li key={service.id}>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => handleSelect(service)}
              className="service-option flex w-full items-center justify-between gap-4 border border-(--surface-card-edge) bg-[rgba(255,247,0,0.04)] px-4 py-3 text-left text-(--text-on-card) cursor-pointer"
            >
              <span className="font-graffiti text-[1.05rem] tracking-[0.04em]">
                {service.label}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <span
                  className={clsx(
                    "text-xs font-bold uppercase tracking-[0.15em]",
                    hasReservio ? "text-(--accent-yellow)" : "text-(--text-on-card-muted)",
                  )}
                >
                  {hasReservio ? confirmCta : fallbackCta}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="text-(--neon-yellow)"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* Back */}
      <button
        type="button"
        onClick={() => {
          play("back");
          onBack();
        }}
        disabled={pending !== null}
        className="self-start mt-2 cursor-pointer border-none bg-none p-0 font-[system-ui,sans-serif] text-[0.85rem] text-(--text-on-card-muted) underline underline-offset-3 transition-colors duration-200 hover:text-(--accent-yellow)"
      >
        ← {backCta}
      </button>

      {/* Transition FX — glitch/flash beat before the redirect */}
      {pending && <GlitchTransition label={loadingCta} durationMs={TRANSITION_MS} />}
    </div>
  );
};
