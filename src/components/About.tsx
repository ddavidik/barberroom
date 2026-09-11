import { useSfx } from "~/hooks/useSfx";
import { SpaciousDetails } from "~/components/SpaciousDetails";
import { Link } from "@tanstack/react-router";
import site from "@content/site.json";

export const About = () => {
  const play = useSfx();
  return (
    <section id="about" className="shop-intro">
      <div className="shop-intro-inner">
        <div className="shop-copy">
          <span className="spray-label">{site.cs.ui.shopTag}</span>
          <h2>{site.cs.about.heading}</h2>
          <Link to="/barbers" onClick={() => play("confirm")} className="btn-neon btn-neon-lg">
            {site.cs.flow.start.cta}
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <img
          className="shop-dog"
          src="/images/barber-room-dog.png"
          alt=""
          width="480"
          height="480"
        />
        <div className="shop-story-row">
          <SpaciousDetails className="shop-story">
            <summary>{site.cs.about.label}</summary>
            <p>{site.cs.about.body}</p>
          </SpaciousDetails>
        </div>
      </div>
    </section>
  );
};
