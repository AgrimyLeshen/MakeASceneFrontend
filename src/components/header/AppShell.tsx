"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Header from "@/components/header/Header";
import { HeaderProvider, useHeaderConfig } from "@/components/header/HeaderContext";
import ThemeScope from "@/components/ui/ThemeScope";
import type { Initiative } from "@/components/forms/HamburgerContent";

function AppContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const config = useHeaderConfig(pathname);
  const hideHeader = pathname === "/login" || pathname === "/register";

  return (
    <ThemeScope themeId={config.themeId}>
      {!hideHeader && <Header />}
      {children}
    </ThemeScope>
  );
}

export default function AppShell({ children, initiatives, isLoggedIn }: { children: ReactNode; initiatives: Initiative[]; isLoggedIn: boolean; }) {
  return (
    <HeaderProvider
      initialInitiatives={initiatives}
      initialIsLoggedIn={isLoggedIn}
    >
      <AppContent>{children}</AppContent>
    </HeaderProvider>
  );
}
