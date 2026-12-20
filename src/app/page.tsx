import HomePage from "./HomePage";
import { origin, portfolioSeo } from "@/lib/portfolioSeo";

export const metadata = portfolioSeo(
  "/",
  "Nirmalya Ghosh | Software Engineering, AI/ML & Cybersecurity | KIIT",
  "Nirmalya Ghosh is a computer science student at KIIT. Explore PRANSETU, StructureX and Vitalis, plus research, awards and engineering notes."
);

const profile = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: origin + "/",
  name: "Nirmalya Ghosh",
  mainEntity: {
    "@type": "Person",
    "@id": origin + "/#person",
    name: "Nirmalya Ghosh",
    url: origin + "/",
    image: origin + "/nirmalya-cutout.png",
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: "Kalinga Institute of Industrial Technology",
      alternateName: "KIIT",
    },
    knowsAbout: ["Software engineering", "Machine learning", "Cybersecurity"],
    sameAs: [
      "https://github.com/nirmalya-ghosh",
      "https://www.linkedin.com/in/nirmalya-ghosh-422569377/",
      "https://leetcode.com/u/nirmalya2127/",
    ],
  },
};

export default function Page() {
  return <>
    <HomePage />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile) }} />
  </>;
}
