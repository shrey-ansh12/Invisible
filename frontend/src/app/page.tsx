"use client";

import { HeroLanding } from "@/components/landing/HeroLanding";
import { Navbar } from "@/components/layout/Navbar";
import { AppProvider, useApp } from "@/components/providers/AppProvider";
import { ToastStack } from "@/components/ui/ToastStack";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";

function AppRoot() {
  const { isAuthenticated } = useApp();

  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      {isAuthenticated ? <WorkspaceShell /> : <HeroLanding />}
      <ToastStack />
    </div>
  );
}

export default function HomePage() {
  return (
    <AppProvider>
      <AppRoot />
    </AppProvider>
  );
}
