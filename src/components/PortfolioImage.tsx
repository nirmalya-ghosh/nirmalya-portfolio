import type { ComponentProps } from "react";
import manifest from "@/lib/portfolio-images.json";

const images: Record<string, {
  width: number;
  height: number;
  variants: Record<string, string>;
}> = manifest;

export function hasPortfolioImage(path: string) {
  return Object.hasOwn(images, path);
}

// The browser can select a pre-encoded file before React loads.
export function PortfolioImage({ src, sizes, loading = "lazy", ...props }:
  ComponentProps<"img"> & { src: string; sizes: string }) {
  const { width, height, variants } = images[src];
  const sources = Object.entries(variants);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized local WebP files
    <img
      {...props}
      alt={props.alt ?? ""}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      sizes={loading === "lazy" ? "auto, " + sizes : sizes}
      srcSet={sources.map(([size, path]) => `${path} ${size}w`).join(", ")}
      src={sources[1]?.[1] ?? sources[0][1]}
    />
  );
}
