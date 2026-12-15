"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { FilterPools } from "@/components/forms/FilterDataProvider";
import { FilterDataProvider } from "@/components/forms/FilterDataProvider";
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

export default function AppShell({ children, initiatives, isLoggedIn, filterPools }: {
  children: ReactNode;
  initiatives: Initiative[];
  isLoggedIn: boolean;
  filterPools: FilterPools;
}) {
  return (
    <FilterDataProvider value={filterPools}>
      <HeaderProvider
        initialInitiatives={initiatives}
        initialIsLoggedIn={isLoggedIn}
      >
        <AppContent>{children}</AppContent>
      </HeaderProvider>
    </FilterDataProvider>
  );
}
