
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { organizerTestData } from "@/testdata/organizer";
import EventCard from "@/components/events/EventCard";
import { HeaderConfigPublisher } from "@/components/header/HeaderContext";
import OrganizerSection from "@/components/sections/OrganizerSections";
import MaskIcon from "@/components/shared/MaskIcon";
import PageContent from "@/components/shared/PageContent";
import { headerConfig } from "../page";
import TextField from "@/components/shared/TextField";
import SortableList from "@/components/shared/SortableList";
import type { Sections } from "@/testdata/organizer"; 

type User = {
    id: string;
    email: string;
};

export default function EditOrganizerPage() {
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

    const organizer = organizerTestData.find(
        (item) => item.URL === slug
    );
    if (!organizer) {
        return <div className="p-10">Organizer not found</div>;
    }

    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [backgroundColor, accentColor, textColor] = organizer.colors;

    const [isEditingName, setIsEditingName] = useState(false);
    const [editedName, setEditedName] = useState(organizer.name);

    const [description, setDescription] = useState(organizer.description);

    const [sections, setSections] = useState(organizer.sections);

    
    const updateSectionData = (
        sectionIndex: number,
        field: keyof Sections["data"],
        valueIndex: number,
        value: string,
        operation: "update" | "add" | "remove" = "update"
    ) => {
        setSections(prev =>
            prev.map((section, index) => {
                if (index !== sectionIndex) return section;

                const currentValues = section.data[field];

                if (!Array.isArray(currentValues)) return section;

                const updatedValues = [...currentValues] as string[];

                if (operation === "add") {
                    updatedValues.push(value);
                } else if (operation === "remove") {
                    updatedValues.splice(valueIndex, 1);
                } else {
                    updatedValues[valueIndex] = value;
                }

                return {
                    ...section,
                    data: {
                        ...section.data,
                        [field]: updatedValues
                    }
                };
            })
        );
    };

    const createEmptySection = (): Sections => ({
        layout_variant: -1,
        data: {
            title: [],
            text: [],
            image: [],
            events: [],
        },
    });

    const addSectionAt = (index: number) => {
        setSections(current => [
            ...current.slice(0, index),
            createEmptySection(),
            ...current.slice(index),
        ]);
    };

    const updateSectionLayout = (sectionIndex: number, layoutVariant: number) => {
        setSections(current =>
            current.map((section, index) =>
                index === sectionIndex
                    ? { ...section, layout_variant: layoutVariant }
                    : section
            )
        );
    };

    useEffect(() => {
        let cancelled = false;

        async function checkAccess() {
            try {
                const res = await fetch("/api/auth/me", {
                    cache: "no-store",
                });

                if (res.status === 401) {
                    window.location.href =
                        `/api/auth/refresh?from=${encodeURIComponent(
                            `/organizer/${slug}/edit`
                        )}`;
                    return;
                }

                if (!res.ok) {
                    throw new Error("Could not load user");
                }

                const user: User = await res.json();

                if (cancelled) return;

                setCurrentUser(user);

                // Check whether the user owns this organizer
                const isOwner =
                    organizer?.owners?.includes(Number(user.id)) ?? false;

                if (!organizer || !isOwner) {
                    router.replace(`/organizer/${slug}`);
                    return;
                }

                setLoading(false);

                requestAnimationFrame(() => {
                    window.scrollTo({
                        top: scrollPosition.current,
                        left: 0,
                        behavior: "instant",
                    });
                });

            } catch (error) {
                console.error("Access check failed:", error);

                if (!cancelled) {
                    router.replace(`/organizer/${slug}`);
                }
            }
        }

        checkAccess();

        return () => {
            cancelled = true;
        };
    }, [slug, organizer, router]);

    if (loading || !organizer) {
        return <div className="p-10">Checking access...</div>;
    }

    return (
        <>
            {/* Banner */}
            <div style={{ backgroundColor, color: textColor }} className="pb-16 lg:pt-12 md:pt-13 sm:pt-14 pt-14">
                <div className="relative w-full overflow-x-hidden">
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
                        <div className="relative h-6 md:h-8 lg:h-9 aspect-square shrink-0">
                            <img
                                src={organizer.profilePic}
                                alt="Profile picture"
                                className="h-full w-full rounded-md object-cover"
                            />

                            <button
                                onClick={() => {
                                    // TODO: Navigate to profile picture editing page
                                }}
                                className="absolute inset-0 z-10 flex items-center justify-center rounded-md
                                transition-opacity duration-200 hover:bg-black/40 group"
                                aria-label="Edit profile picture"
                            >
                                <span
                                    className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity"
                                    style={{
                                        backgroundColor: "white",
                                        maskImage: "url('/Edit.svg')",
                                        WebkitMaskImage: "url('/Edit.svg')",
                                        maskRepeat: "no-repeat",
                                        WebkitMaskRepeat: "no-repeat",
                                        maskSize: "contain",
                                        WebkitMaskSize: "contain"
                                    }}
                                />
                            </button>
                        </div>
                        <div className="inline-flex items-center gap-2 w-fit max-w-full min-w-0">
                            <TextField
                                value={editedName}
                                onChange={setEditedName}
                                textColor={textColor}
                                editable={false}
                                confirmChanges={true}
                                multiline={false}
                                className="min-w-0 w-full bg-transparent border-b outline-none
                                text-[clamp(11px,3cqw,16px)] font-semibold"
                            />
                        </div>
                    </div>

                    <div className="absolute top-0 right-0 flex flex-row items-start max-w-[45%] gap-1 text-text">

                        <div
                            className="relative z-0 inline-flex items-center gap-3 px-3 py-2"
                            style={{ color: textColor }}
                        >
                            {/* Extended background */}
                            <div
                                className="absolute top-0 bottom-0 rounded-bl-lg -right-[100vw] -left-0 z-[-1]"
                                style={{
                                    backgroundColor: `color-mix(in srgb, ${accentColor} 80%, transparent)`
                                }}
                            />

                            <button  onClick={() => {
                                    // TODO: Open color picker somehow
                                }} className="transition-opacity duration-200 hover:opacity-80" aria-label="Edit Organizer">
                                <span
                                    className="block h-4 w-4"
                                    style={{
                                        backgroundColor: textColor,
                                        maskImage: "url('/palette.svg')",
                                        WebkitMaskImage: "url('/palette.svg')",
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

                        <button
                            onClick={() => {
                                // TODO: Save / submit changes here

                                router.push(`/organizer/${slug}`);
                            }}
                            className="relative z-10 w-12 pt-0 pl-1 h-12 md:w-14 md:h-14 rounded-none rounded-bl-[70%]
                            flex items-center justify-center shadow-md origin-top-right transition-transform hover:scale-110"
                            style={{ backgroundColor: accentColor }}
                            aria-label="Save changes"
                        >
                            <span
                                className="block h-7 aspect-square"
                                style={{
                                    backgroundColor: textColor,
                                    maskImage: "url('/Check_ring.svg')",
                                    WebkitMaskImage: "url('/Check_ring.svg')",
                                    maskRepeat: "no-repeat",
                                    WebkitMaskRepeat: "no-repeat",
                                    maskSize: "contain",
                                    WebkitMaskSize: "contain"
                                }}
                            />
                        </button>
                    </div>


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
                        <TextField
                            value={description}
                            onChange={setDescription}
                            backgroundColor={backgroundColor}
                            textColor={textColor}
                            placeholder="Enter description..."
                        />
                    </PageContent>
                </div>
                
                {/* Eventlist */}
                <div className="w-full pt-8" style={{ backgroundColor: accentColor }}>
                    <PageContent>
                        <div className="relative flex items-start justify-between pb-4">
                            <h2 className="!text-2xl !font-extrabold">
                                Our Events
                            </h2>

                                <div className="group absolute left-1/2 top-0 -translate-x-1/2 -mt-8 overflow-visible flex items-center justify-center">

                                {/* Left outside corner */}
                                <div
                                    className="absolute top-0 right-full h-4 w-4 transition-transform ease-in-out duration-200 group-hover:-translate-x-1"
                                    style={{ backgroundColor }}
                                >
                                    <div
                                        className="absolute inset-0 rounded-tr-full"
                                        style={{ backgroundColor: accentColor }}
                                    />
                                </div>

                                {/* Right outside corner */}
                                <div
                                    className="absolute top-0 left-full h-4 w-4 transition-transform ease-in-out duration-200 group-hover:translate-x-1"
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
                                    className="relative z-10 origin-top scale-100 transition-transform ease-in-out duration-200 group-hover:scale-115 px-3 pb-2 pt-1 rounded-b-full"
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

                            <button className="transition-opacity duration-200 hover:opacity-80">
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
                <SortableList
                    items={sections}
                    onChange={setSections}
                    renderItem={(section, index) => (
                        <>
                            {/* Divider and drag handle */}
                            <PageContent className="flex items-center gap-2 py-2">
                                <div
                                    className="flex-1 h-px"
                                    style={{
                                        backgroundColor: textColor,
                                        opacity: 0.3
                                    }}
                                />

                                <button
                                    type="button"
                                    data-no-drag
                                    onClick={() => addSectionAt(index)}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center cursor-pointer"
                                    title="Add section"
                                    aria-label="Add section"
                                >
                                    <span
                                        className="block h-8 w-9"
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

                                <div
                                    className="flex-1 h-px"
                                    style={{
                                        backgroundColor: textColor,
                                        opacity: 0.3
                                    }}
                                />
                            </PageContent>

                            <PageContent gutter={false} className="w-full">
                                <div className="relative w-full">
                                    {/* Drag handle inside left gutter */}
                                    <div
                                    data-drag-handle
                                    className="absolute left-[2cqw] top-0 bottom-0 z-10 flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
                                    style={{
                                        width: "clamp(24px, 7cqw, 48px)",
                                    }}
                                    title="Drag to reorder section"
                                    >
                                    <span
                                        className="block aspect-square"
                                        style={{
                                            width: "clamp(24px, 5cqw, 40px)",
                                            backgroundColor: textColor,
                                            maskImage: "url('/Move.svg')",
                                            WebkitMaskImage: "url('/Move.svg')",
                                            maskRepeat: "no-repeat",
                                            WebkitMaskRepeat: "no-repeat",
                                            maskSize: "contain",
                                            WebkitMaskSize: "contain",
                                            maskPosition: "center",
                                            WebkitMaskPosition: "center",
                                        }}
                                    />
                                    </div>

                                    {/* Remove section button inside right gutter */}
                                    <button
                                        type="button"
                                        data-no-drag
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSections(current => current.filter((_, i) => i !== index));
                                        }}
                                        className="absolute right-[3cqw] top-[1cqw] z-10 flex h-7 w-7 items-center justify-center opacity-60 hover:opacity-100 hover:text-red-500 transition-all"
                                        aria-label="Remove section"
                                        title="Remove section"
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="25"
                                            height="25"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M18 6 6 18" />
                                            <path d="m6 6 12 12" />
                                        </svg>
                                    </button>

                                    {/* Section content */}
                                    <OrganizerSection
                                        section={section}
                                        sectionIndex={index}
                                        onUpdateData={updateSectionData}
                                        onChangeLayoutVariant={updateSectionLayout}
                                        backgroundColor={backgroundColor}
                                        accentColor={accentColor}
                                        textColor={textColor}
                                        variant="edit"
                                    />
                                </div>
                                </PageContent>
                        </>
                    )}
                />

            </div>
        </>
    );
}
