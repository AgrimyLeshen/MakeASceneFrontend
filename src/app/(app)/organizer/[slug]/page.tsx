"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { organizerTestData } from "@/testdata/organizer";
import EventCard from "@/components/events/EventCard";
import PageContent from "@/components/shared/PageContent";
import OrganizerSection from "@/components/sections/OrganizerSections";
import { FilterData } from '@/components/forms/Filter';
import { ALL_SECTIONS } from '@/components/forms/FilterContent';
import { ALL_MENU_SECTIONS, DEFAULT_ABOUT_LINKS } from '@/components/forms/HamburgerContent';
import { HeaderConfigPublisher } from '@/components/header/HeaderContext';
import type { HeaderConfig } from '@/components/header/header-config-data';
import MaskIcon from "@/components/shared/MaskIcon";

type User = {
  id: string;
  email: string;
};

const filters: FilterData[] = [
  { id: "music", name: "Musik" },                                   // none
  { id: "sport", name: "Sport", selection: "include" },             // include
  { id: "ads", name: "Werbung", selection: "exclude" },             // exclude
  { id: "news", name: "News", mark: "subscribed", selection: "include" }, // subscribed + include
  { id: "talk", name: "Talk", mark: "subscribed", selection: "exclude" }, // subscribed + exclude
  { id: "spam", name: "Spam", mark: "blocked" },                    // blocked (always exclude)
];

export const headerConfig = {
  filterContent: {
    sections: [...ALL_SECTIONS],
    subscribedTags: filters,
    locations: filters,
    whatTags: filters,
    blockedTags: filters,
  },
  hamburgerContent: {
    initiatives: [
      { id: "a", name: "Initiative Name", hasNotification: true, href: "/organizer" },
      { id: "b", name: "Initiative Name", href: "/initiative/b" },
    ],
    hasUnreadNotifications: true,
    aboutLinks: [...DEFAULT_ABOUT_LINKS],
    sections: [...ALL_MENU_SECTIONS],
  },
} satisfies HeaderConfig;

