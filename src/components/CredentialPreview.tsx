import { useState } from "react";
import manifest from "@/lib/credential-previews.json";

const base = "/previews/credentials/";
const images: Record<string, { width: number; height: number; previews: string[] }> = manifest;

type Props = {
  src: string;
  alt: string;
  className: string;
  sizes: string;
  onError?: () => void;
};

// Only thumbnails use these files. The detail dialogs still show the original.
export function CredentialPreview({ src, alt, className, sizes, onError }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const image = images[src];
  const previews = failedSrc === src ? undefined : image?.previews;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static, responsive WebP variants
    <img
      alt={alt}
      className={className}
      width={image?.width}
      height={image?.height}
      loading="lazy"
      decoding="async"
      sizes={previews ? `auto, ${sizes}` : undefined}
      srcSet={previews ? `${base}${previews[0]} 352w, ${base}${previews[1]} 640w` : undefined}
      src={previews ? base + previews[0] : src}
      onError={previews ? () => setFailedSrc(src) : onError}
    />
  );
}
