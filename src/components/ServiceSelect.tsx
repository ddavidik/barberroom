import { Link } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import type { Barber } from "~/domain/barbers";
import { bookingDestination } from "~/domain/booking";
import { GlitchTransition } from "~/components/GlitchTransition";
import { useHandoff, HANDOFF_MS } from "~/hooks/useHandoff";
import site from "@content/site.json";
import { BackLabel } from "~/components/ui/BackLabel";

export const ServiceSelect = ({ barber }: { barber: Barber }) => {
  const { label, begin } = useHandoff();
  const feedback = (event: MouseEvent<HTMLAnchorElement>) => {
    const destination = event.currentTarget.href;
    begin(event, site.cs.ui.portal, () => window.location.assign(destination));
  };
  return (
    <div className="service-panel">
      <h1>{site.cs.booking.serviceSelect.heading}</h1>
      <p className="service-hint">{site.cs.ui.serviceHint}</p>
      <ul className="service-list">
        {barber.services.map((service) => {
          const destination = bookingDestination(barber, service);
          return (
            <li key={service.id}>
              <a
                className="service-option"
                href={destination.url}
                rel="noopener noreferrer"
                onClick={feedback}
              >
                <span>{service.label}</span>
                <span className="service-destination">
                  {destination.provider === "reservio" ? site.cs.ui.reservio : site.cs.ui.instagram}
                  <span aria-hidden="true">↗</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="handoff-note">{site.cs.ui.handoffNote}</p>
      <Link className="back-action" to="/barbers" search={{ barber: barber.id }}>
        <BackLabel>{site.cs.booking.serviceSelect.backCta}</BackLabel>
      </Link>
      {label && (
        <GlitchTransition label={site.cs.ui.portal} durationMs={HANDOFF_MS} variant="character" />
      )}
    </div>
  );
};
