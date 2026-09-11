import { useSfx } from "~/hooks/useSfx";
import { SpaciousDetails } from "~/components/SpaciousDetails";
import site from "@content/site.json";
export type BarberAvatarConfig = {
  style: "fade" | "mullet" | "beanie";
  color: string;
  /** Rigged GLB with Idle and Select animation clips. */
  modelUrl?: string;
  posterUrl?: string;
  animateSelection?: boolean;
};

export type Barber = {
  id: string;
  name: string;
  motto: string;
  skill: string;
  about: string;
  ig: string;
  igUrl: string;
  reservioUrl?: string;
  reservioResourceId: string;
  avatar?: BarberAvatarConfig;
  services: { id: string; label: string; reservioServiceId: string }[];
  photo: string;
  photoPosition: string;
};

type Props = {
  biographyOpen?: boolean;
  onBiographyChange: (open: boolean) => void;
  position: "center" | "left" | "right";
  barber: Barber;
  selected: boolean;
  onSelect: () => void;
  onBook: () => void;
};

export const BarberCard = ({
  barber,
  selected,
  onSelect,
  onBook,
  position,
  biographyOpen,
  onBiographyChange,
}: Props) => {
  const play = useSfx();
  return (
    <article
      className="character-card"
      data-selected={selected}
      data-position={position}
      aria-label={barber.name}
    >
      <button
        type="button"
        className="character-portrait"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`${site.cs.ui.select}: ${barber.name}`}
      >
        <img
          src={barber.photo}
          alt=""
          style={{ objectPosition: barber.photoPosition }}
          width="600"
          height="720"
        />
        <span className="character-status">
          {selected ? `✓ ${site.cs.ui.selected}` : site.cs.ui.select}
        </span>
        <span className="character-name">{barber.name}</span>
      </button>
      <div className="character-info" inert={!selected}>
        <p className="character-skill">{barber.skill}</p>
        <p className="character-motto">"{barber.motto}"</p>
        <button type="button" className="btn-neon" onClick={onBook}>
          {site.cs.barbers.bookCta}
          <span aria-hidden="true">↗</span>
        </button>
        <SpaciousDetails
          className="character-bio"
          active={selected}
          open={biographyOpen}
          onOpenChange={onBiographyChange}
        >
          <summary>{site.cs.ui.profile}</summary>
          <p>{barber.about}</p>
          <a
            onClick={() => play("confirm")}
            href={barber.igUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {barber.ig}
            <span className="sr-only"> — {site.cs.ui.newTab}</span>
          </a>
        </SpaciousDetails>
      </div>
    </article>
  );
};
