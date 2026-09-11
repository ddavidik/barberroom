/// <reference types="vite/client" />
import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "~/styles/app.css?url";

import { useRevealOnScroll } from "~/hooks/useReveal";
import { SettingsProvider } from "~/context/SettingsContext";
import { OptionsMenu } from "~/components/OptionsMenu";
import { useSfx } from "~/hooks/useSfx";
import site from "@content/site.json";

const RootComponent = () => {
  useRevealOnScroll();

  return (
    <SettingsProvider>
      <a className="skip-link" href="#main-content">
        {site.cs.ui.skip}
      </a>
      {/* Fixed logo — home button on every game screen */}
      <HomeLink />

      {/* Options menu — gear, top-right on every game screen */}
      <OptionsMenu />

      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
    </SettingsProvider>
  );
};

const HomeLink = () => {
  const play = useSfx();
  return (
    <Link to="/" aria-label={site.cs.ui.home} className="home-link" onClick={() => play("back")}>
      <img src="/images/logo-trans.png" alt="" className="h-10 w-auto" />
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
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { name: "theme-color", content: "#808080" },
      { title: site.seo.defaultTitle },
      {
        name: "description",
        content: site.seo.defaultDescription,
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: site.seo.siteName },
      { property: "og:title", content: site.seo.defaultTitle },
      { property: "og:description", content: site.seo.defaultDescription },
      { property: "og:url", content: site.seo.siteUrl },
      { property: "og:image", content: `${site.seo.siteUrl}${site.seo.ogImage}` },
      { property: "og:image:width", content: String(site.seo.ogImageWidth) },
      { property: "og:image:height", content: String(site.seo.ogImageHeight) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: site.seo.defaultTitle },
      { name: "twitter:description", content: site.seo.defaultDescription },
      { name: "twitter:image", content: `${site.seo.siteUrl}${site.seo.ogImage}` },
    ],
    links: [
      {
        rel: "preload",
        href: "/fonts/ChakraPetch-Bold.ttf",
        as: "font",
        type: "font/ttf",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/Nunito-ExtraLight.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/images/logo-trans.png", type: "image/png" },
    ],
  }),
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <h1 className="font-graffiti neon-text-dim text-[clamp(3rem,10vw,6rem)]">404</h1>
      <p className="text-(--text-secondary)">{site.cs.ui.notFound}</p>
      <a href="/" className="btn-neon-metal">
        {site.cs.ui.homeCta}
      </a>
    </div>
  ),
});
