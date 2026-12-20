import type { Metadata } from "next";

export const origin = "https://nirmalya-portfolio.vercel.app";

export function portfolioSeo(path: string, title: string, description: string, image = "/share/profile"): Metadata {
  const url = new URL(path, origin).href;
  const images = [image];
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Nirmalya Ghosh", type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
