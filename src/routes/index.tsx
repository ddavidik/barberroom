import { createFileRoute } from "@tanstack/react-router";
import site from "@content/site.json";
import { About } from "~/components/About";

const { addressLine } = site.cs.flow.start;
const { addressStreet, addressCity, copyright } = site.cs.footer;

const StartPage = () => (
  <>
    {/* Desktop: neon sign + dark About = exact one viewport. Mobile: free-flow */}
    <div className="flex flex-col min-h-dvh md:h-dvh">
      {/* Neon sign — mobile: tall, clears the fixed logo/gear row */}
      <section className="shrink-0 flex flex-col items-center justify-center px-6 pt-20 pb-10 text-center md:py-6 md:h-[42dvh]">
        <h1 className="font-logo neon-text select-none reveal in text-[clamp(3rem,11vw,7rem)] leading-[0.95] tracking-[0.06em]">
          BARBER
          <br />
          ROOM
        </h1>
      </section>

      <About />

      {/* Address micro-line — continues the black section */}
      <footer className="bg-(--surface-card) font-[system-ui,sans-serif] shrink-0 flex flex-col items-center gap-0.5 px-6 pt-2 pb-3 text-center text-[0.72rem] text-(--text-muted)">
        <span>{addressLine || `${addressStreet} ${addressCity}`}</span>
        <span>{copyright}</span>
      </footer>
    </div>
  </>
);

export const Route = createFileRoute("/")({
  component: StartPage,
});
