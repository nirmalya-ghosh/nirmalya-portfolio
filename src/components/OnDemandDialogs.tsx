"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { usePortfolio } from "./PortfolioProvider";

const CommandPalette = dynamic(() => import("./CommandPalette").then(m => m.CommandPalette));
const TerminalOverlay = dynamic(() => import("./TerminalOverlay").then(m => m.TerminalOverlay));
const OwnerAuthModal = dynamic(() => import("./OwnerAuthModal").then(m => m.OwnerAuthModal));
const AssistantDrawer = dynamic(() => import("./AssistantDrawer").then(m => m.AssistantDrawer));

// Keep the component mounted after first use for exit animations and chat history.
function OnceOpened({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  return mounted ? children : null;
}

export function OnDemandDialogs() {
  const { commandOpen, terminalOpen, authModalOpen, assistantOpen } = usePortfolio();
  return (
    <>
      <OnceOpened open={commandOpen}><CommandPalette /></OnceOpened>
      <OnceOpened open={terminalOpen}><TerminalOverlay /></OnceOpened>
      <OnceOpened open={authModalOpen}><OwnerAuthModal /></OnceOpened>
      <OnceOpened open={assistantOpen}><AssistantDrawer /></OnceOpened>
    </>
  );
}
