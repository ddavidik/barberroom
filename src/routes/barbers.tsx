import { createFileRoute } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { BarberSelect } from "~/components/BarberSelect";
import { GlitchTransition } from "~/components/GlitchTransition";
import { Scene } from "~/components/ui/Scene";
import { findBarber, type BarberId } from "~/domain/barbers";
import { useHandoff, HANDOFF_MS } from "~/hooks/useHandoff";
import { artwork } from "~/components/ui/ArtworkImage";
import { pageHead } from "~/domain/seo";

const CharacterSelectPage = () => {
  const navigate = Route.useNavigate();
  const { barber: initialBarber } = Route.useSearch();
  const { label, begin } = useHandoff();
  const openBook = (event: MouseEvent<HTMLAnchorElement>, barberId: BarberId) => {
    const barber = findBarber(barberId);
    if (barber)
      begin(event, barber.name, () => {
        void navigate({ to: "/book", search: { barber: barberId } });
      });
  };
  return (
    <Scene className="roster-world">
      <BarberSelect onBook={openBook} initialBarber={initialBarber} />
      {label && <GlitchTransition label={label} durationMs={HANDOFF_MS} variant="character" />}
    </Scene>
  );
};
export const Route = createFileRoute("/barbers")({
  validateSearch: (search: Record<string, unknown>): { barber?: BarberId } => ({
    barber: findBarber(search.barber)?.id,
  }),
  head: () => ({
    ...pageHead("barbers"),
    links: [
      ...pageHead("barbers").links,
      {
        rel: "preload",
        as: "image",
        imageSrcSet: artwork("room").srcSet,
        imageSizes: "(max-width: 640px) calc(100vw - 40px), (max-width: 899px) 640px, 54vw",
        fetchPriority: "high",
      },
    ],
  }),
  component: CharacterSelectPage,
});
