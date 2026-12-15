"use client";
import { testEvents } from "@/testdata/EventPostData";
import EventList from "@/components/events/EventList";
import PageContent from '@/components/shared/PageContent';
import { ALL_SECTIONS } from '@/components/forms/FilterContent';
import { ALL_MENU_SECTIONS, DEFAULT_ABOUT_LINKS } from '@/components/forms/HamburgerContent';
import { HeaderConfigPublisher } from '@/components/header/HeaderContext';
import type { HeaderConfig } from '@/components/header/header-config-data';


const headerConfig = {
  filterContent: {
    sections: [...ALL_SECTIONS],
  },
  hamburgerContent: {
    initiatives: [],
    hasUnreadNotifications: true,
    aboutLinks: [...DEFAULT_ABOUT_LINKS],
    sections: [...ALL_MENU_SECTIONS],
  },
} satisfies HeaderConfig;


export default function MyScenePage() {
  const events = testEvents;

    return(
        <>
            <HeaderConfigPublisher path="/myscene" config={headerConfig} />
            <PageContent className='mt-20'>
                <EventList events={events}/>
            </PageContent>
        </>
    );
};
