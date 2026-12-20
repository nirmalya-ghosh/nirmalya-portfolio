import Image from "next/image";
import { ViewTransition } from "react";
import { projectCovers } from "@/lib/project-covers";
import { hasPortfolioImage, PortfolioImage } from "./PortfolioImage";

type CoverProps = {
  slug: string;
  eager?: boolean;
  image?: string;
  large?: boolean;
  shared?: boolean;
};

export function ProjectCover({ slug, eager = false, image, large = false, shared = eager }: CoverProps) {
  const src = image || projectCovers[slug.toLowerCase()];
  if (!src) return null;
  const props = {
    "data-banner": eager || undefined,
    src,
    sizes: eager || large ? "(min-width: 896px) 896px, 100vw" :
      "(min-width: 1152px) 320px, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw",
    className: "aspect-video w-full rounded-2xl object-cover",
  };
  const cover = hasPortfolioImage(src) ? (
    <PortfolioImage {...props} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} />
  ) : (
    <Image
      {...props}
      alt=""
      width={960}
      height={540}
      unoptimized={!src.startsWith("/") || src.startsWith("//") || src.endsWith(".svg")}
      loading={eager ? "eager" : "lazy"}
    />
  );
  // Only one instance per slug participates, even when the archive also lists it.
  return shared ? (
    <ViewTransition name={`cover-${slug}`} share="cover-morph" enter={eager ? "cover-enter" : "none"} default="none">
      {cover}
    </ViewTransition>
  ) : cover;
}