export default function OrganizerPage() {
    const { slug } = useParams<{ slug: string }>();
    const router = useRouter();

    const organizer = organizerTestData.find(
        (item) => item.URL === slug
    );

    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [loadingUser, setLoadingUser] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function fetchCurrentUser() {
            try {
                const res = await fetch("/api/auth/me", {
                    cache: "no-store",
                });

                if (res.status === 401) {
                    if (!cancelled) {
                        setCurrentUser(null);
                    }
                    return;
                }

                if (!res.ok) {
                    throw new Error(
                    `User konnte nicht geladen werden (${res.status}).`
                    );
                }

                const user: User = await res.json();

                if (!cancelled) {
                    setCurrentUser(user);
                }
                } catch (error) {
                console.error("Error fetching current user:", error);

                if (!cancelled) {
                    setCurrentUser(null);
                }
                } finally {
                if (!cancelled) {
                    setLoadingUser(false);
                }
            }
        }

        fetchCurrentUser();

        return () => {
            cancelled = true;
        };
        }, [slug]);

    if (!organizer) {
        return <div className="p-10">Organizer not found</div>;
    }

    const isOwner =
        currentUser !== null &&
        (organizer.owners?.includes(Number(currentUser.id)) ?? false);

    const [backgroundColor, accentColor, textColor] = organizer.colors;

    const [isSubscribed, setIsSubscribed] = useState(false);
    const [isNotification, setisNotification] = useState(false);

    return (
        <>
            <HeaderConfigPublisher path="/myscene" config={headerConfig} />
            {/* Banner */}
            <div style={{ backgroundColor, color: textColor }} className="pb-16 lg:pt-12 md:pt-13 sm:pt-14 pt-14">
                <div className="relative w-full">
                    {/* Bannerimage */}
                    <img
                        src={organizer.banner}
                        alt={`${organizer.name} banner`}
                        className="w-full h-72 object-cover"
                    />

                    {/* Top left field */}
                    <div 
                        className="absolute top-0 left-0 inline-flex max-w-[55%] items-center gap-3 rounded-br-lg bg-header/50 px-3 py-2 text-text"
                        style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 80%, transparent)`, color: textColor}}
                    >
                        <img
                            src={organizer.profilePic}
                            alt="profilePic"
                            className="h-6 md:h-8 lg:h-9 aspect-square rounded-md object-cover shrink-0"
                        />
                        <span className="inline-block w-fit max-w-full min-w-0 text-[clamp(11px,3cqw,16px)] font-semibold [overflow-wrap:anywhere]">{organizer.name}</span>
                    </div>

                    {/* Top right field */}
                    {!isOwner ? (
                        <div className="absolute max-w-[calc(100%-150px)] top-0 right-0 flex flex-wrap justify-end flex-row m-2 md:m-3 gap-1 md:gap-2 shrink-0">
                            {isSubscribed ? (
                                <div className="flex items-center rounded-md overflow-hidden"
                                    style={{ backgroundColor: backgroundColor }}>

                                    {/* Notification toggle */}
                                    <button
                                        onClick={() => setisNotification(!isNotification)}
                                        className="px-2 py-1 transition-opacity hover:opacity-60"
                                    >
                                        <img
                                            src={isNotification ? "/BellOff.svg" : "/Bell.svg"}
                                            alt="Notifications"
                                            className="h-4 md:h-5 aspect-square"
                                        />
                                    </button>

                                    {/* Unsubscribe dropdown */}
                                    <button
                                        onClick={() => setIsSubscribed(false)}
                                        className="px-2 py-1 border-l transition-opacity hover:opacity-60"
                                        style={{ borderColor: accentColor }}
                                    >
                                        <span className="text-sm">v</span>
                                    </button>
                                </div>
                            ) : (
                                /* Subscribe */
                                <button
                                    onClick={() => setIsSubscribed(true)}
                                    className="px-2 py-1 text-[clamp(12px,3cqw,16px)] rounded-md transition-opacity hover:opacity-80"
                                    style={{ backgroundColor: accentColor }}
                                >
                                    Subscribe
                                </button>
                            )}
                        </div>
                    ): (
                        <div className="absolute top-0 right-0 flex flex-row items-start max-w-[45%] gap-1 text-text">

                            <div
                                className="relative z-0 inline-flex items-center gap-3 p-3 overflow-hidden"
                                style={{ color: textColor }}
                            >
                                {/* Extended background */}
                                <div
                                    className="absolute top-0 bottom-0 rounded-bl-lg -right-[10vw] -left-0 z-[-1]"
                                    style={{
                                        backgroundColor: `color-mix(in srgb, ${accentColor} 80%, transparent)`
                                    }}
                                />

                                <button  onClick={() => router.push(`/organizer/${slug}/edit`, { scroll: true })} className="transition-opacity duration-200 hover:opacity-80" aria-label="Edit Organizer">
                                    <span
                                        className="block h-4 w-4"
                                        style={{
                                            backgroundColor: textColor,
                                            maskImage: "url('/Edit.svg')",
                                            WebkitMaskImage: "url('/Edit.svg')",
                                            maskRepeat: "no-repeat",
                                            WebkitMaskRepeat: "no-repeat",
                                            maskSize: "contain",
                                            WebkitMaskSize: "contain"
                                        }}
                                    />
                                </button>

                                <button className="transition-opacity duration-200 hover:opacity-80">
                                    <span
                                        className="block h-4 w-4"
                                        style={{
                                            backgroundColor: textColor,
                                            maskImage: "url('/notifications.svg')",
                                            WebkitMaskImage: "url('/notifications.svg')",
                                            maskRepeat: "no-repeat",
                                            WebkitMaskRepeat: "no-repeat",
                                            maskSize: "contain",
                                            WebkitMaskSize: "contain"
                                        }}
                                    />
                                </button>

                                <button className="transition-opacity duration-200 hover:opacity-80">
                                    <span
                                        className="block h-4 w-4"
                                        style={{
                                            backgroundColor: textColor,
                                            maskImage: "url('/share.svg')",
                                            WebkitMaskImage: "url('/share.svg')",
                                            maskRepeat: "no-repeat",
                                            WebkitMaskRepeat: "no-repeat",
                                            maskSize: "contain",
                                            WebkitMaskSize: "contain"
                                        }}
                                    />
                                </button>

                                <button  onClick={() => {
                                        // TODO: Dropdown of options/Navigate to Options Page
                                    }} className="transition-opacity duration-200 hover:opacity-80" aria-label="Edit Organizer">
                                    <span
                                        className="block h-4 w-4"
                                        style={{
                                            backgroundColor: textColor,
                                            maskImage: "url('/Wheel.svg')",
                                            WebkitMaskImage: "url('/Wheel.svg')",
                                            maskRepeat: "no-repeat",
                                            WebkitMaskRepeat: "no-repeat",
                                            maskSize: "contain",
                                            WebkitMaskSize: "contain"
                                        }}
                                    />
                                </button>
                            </div>
                        </div>
                    )}
                    

                    {/* Bottom right field */}
                    <div 
                        className="absolute bottom-0 right-0 space-y-3 rounded-tl-lg bg-header/50 p-4 text-text text-xs"
                        style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 80%, transparent)`, color: textColor}}
                    >
                        <div className="flex items-center justify-end gap-3">
                            
                            <span>{organizer.location}</span>
                            <span className="top-1/2 flex text-icons" style={{ color: textColor}}>
                                    <MaskIcon src="/locations.svg" className="h-4 w-4 object-contain"/>
                            </span>
                        </div>

                        <div className="flex items-center justify-end gap-3">
                            <span>{organizer.contactInfo}</span>
                            <span className="top-1/2 flex text-icons" style={{ color: textColor}}>
                                    <MaskIcon src="/contact.svg" className="h-4 w-4 object-contain"/>
                            </span>
                        </div>

                        <div className="flex items-center justify-end gap-3">
                        <a
                                href={organizer.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline"
                            >
                                {organizer.website}
                            </a>
                            <span className="top-1/2 flex text-icons" style={{ color: textColor}}>
                                    <MaskIcon src="/globe.svg" className="h-4 w-4 object-contain"/>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Description */}
                <div className="w-full py-6 pb-10">
                    <PageContent>
                        <p className="text-sm leading-relaxed">
                            {organizer.description}
                        </p>
                    </PageContent>
                </div>
                
                {/* Eventlist */}
                <div className="w-full pt-8" style={{ backgroundColor: accentColor }}>
                    <PageContent>
                        <div className="relative flex items-start justify-between pb-4">
                            <h2 className="!text-2xl !font-extrabold">
                                Our Events
                            </h2>

                            {isOwner && (
                                <>
                                    <div className="group absolute left-1/2 top-0 -translate-x-1/2 -mt-8 overflow-visible flex items-center justify-center">

                                        {/* Left outside corner */}
                                        <div
                                            className="absolute top-0 right-full h-4 w-4 ease-in-out transition-transform duration-200 group-hover:-translate-x-1"
                                            style={{ backgroundColor }}
                                        >
                                            <div
                                                className="absolute inset-0 rounded-tr-full"
                                                style={{ backgroundColor: accentColor }}
                                            />
                                        </div>

                                        {/* Right outside corner */}
                                        <div
                                            className="absolute top-0 left-full h-4 w-4 ease-in-out transition-transform duration-200 group-hover:translate-x-1"
                                            style={{ backgroundColor }}
                                        >
                                            <div
                                                className="absolute inset-0 rounded-tl-full"
                                                style={{ backgroundColor: accentColor }}
                                            />
                                        </div>

                                        <button
                                            onClick={() => {
                                                // TODO: Add event
                                            }}
                                            className="relative z-10 origin-top scale-100 ease-in-out transition-transform duration-200 group-hover:scale-115 px-3 pb-2 pt-1 rounded-b-full"
                                            style={{ backgroundColor }}
                                            aria-label="Add event"
                                        >
                                            <span
                                                className="block h-10 w-10"
                                                style={{
                                                    backgroundColor: textColor,
                                                    maskImage: "url('/Add.svg')",
                                                    WebkitMaskImage: "url('/Add.svg')",
                                                    maskRepeat: "no-repeat",
                                                    WebkitMaskRepeat: "no-repeat",
                                                    maskSize: "contain",
                                                    WebkitMaskSize: "contain"
                                                }}
                                            />
                                        </button>
                                    </div>

                                    <button className="transition-opacity ease-in-out duration-200 hover:opacity-80">
                                        <span
                                            className="block h-6 w-6"
                                            style={{
                                                backgroundColor: textColor,
                                                maskImage: "url('/Stat.svg')",
                                                WebkitMaskImage: "url('/Stat.svg')",
                                                maskRepeat: "no-repeat",
                                                WebkitMaskRepeat: "no-repeat",
                                                maskSize: "contain",
                                                WebkitMaskSize: "contain"
                                            }}
                                        />
                                    </button>
                                </>
                            )}
                        </div>
                    </PageContent>

                    <PageContent scrollable backgroundColor={accentColor} accentColor={textColor} className="pb-4">
                        <div className="flex items-center py-2" style={{ gap: "12px" }}>
                            {organizer.events.map((event) => (
                                <div
                                    key={event.id}
                                    data-scroll-scale
                                    className=" w-70 md:w-75 lg:w-80 flex-none origin-center"
                                >
                                    <EventCard post={event} />
                                </div>
                            ))}
                        </div>
                    </PageContent>
                </div>
                

                {/* Sections */}
                {organizer.sections.map((section, index) => (
                    <OrganizerSection
                        key={`${section.layout_variant}-${index}`}
                        section={section}
                        backgroundColor={backgroundColor}
                        accentColor={accentColor}
                        textColor={textColor}
                    />
                ))}

            </div>
        </>
    )
}