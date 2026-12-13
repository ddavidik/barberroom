import { useSfx } from "~/hooks/useSfx";
import { Link } from "@tanstack/react-router";
import type { BarberId } from "~/domain/barbers";
import site from "@content/site.json";
export const BookingProgress = ({ step, barber }: { step: number; barber?: BarberId }) => {
  const play = useSfx();
  return (
    <ol className="booking-progress" aria-label={site.cs.ui.progress}>
      {site.cs.ui.steps.map((label, index) => (
        <li key={label} aria-current={index === step ? "step" : undefined}>
          {index === 0 && step > 0 ? (
            <Link onClick={() => play("back")} to="/barbers" search={{ barber }}>
              <span>01</span>
              {label}
            </Link>
          ) : (
            <>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {label}
            </>
          )}
        </li>
      ))}
    </ol>
  );
};
