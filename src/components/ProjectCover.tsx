import Image from "next/image";
import { projectCovers } from "@/lib/project-covers";

type CoverProps = {
  slug: string;
  eager?: boolean;
  image?: string;
  large?: boolean;
};

export function ProjectCover({ slug, eager = false, image, large = false }: CoverProps) {
  const src = image || projectCovers[slug.toLowerCase()];
  if (!src) return null;
  return (
    <Image
      data-banner={eager || undefined}
      src={src}
      alt=""
      width={960}
      height={540}
      unoptimized={!src.startsWith("/") || src.startsWith("//") || src.endsWith(".svg")}
      loading={eager ? "eager" : "lazy"}
      sizes={eager || large ? "(min-width: 896px) 896px, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
      className="aspect-video w-full rounded-2xl object-cover"
    />
  );
}
