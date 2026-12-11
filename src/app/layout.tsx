import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";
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
import { OwnerInlineBar } from "@/components/OwnerInlineBar";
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

export const metadata: Metadata = {
  title: "Nirmalya Ghosh — AI/ML & Software Engineering Portfolio",
  description:
    "19-year-old B.Tech CSE student at KIIT ('29). LeetCode Knight (1,737 · Top 11.67%), AI/ML builder, and security-first full-stack engineer.",
  openGraph: {
    title: "Nirmalya Ghosh — Software Builder & AI/ML Engineer",
    description:
      "Apple Liquid Glass interactive 3D portfolio featuring live GitHub projects, LeetCode Knight stats, and LinkedIn certifications.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" className={`${inter.variable} ${instrumentSerif.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col selection:bg-blue-500/30">
        <PortfolioProvider>
          <LiquidGlassFilter />
          <InteractiveBackground />
          <MagneticCursor />
          <ClickBurstOverlay />
          <NavbarDock />
          <main className="flex-1 pt-20 sm:pt-24 pb-28 sm:pb-24 px-3.5 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto">
            {children}
          </main>
          <CommandPalette />
          <TerminalOverlay />
          <OwnerAuthModal />
          <AssistantDrawer />
          <ResumeModal />
          <OwnerInlineBar />
          <CookieConsent />
        </PortfolioProvider>
      </body>
    </html>
  );
}
