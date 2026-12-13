/// <reference types="vite/client" />
import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ArtworkImage } from "~/components/ui/ArtworkImage";
import appCss from "~/styles/app.css?url";

import { Scene } from "~/components/ui/Scene";
import { SettingsProvider } from "~/context/SettingsContext";
import { useSfx } from "~/hooks/useSfx";
import { mainMenuDestination } from "~/domain/navigation";
import { getCspNonce } from "~/domain/csp";
import site from "@content/site.json";

const RootComponent = () => {
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    setInteractive(true);
    let fontFrame: number | undefined;
    const paintFrame = requestAnimationFrame(() => {
      fontFrame = requestAnimationFrame(() => {
        void import("~/styles/heading-font.css").catch(() => undefined);
      });
    });
    return () => {
      cancelAnimationFrame(paintFrame);
      if (fontFrame !== undefined) cancelAnimationFrame(fontFrame);
    };
  }, []);

  return (
    <SettingsProvider>
      <a className="skip-link" href="#main-content">
        {site.cs.ui.skip}
      </a>
      <HomeLink />

      <main id="main-content" tabIndex={-1} data-interactive={interactive}>
        <Outlet />
      </main>
    </SettingsProvider>
  );
};

const HomeLink = () => {
  const play = useSfx();
  return (
    <Link
      {...mainMenuDestination}
      aria-label={site.cs.ui.home}
      className="home-link"
      onClick={() => play("back")}
    >
      <ArtworkImage
        asset="logo"
        sizes="(max-width: 640px) 80px, 96px"
        className="brand-symbol"
        alt=""
      />
    </Link>
  );
};

const RootDocument = ({ children }: { children: ReactNode }) => (
  <html lang="cs">
    <head>
      <HeadContent />
    </head>
    <body>
      {children}
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { property: "csp-nonce", content: getCspNonce() },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { name: "theme-color", content: "#1c1d1e" },
      { property: "og:image", content: `${site.seo.siteUrl}${site.seo.ogImage}` },
      { property: "og:image:width", content: String(site.seo.ogImageWidth) },
      { property: "og:image:height", content: String(site.seo.ogImageHeight) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `${site.seo.siteUrl}${site.seo.ogImage}` },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/images/logo-trans.png", type: "image/png" },
    ],
  }),
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <>
      <title>{site.seo.pages.notFound.title}</title>
      <meta name="robots" content="noindex, follow" />
      <Scene>
        <div className="not-found">
          <h1>404</h1>
          <p>{site.cs.ui.notFound}</p>
          <Link {...mainMenuDestination} className="btn-neon">
            {site.cs.ui.homeCta}
          </Link>
        </div>
      </Scene>
    </>
  ),
});
