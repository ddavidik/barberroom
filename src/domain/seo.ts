import site from "@content/site.json";

export const indexablePages = {
  home: "/",
  barbers: "/barbers",
  filas: "/hry/filas",
  lukas: "/hry/lukas",
  freezer: "/hry/freezer",
} as const;
type SeoPage = keyof typeof site.seo.pages;
export const canonicalUrl = (path: string) => new URL(path, site.seo.siteUrl).href;
export const pageHead = (page: SeoPage) => {
  const { title, description } = site.seo.pages[page];
  const path =
    page in indexablePages ? indexablePages[page as keyof typeof indexablePages] : undefined;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: site.seo.siteName },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(path
        ? [{ property: "og:url", content: canonicalUrl(path) }]
        : [{ name: "robots", content: "noindex, follow" }]),
    ],
    links: path ? [{ rel: "canonical", href: canonicalUrl(path) }] : [],
  };
};
export const localBusiness = {
  "@context": "https://schema.org",
  "@type": "HairSalon",
  name: site.cs.business.name,
  url: canonicalUrl("/"),
  image: canonicalUrl(site.seo.ogImage),
  address: {
    "@type": "PostalAddress",
    streetAddress: site.cs.business.streetAddress,
    addressLocality: site.cs.business.addressLocality,
    postalCode: site.cs.business.postalCode,
    addressCountry: site.cs.business.addressCountry,
  },
};
