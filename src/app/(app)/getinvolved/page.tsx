"use client";
import { ALL_MENU_SECTIONS, DEFAULT_ABOUT_LINKS } from '@/components/forms/HamburgerContent';
import ThemeScope from '@/components/ui/ThemeScope';
import { HeaderConfigPublisher } from '@/components/header/HeaderContext';
import type { HeaderConfig } from '@/components/header/header-config-data';


const headerConfig = {
  themeId: "midnight",
  filterContent: {
    sections: ["what", "where", "when", "blocked"],
  },
  hamburgerContent: {
    initiatives: [],
    hasUnreadNotifications: true,
    aboutLinks: [...DEFAULT_ABOUT_LINKS],
    sections: [...ALL_MENU_SECTIONS],
  },
} satisfies HeaderConfig;

export default function GetInvolvedPage() {
  return (
    <ThemeScope themeId="midnight">
      <HeaderConfigPublisher path="/getinvolved" config={headerConfig} />
      <div className="pt-[55px]">
        <p className="text-white">involment</p>
      </div>
    </ThemeScope>
  );
}