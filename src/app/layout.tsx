import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";
import "./journey.css";
import { PortfolioProvider } from "@/components/PortfolioProvider";
import { InteractiveBackground } from "@/components/InteractiveBackground";
import { MagneticCursor } from "@/components/MagneticCursor";
import { ClickBurstOverlay } from "@/components/ClickBurstOverlay";
import { NavbarDock } from "@/components/NavbarDock";
import { CommandPalette } from "@/components/CommandPalette";
import { TerminalOverlay } from "@/components/TerminalOverlay";
import { OwnerAuthModal } from "@/components/OwnerAuthModal";
import { AssistantDrawer } from "@/components/AssistantDrawer";
import { ResumeModal } from "@/components/ResumeModal";
import { OwnerTools } from "@/components/OwnerTools";
import { VisitTracker } from "@/components/VisitTracker";
import { CookieConsent } from "@/components/CookieConsent";
import { LiquidGlassFilter } from "@/components/LiquidGlassFilter";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const origin="https://nirmalya-portfolio.vercel.app";
const person={"@context":"https://schema.org","@type":"Person",name:"Nirmalya Ghosh",url:origin,
  image:origin+"/nirmalya-cutout.png",affiliation:{"@type":"CollegeOrUniversity",name:"KIIT University"},
  sameAs:["https://github.com/nirmalya-ghosh","https://www.linkedin.com/in/nirmalya-ghosh-422569377/","https://leetcode.com/u/nirmalya2127/"]};
export const metadata: Metadata = {
  metadataBase:new URL(origin),
  twitter:{card:"summary_large_image",images:["/share/profile"]},
  title: "Nirmalya Ghosh — Cybersecurity, AI/ML & Software Engineering",
  description:
    "Second-year B.Tech CSE student at KIIT, semester 4. Open to internships, research and engineering opportunities.",
  openGraph: {
    title: "Nirmalya Ghosh — Cybersecurity, AI/ML & Software Engineering",
    description:
      "Explore PRANSETU, StructureX and Vitalis, technical notes and verified credentials.",
    images:["/share/profile"],
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme="light" className={`${inter.variable} ${instrumentSerif.variable} antialiased`}>
      <body className="min-h-screen flex flex-col selection:bg-blue-500/30">
        <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(person)}} />
        <PortfolioProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[150] focus:bg-blue-800 focus:text-white focus:p-3">Skip to content</a>
          <LiquidGlassFilter />
          <InteractiveBackground />
          <MagneticCursor />
          <ClickBurstOverlay />
          <NavbarDock />
          <main id="main" tabIndex={-1} className="portfolio-main min-w-0 flex-1 pb-32 md:pb-28 max-w-6xl w-full mx-auto">
            {children}
          </main>
          <CommandPalette />
          <TerminalOverlay />
          <OwnerAuthModal />
          <AssistantDrawer />
          <ResumeModal />
          <OwnerTools />
          <CookieConsent />
          <VisitTracker />
        </PortfolioProvider>
      </body>
    </html>
  );
}
