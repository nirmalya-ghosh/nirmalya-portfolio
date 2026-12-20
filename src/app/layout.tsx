import { origin } from "@/lib/portfolioSeo";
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
import { ClarityAnalytics } from "@/components/ClarityAnalytics";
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

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  authors: [{ name: "Nirmalya Ghosh", url: origin }],
  robots: { index: true, follow: true },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || "nu83_7qcz7EjUvkWfVRAysKKNPEY8doKkIErUy3acBc" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme="light" className={`${inter.variable} ${instrumentSerif.variable} antialiased`}>
      <body className="min-h-screen flex flex-col selection:bg-blue-500/30">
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
          <ClarityAnalytics />
        </PortfolioProvider>
      </body>
    </html>
  );
}
