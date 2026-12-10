"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useLayoutEffect, useRef } from "react";
import { Organizer } from "@/lib/initiatives";
import { Event } from "@/lib/events";
import EventCard from "@/components/events/EventCard";
import PageContent from "@/components/shared/PageContent";
import OrganizerSection from "@/components/sections/OrganizerSections";
import { FilterData } from '@/components/forms/Filter';
import { ALL_SECTIONS } from '@/components/forms/FilterContent';
import { ALL_MENU_SECTIONS, DEFAULT_ABOUT_LINKS } from '@/components/forms/HamburgerContent';
import { HeaderConfigPublisher } from '@/components/header/HeaderContext';
import type { HeaderConfig } from '@/components/header/header-config-data';
import MaskIcon from "@/components/shared/MaskIcon";
import {
    sectionTestData,
    type Sections,
    type CombinedSectionItem,
} from "@/testdata/organizer";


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
      { id: "a", name: "Initiative Name", hasNotification: true},
      { id: "b", name: "Initiative Name"},
    ],
    hasUnreadNotifications: true,
    aboutLinks: [...DEFAULT_ABOUT_LINKS],
    sections: [...ALL_MENU_SECTIONS],
  },
} satisfies HeaderConfig;

export default function OrganizerPage() {
    const { slug } = useParams<{ slug: string }>();
    const router = useRouter();

    useLayoutEffect(() => {
        window.history.scrollRestoration = "manual";

        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant",
        });

        return () => {
            window.history.scrollRestoration = "auto";
        };
    }, []);

    const scrollPosition = useRef(0);

    useLayoutEffect(() => {
        scrollPosition.current = window.scrollY;
    }, []);

    useEffect(() => {
        window.history.scrollRestoration = "manual";

        return () => {
            window.history.scrollRestoration = "auto";
        };
    }, []);

    // State

    const [organizer, setOrganizer] = useState<Organizer | null>(null);
    const [loadingOrganizer, setLoadingOrganizer] = useState(true);

    const [ownedInitiatives, setOwnedInitiatives] = useState<Organizer[]>([]);
    const [loadingOwnership, setLoadingOwnership] = useState(true);

    const [events, setEvents] = useState<Event[]>([]);

    const [isSubscribed, setIsSubscribed] = useState(false);
    const [isNotification, setIsNotification] = useState(false);

    // Fetch organizer

    useEffect(() => {
        let cancelled = false;

        const fetchOrganizer = async () => {
        setLoadingOrganizer(true);

        try {
            const response = await fetch(`/api/site-accounts/${slug}`, {
            cache: "no-store",
            });

            if (!response.ok) {
            const errorText = await response.text();

            console.error(
                "Organizer API error:",
                response.status,
                errorText
            );

            throw new Error(`Failed to load organizer: ${response.status}`);
            }

            const data: Organizer = await response.json();

            if (!cancelled) {
            setOrganizer(data);
            }
        } catch (error) {
            console.error("Error fetching organizer:", error);

            if (!cancelled) {
            setOrganizer(null);
            }
        } finally {
            if (!cancelled) {
            setLoadingOrganizer(false);
            }
        }
        };

        fetchOrganizer();

        return () => {
        cancelled = true;
        };
    }, [slug]);

    // Fetch owned initiatives

    useEffect(() => {
        let cancelled = false;

        const fetchOwnedInitiatives = async () => {
        try {
            const response = await fetch("/api/site-accounts/owned", {
            cache: "no-store",
            });

            if (!response.ok) {
            throw new Error("Failed to fetch owned initiatives");
            }

            const data: Organizer[] = await response.json();

            if (!cancelled) {
            setOwnedInitiatives(data);
            }
        } catch (error) {
            console.error("Error fetching owned initiatives:", error);
        } finally {
            if (!cancelled) {
            setLoadingOwnership(false);
            }
        }
        };

        fetchOwnedInitiatives();

        return () => {
        cancelled = true;
        };
    }, []);

    // Fetch events

    useEffect(() => {
        let cancelled = false;

        const fetchEvents = async () => {
        try {
            const response = await fetch(
            `/api/site-accounts/${slug}/events`,
            { cache: "no-store" }
            );

            if (!response.ok) {
            throw new Error("Failed to load events");
            }

            const data: Event[] = await response.json();

            if (!cancelled) {
            setEvents(data);
            }
        } catch (error) {
            console.error("Error fetching events:", error);
        }
        };

        fetchEvents();

        return () => {
        cancelled = true;
        };
    }, [slug]);

    // Loading and not-found states

    if (loadingOrganizer) {
        return <div className="p-10">Loading organizer...</div>;
    }

    if (!organizer) {
        return <div className="p-10">Organizer not found</div>;
    }

    // Organizer data and ownership

    const isOwner = ownedInitiatives.some(
        (initiative) => String(initiative.id) === String(organizer.id)
    );

    const [backgroundColor, accentColor, textColor] = organizer.colors?.length
        ? organizer.colors
        : [
            "var(--background)",
            "var(--header)",
            "var(--text)",
        ];

    // Contact information

    const location = organizer.contact.find(
        (item) => item.type === "location"
    )?.adress;

    const contactInfo = organizer.contact.find(
        (item) => item.type === "email"
    )?.adress;

    const website = organizer.contact.find(
        (item) => item.type === "website"
    )?.adress;

    // Render

    return (
        <>
            <HeaderConfigPublisher path="/myscene" config={headerConfig} />
            {/* Banner */}
            <div style={{ backgroundColor, color: textColor }} className="pb-16 lg:pt-12 md:pt-13 sm:pt-14 pt-14">
                <div className="relative w-full">
                    {/* Bannerimage */}
                    {organizer.banner?.trim() ? (
                        <img
                            src={organizer.banner}
                            alt={`${organizer.name} banner`}
                            className="w-full h-72 object-cover"
                        />
                    ) : (
                        <div className="w-full h-72 bg-neutral-200" />
                    )}

                    {/* Top left field */}
                    <div 
                        className="absolute top-0 left-0 inline-flex max-w-[55%] items-center gap-3 rounded-br-lg bg-header/50 px-3 py-2 text-text"
                        style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 80%, transparent)`, color: textColor}}
                    >
                        {organizer.picture?.trim() ? (
                            <img
                                src={organizer.picture}
                                alt="profilePic"
                                className="h-6 md:h-8 lg:h-9 aspect-square rounded-md object-cover shrink-0"
                            />
                        ) : (
                            <div className="h-6 md:h-8 lg:h-9 aspect-square rounded-md bg-neutral-200 shrink-0" />
                        )}
                        <span className="inline-block w-fit max-w-full min-w-0 text-[clamp(11px,3cqw,16px)] font-semibold [overflow-wrap:anywhere]">{organizer.name}</span>
                    </div>

                    {/* Top right field */}
                    {loadingOwnership ? null : !isOwner ? (
                        <div className="absolute max-w-[calc(100%-150px)] top-0 right-0 flex flex-wrap justify-end flex-row m-2 md:m-3 gap-1 md:gap-2 shrink-0">
                            {isSubscribed ? (
                                <div className="flex items-center rounded-md overflow-hidden"
                                    style={{ backgroundColor: backgroundColor }}>

                                    {/* Notification toggle */}
                                    <button
                                        onClick={() => setIsNotification(!isNotification)}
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
                            
                            <span>{location}</span>
                            <span className="top-1/2 flex text-icons" style={{ color: textColor}}>
                                    <MaskIcon src="/locations.svg" className="h-4 w-4 object-contain"/>
                            </span>
                        </div>

                        <div className="flex items-center justify-end gap-3">
                            <span>{contactInfo}</span>
                            <span className="top-1/2 flex text-icons" style={{ color: textColor}}>
                                    <MaskIcon src="/contact.svg" className="h-4 w-4 object-contain"/>
                            </span>
                        </div>

                        <div className="flex items-center justify-end gap-3">
                        <a
                                href={website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline"
                            >
                                {website}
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
                            {events.map((event) => (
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
                {sectionTestData.map((section, index) => (
                    <OrganizerSection
                        key={`${section.layout_variant}-${index}`}
                        section={section}
                        sectionIndex={index}
                        backgroundColor={backgroundColor}
                        accentColor={accentColor}
                        textColor={textColor}
                    />
                ))}

            </div>
        </>
    )
}