// Barber Room — About section: dark lower half of the start screen, hosts the flow CTA
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import site from "@content/site.json";

const { label, heading, body } = site.cs.about;
const { cta } = site.cs.flow.start;

// Force 2-line heading: line1 = first word, line2 = middle + last word (red)
const headingWords = heading.trim().split(" ");
const headingLine1 = headingWords[0]; // "Nekompromisní"
const headingLast = headingWords.at(-1) ?? ""; // "shop" → red
const headingLine2 = headingWords.slice(1, -1).join(" "); // "barber"

// Body stays open where there is room: desktop widths on tall-enough screens
const ALWAYS_OPEN_QUERY = "(min-width: 768px) and (min-height: 721px)";

export const About = () => {
  const [expanded, setExpanded] = useState(false);
  const [alwaysOpen, setAlwaysOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(ALWAYS_OPEN_QUERY);
    const update = () => setAlwaysOpen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const open = expanded || alwaysOpen;

  return (
    <section
      id="about"
      className="relative flex flex-col flex-1 min-h-0 overflow-hidden bg-(--surface-card) px-3 md:px-10 border-t border-white/10"
    >
      {/* Mobile: flex column (head → CTA → toggle/body, dog absolute behind).
          Desktop: CTA is its own centered row; heading/body left, dog right below it. */}
      <div className="relative z-10 w-full mx-auto max-w-225 flex flex-col flex-1 py-6 md:grid md:h-full md:grid-cols-[minmax(0,60%)_minmax(0,40%)] md:grid-rows-[auto_minmax(0,auto)_minmax(0,1fr)] md:gap-x-8 md:gap-y-5 md:py-7">
        {/* Kicker + heading */}
        <div className="relative z-10 flex flex-col items-center text-center md:col-start-1 md:row-start-2 md:mt-24 md:items-start md:text-left">
          <h2 className="font-graffiti reveal reveal-delay-1 text-[clamp(1.6rem,3vw,2.5rem)] leading-[1.1] text-(--neon-yellow)">
            {headingLine1}
            <br />
            <span className="tag-underline text-(--accent-red)">{headingLine2}</span> {headingLast}
          </h2>
        </div>

        {/* Flow CTA — mid-screen; full-width-centered row above the content on desktop */}
        <Link
          to="/barbers"
          className="btn-neon relative z-10 mx-auto self-center md:col-span-2 md:row-start-1 md:justify-self-center mt-6 md:mt-0 reveal in reveal-delay-2 btn-neon-lg"
        >
          {cta}
        </Link>

        {/* Toggle + collapsible body */}
        <div className="relative z-10 flex flex-col items-center text-center md:col-start-1 md:row-start-3 md:mt-6 md:items-start md:text-left">
          {!alwaysOpen && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={open}
              aria-controls="about-body"
              className="accordion-toggle inline-flex items-center gap-2 mt-6 px-3 py-1.5 cursor-pointer reveal in reveal-delay-2 border border-[rgba(255,247,0,0.5)] bg-transparent font-graffiti uppercase text-(--accent-yellow) text-[0.72rem] tracking-[0.15em]"
            >
              {label}
              <span
                aria-hidden="true"
                className={"transition-transform duration-200 " + (open ? "rotate-45" : "")}
              >
                +
              </span>
            </button>
          )}

          {/* About body — inline accordion on mobile / short screens, always open on desktop */}
          <div
            id="about-body"
            className={`accordion-body w-full ${open ? "open" : ""}`}
            aria-hidden={!open}
          >
            <p className="text-base text-left leading-relaxed font-[system-ui,sans-serif] text-[rgba(255,255,255,0.85)]">
              {body}
            </p>
          </div>
        </div>

        {/* Dog — faded backdrop on mobile (dims while menu open), right column on desktop.
            overflow-hidden clips any bleed. */}
        <div className="reveal reveal-delay-1 absolute inset-0 z-0 flex items-center justify-center overflow-hidden md:static md:z-auto md:col-start-2 md:row-start-2 md:row-span-2 md:pb-28">
          <img
            src="/images/barber-room-dog.png"
            alt="Barber Room dog"
            className={`max-h-[70dvh] max-w-full w-auto object-contain drop-shadow-[0_0_32px_rgba(255,34,0,0.25)] transition-opacity duration-300 md:max-h-full ${
              open ? "opacity-10 md:opacity-100" : "opacity-20 md:opacity-100"
            }`}
          />
        </div>
      </div>
    </section>
  );
};
