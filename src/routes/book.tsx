import { createFileRoute, redirect } from "@tanstack/react-router";
import { Scene } from "~/components/ui/Scene";
import { ArtworkImage } from "~/components/ui/ArtworkImage";
import { BookingProgress } from "~/components/BookingProgress";
import { ServiceSelect } from "~/components/ServiceSelect";
import { findBarber } from "~/domain/barbers";
import { pageHead } from "~/domain/seo";
import site from "@content/site.json";

type BookSearch = {
  barber?: string;
};

const validateSearch = (search: Record<string, unknown>): BookSearch => ({
  barber: typeof search.barber === "string" ? search.barber : undefined,
});

const BookPage = () => {
  const { barber: activeBarber } = Route.useRouteContext();
  return (
    <Scene className="booking-world">
      <section className="game-screen booking-screen">
        <BookingProgress step={1} barber={activeBarber.id} />
        <div className="booking-layout">
          <aside className="booking-identity">
            <ArtworkImage
              asset={`${activeBarber.id}-photo`}
              sizes="(max-width: 640px) 76px, 480px"
              alt=""
              style={{ objectPosition: activeBarber.photoPosition }}
            />
            <div>
              <p className="kicker-yellow">{site.cs.ui.selected}</p>
              <h2>{activeBarber.name}</h2>
              <p>{activeBarber.skill}</p>
            </div>
          </aside>
          <ServiceSelect barber={activeBarber} />
        </div>
      </section>
    </Scene>
  );
};

export const Route = createFileRoute("/book")({
  head: () => pageHead("booking"),
  validateSearch,
  beforeLoad: ({ search }) => {
    const barber = findBarber(search.barber);
    if (!barber) throw redirect({ to: "/barbers", replace: true });
    return { barber };
  },
  component: BookPage,
});
