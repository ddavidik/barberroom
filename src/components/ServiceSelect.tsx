import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Barber } from "~/components/BarberCard";
import { GlitchTransition } from "~/components/GlitchTransition";
import { useSfx } from "~/hooks/useSfx";
import site from "@content/site.json";

type Props = { barber: Barber; onBack: () => void };
const PORTAL_MS = 900;
export const buildTargetUrl = (barber: Barber, service: Barber["services"][number]): string => {
  if (!service.reservioServiceId || !barber.reservioUrl) return barber.igUrl;
  const url = new URL(`${barber.reservioUrl.replace(/\/+$/, "")}/booking`);
  url.searchParams.set("step", "2");
  url.searchParams.set("serviceId", service.reservioServiceId);
  if (barber.reservioResourceId) url.searchParams.set("resourceId", barber.reservioResourceId);
  return url.toString();
};
export const ServiceSelect = ({ barber, onBack }: Props) => {
  const [portal, setPortal] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const play = useSfx();
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const feedback = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    play("glitch");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    if (timer.current) return;
    const destination = event.currentTarget.href;
    setPortal(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setPortal(false);
      window.location.assign(destination);
    }, PORTAL_MS);
  };
  return (
    <div className="service-panel">
      <h1>{site.cs.booking.serviceSelect.heading}</h1>
      <p className="service-hint">{site.cs.ui.serviceHint}</p>
      <ul className="service-list">
        {barber.services.map((service) => (
          <li key={service.id}>
            <a
              className="service-option"
              href={buildTargetUrl(barber, service)}
              rel="noopener noreferrer"
              onClick={feedback}
            >
              <span>{service.label}</span>
              <span className="service-destination">
                {service.reservioServiceId && barber.reservioUrl
                  ? site.cs.ui.reservio
                  : site.cs.ui.instagram}
                <span aria-hidden="true">↗</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="handoff-note">{site.cs.ui.handoffNote}</p>
      <button
        className="text-button"
        type="button"
        onClick={() => {
          play("back");
          onBack();
        }}
      >
        ← {site.cs.booking.serviceSelect.backCta}
      </button>
      {portal && (
        <GlitchTransition label={site.cs.ui.portal} durationMs={PORTAL_MS} variant="character" />
      )}
    </div>
  );
};
