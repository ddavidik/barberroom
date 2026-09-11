import { createFileRoute } from "@tanstack/react-router";
import site from "@content/site.json";
import { About } from "~/components/About";

const StartPage = () => (
  <div className="start-page">
    <section className="sign-stage">
      <p className="location-label">{site.cs.ui.location}</p>
      <h1 className="font-logo neon-text">
        {site.cs.ui.brand[0]}
        <br />
        {site.cs.ui.brand[1]}
      </h1>
    </section>
    <About />
    <footer className="site-footer">
      <span>{site.cs.flow.start.addressLine}</span>
      <span>{site.cs.footer.copyright}</span>
    </footer>
  </div>
);
export const Route = createFileRoute("/")({ component: StartPage });
