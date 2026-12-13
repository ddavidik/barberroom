import type { ImgHTMLAttributes } from "react";
import manifest from "~/generated/artwork.json";

export type ArtworkKey = keyof typeof manifest;
export const artwork = (key: string) => {
  if (!(key in manifest)) throw new Error(`Unknown artwork: ${key}`);
  return manifest[key as ArtworkKey];
};
export const ArtworkImage = ({
  asset,
  sizes,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "width" | "height"> & {
  asset: string;
  sizes: string;
}) => {
  const image = artwork(asset);
  return (
    <img
      src={image.src}
      srcSet={image.srcSet}
      width={image.width}
      height={image.height}
      sizes={sizes}
      decoding="async"
      {...props}
    />
  );
};
