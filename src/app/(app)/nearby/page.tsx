"use client";

import { FilterData } from "@/components/forms/Filter";
import { ALL_MENU_SECTIONS, DEFAULT_ABOUT_LINKS } from "@/components/forms/HamburgerContent";
import ThemeScope from "@/components/ui/ThemeScope";
import { HeaderConfigPublisher } from "@/components/header/HeaderContext";
import type { HeaderConfig } from "@/components/header/header-config-data";


const headerConfig = {
  themeId: "sunset",
  filterContent: {
    sections: ["what", "where", "when"],
  },
  hamburgerContent: {
    initiatives: [],
    hasUnreadNotifications: true,
    aboutLinks: [...DEFAULT_ABOUT_LINKS],
    sections: [...ALL_MENU_SECTIONS],
  },
} satisfies HeaderConfig;

export default function NearbyPage() {
  return (
    <ThemeScope themeId="sunset">
      <HeaderConfigPublisher path="/nearby" config={headerConfig} />
      <div className="pt-[55px]" />
    </ThemeScope>
  );
}