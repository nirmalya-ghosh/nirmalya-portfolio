import Image from "next/image";
import { projectCovers } from "@/lib/project-covers";
import { hasPortfolioImage, PortfolioImage } from "./PortfolioImage";

type CoverProps = {
  slug: string;
  eager?: boolean;
  image?: string;
  large?: boolean;
};

export function ProjectCover({ slug, eager = false, image, large = false }: CoverProps) {
  const src = image || projectCovers[slug.toLowerCase()];
  if (!src) return null;
  const props = {
    "data-banner": eager || undefined,
    src,
    sizes: eager || large ? "(min-width: 896px) 896px, 100vw" :
      "(min-width: 1152px) 320px, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw",
    className: "aspect-video w-full rounded-2xl object-cover",
  };
  if (hasPortfolioImage(src)) {
    return <PortfolioImage {...props} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} />;
  }
  return (
    <Image
      {...props}
      alt=""
      width={960}
      height={540}
      unoptimized={!src.startsWith("/") || src.startsWith("//") || src.endsWith(".svg")}
      loading={eager ? "eager" : "lazy"}
    />
  );
}
