import site from "@content/site.json";
import content from "@content/barbers.json";

export const barberIds = ["lukas", "filas", "freezer"] as const;
export type BarberId = (typeof barberIds)[number];
export type Service = { id: string; label: string; reservioServiceId: string };
export type Booking =
  | { provider: "reservio"; url: string; resourceId?: string }
  | { provider: "instagram"; url: string };
export type BarberAvatarConfig = {
  style: "fade" | "mullet" | "beanie";
  color: string;
  modelUrl?: string;
  animateSelection?: boolean;
};
export type Artwork = {
  foreground: string;
  background: string;
  mask?: string;
};
export type Barber = {
  id: BarberId;
  name: string;
  motto: string;
  skill: string;
  profileLabel: string;
  aboutPreview: string;
  about: string;
  ig: string;
  igUrl: string;
  booking: Booking;
  services: Service[];
  photo: string;
  photoPosition: string;
  artwork: Artwork;
  avatar?: BarberAvatarConfig;
};
export const isBarberId = (value: unknown): value is BarberId =>
  typeof value === "string" && barberIds.some((id) => id === value);

const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected content object");
  return value as Record<string, unknown>;
};
const text = (value: unknown, allowEmpty = false): string => {
  if (typeof value !== "string" || (!allowEmpty && !value.trim()))
    throw new Error("Expected content string");
  return value;
};
const destination = (value: unknown, provider: "reservio" | "instagram"): string => {
  const url = new URL(text(value));
  const host = url.hostname;
  const known =
    provider === "instagram"
      ? host === "www.instagram.com" || host === "instagram.com"
      : host === "www.reservio.cz" ||
        host === "reservio.cz" ||
        host === "reservio.com" ||
        host.endsWith(".reservio.com");
  if (url.protocol !== "https:" || !known || url.username || url.password)
    throw new Error("Invalid booking host");
  return url.toString();
};

export const parseBarbers = (value: unknown, assetExists?: (path: string) => boolean): Barber[] => {
  if (!Array.isArray(value) || !value.length) throw new Error("Expected barber catalog");
  const seen = new Set<string>();
  const asset = (path: unknown): string => {
    const url = text(path);
    if (!url.startsWith("/") || url.includes("..") || (assetExists && !assetExists(url)))
      throw new Error(`Missing or invalid asset: ${url}`);
    return url;
  };
  return value.map((item) => {
    const row = record(item);
    if (!isBarberId(row.id) || seen.has(row.id)) throw new Error("Invalid or duplicate barber ID");
    seen.add(row.id);
    const config = record(row.booking);
    const booking: Booking =
      config.provider === "reservio"
        ? {
            provider: "reservio",
            url: destination(config.url, "reservio"),
            resourceId: config.resourceId === undefined ? undefined : text(config.resourceId, true),
          }
        : config.provider === "instagram"
          ? { provider: "instagram", url: destination(config.url, "instagram") }
          : (() => {
              throw new Error("Unknown booking provider");
            })();
    const artwork = record(row.artwork);
    if (artwork.stage !== "barberRoom") throw new Error("Unknown artwork stage");
    if (!Array.isArray(row.services) || !row.services.length) throw new Error("Missing services");
    const serviceIds = new Set<string>();
    const services = row.services.map((item) => {
      const service = record(item);
      const id = text(service.id);
      if (serviceIds.has(id)) throw new Error("Duplicate service ID");
      serviceIds.add(id);
      return {
        id,
        label: text(service.label),
        reservioServiceId: text(service.reservioServiceId, true),
      };
    });
    const avatar = row.avatar === undefined ? undefined : record(row.avatar);
    if (avatar && avatar.style !== "fade" && avatar.style !== "mullet" && avatar.style !== "beanie")
      throw new Error("Invalid avatar style");
    return {
      id: row.id,
      name: text(row.name),
      motto: text(row.motto),
      skill: text(row.skill),
      profileLabel: text(row.profileLabel),
      aboutPreview: text(row.aboutPreview),
      about: text(row.about),
      ig: text(row.ig),
      igUrl: destination(row.igUrl, "instagram"),
      booking,
      services,
      photo: asset(row.photo),
      photoPosition: text(row.photoPosition),
      artwork: {
        foreground: asset(artwork.foreground),
        background: asset(site.assets.barberRoomStage),
        mask: artwork.mask === undefined ? undefined : asset(artwork.mask),
      },
      avatar: avatar
        ? {
            style: avatar.style as BarberAvatarConfig["style"],
            color: text(avatar.color),
            modelUrl: avatar.modelUrl === undefined ? undefined : asset(avatar.modelUrl),
            animateSelection:
              avatar.animateSelection === undefined ? undefined : Boolean(avatar.animateSelection),
          }
        : undefined,
    };
  });
};

export const barbers = parseBarbers(content);
export const findBarber = (id: unknown): Barber | undefined =>
  barbers.find((barber) => barber.id === id);
