
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef, useLayoutEffect, useCallback} from "react";
import { Organizer, UpdateOrganizerRequest} from "@/lib/initiatives";
import { Event } from "@/lib/events"; 
import EventCard from "@/components/events/EventCard";
import { HeaderConfigPublisher } from "@/components/header/HeaderContext";
import OrganizerSection from "@/components/sections/OrganizerSections";
import MaskIcon from "@/components/shared/MaskIcon";
import PageContent from "@/components/shared/PageContent";
import { headerConfig } from "../page";
import TextField from "@/components/shared/TextField";
import SortableList from "@/components/shared/SortableList";
import OrganizerColorPicker from "@/components/shared/ColorPicker";
import EditableImage from "@/components/shared/EditableImage";
// import type { Sections } from "@/testdata/organizer";
import {
    sectionTestData,
    type Sections,
    type CombinedSectionItem,
} from "@/testdata/organizer";

function useFilePreview(file: File | null, fallback: string) {
    const [preview, setPreview] = useState(fallback);

    useEffect(() => {
        if (!file) {
            setPreview(fallback);
            return;
        }

        const url = URL.createObjectURL(file);
        setPreview(url);

        return () => {
            URL.revokeObjectURL(url);
        };
    }, [file, fallback]);

    return preview;
}

function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            } else {
                reject(new Error("Failed to convert image"));
            }
        };

        reader.onerror = () => reject(new Error("Failed to read image"));
        reader.readAsDataURL(file);
    });
}

export default function EditOrganizerPage() {
    const { slug } = useParams<{ slug: string }>();
    const router = useRouter();
    const cleanupFrame = useRef<number | null>(null);

    // Scroll restoration

    const scrollPosition = useRef(0);


    // State

    const [organizer, setOrganizer] = useState<Organizer | null>(null);
    const [loadingOrganizer, setLoadingOrganizer] = useState(true);

    const [ownedInitiatives, setOwnedInitiatives] = useState<Organizer[]>([]);
    const [loadingOwnership, setLoadingOwnership] = useState(true);

    const [events, setEvents] = useState<Event[]>([]);

    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [loadingEvents, setLoadingEvents] = useState(true);

    // Editing state

    const [editedName, setEditedName] = useState("");

    const [description, setDescription] = useState("");
    const [sections, setSections] = useState<Sections[]>(sectionTestData); //TESTDATA not connected to DB to connect use useState<Organizer["sections"]>([]);

    const [editedBanner, setEditedBanner] = useState<File | null>(null);
    const [editedPicture, setEditedPicture] = useState<File | null>(null);

    const [removeBanner, setRemoveBanner] = useState(false);
    const [removePicture, setRemovePicture] = useState(false);

    const bannerPreview = useFilePreview(editedBanner, organizer?.banner ?? "");
    const picturePreview = useFilePreview(editedPicture, organizer?.picture ?? "");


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

                    throw new Error(
                        `Failed to load organizer: ${response.status}`
                    );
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
                const [eventsResponse, subscriptionsResponse] = await Promise.all([
                    fetch(`/api/site-accounts/${slug}/events`, {
                        cache: "no-store",
                    }),
                    fetch("/api/users/me/subscriptions", {
                        cache: "no-store",
                    }),
                ]);

                if (!eventsResponse.ok || !subscriptionsResponse.ok) {
                    throw new Error("Failed to load events or subscriptions");
                }

                const data: Event[] = await eventsResponse.json();
                const subscriptions: { events: number[] } =
                    await subscriptionsResponse.json();

                const filledEvents = data.map((event) => ({
                    ...event,
                    subscribed: subscriptions.events.includes(Number(event.id)),
                }));

                if (!cancelled) setEvents(filledEvents);
            } catch (error) {
                console.error("Error fetching events:", error);
            } finally {
                if (!cancelled) setLoadingEvents(false);
            }
        };

        fetchEvents();

        return () => {
            cancelled = true;
        };
    }, [slug]);

    useLayoutEffect(() => {
        window.history.scrollRestoration = "manual";

        if (loadingOrganizer || loadingOwnership || loadingEvents) return;

        const frame1 = requestAnimationFrame(() => {
            const frame2 = requestAnimationFrame(() => {
                window.scrollTo({
                    top: 0,
                    left: 0,
                    behavior: "instant",
                });

                document.documentElement.scrollTop = 0;
                document.body.scrollTop = 0;
            });

            cleanupFrame.current = frame2;
        });

        return () => {
            cancelAnimationFrame(frame1);
            if (cleanupFrame.current) {
                cancelAnimationFrame(cleanupFrame.current);
            }
        };
    }, [loadingOrganizer, loadingOwnership, loadingEvents]);

    // Organizer data and ownership

    const isOwner = ownedInitiatives.some(
        (initiative) =>
            String(initiative.id) === String(organizer?.id)
    );

    // Initialize editing state

    useEffect(() => {
        if (!organizer) return;

        setEditedName(organizer.name ?? "");
        setDescription(organizer.description ?? "");
        //setSections(organizer.sections ?? []);
    }, [organizer]);

    // Ownership protection

    useEffect(() => {
        if (
            !loadingOrganizer &&
            organizer &&
            !loadingOwnership &&
            !isOwner
        ) {
            router.replace(`/organizer/${slug}`);
        }
    }, [
        loadingOrganizer,
        loadingOwnership,
        organizer,
        isOwner,
        router,
        slug,
    ]);

    // Section editing

    const updateSectionData = useCallback((
        sectionIndex: number,
        field: keyof Sections["data"],
        value: string | Event | CombinedSectionItem[] | undefined
    ) => {
        setSections(prev =>
            prev.map((section, index) =>
                index === sectionIndex
                    ? {
                        ...section,
                        data: {
                            ...section.data,
                            [field]: value,
                        },
                    }
                    : section
            )
        );
    }, []);

    const updateSectionLayout = useCallback((
        sectionIndex: number,
        layoutVariant: number
    ) => {
        setSections(current =>
            current.map((section, index) =>
                index === sectionIndex
                    ? { ...section, layout_variant: layoutVariant }
                    : section
            )
        );
    }, []);

    // Save to DB

    const handleSave = async () => {
        if (!organizer || isSaving) return;

        setIsSaving(true);
        setSaveError(null);

        try {
            const [pictureBase64, bannerBase64] = await Promise.all([
                editedPicture
                    ? fileToBase64(editedPicture)
                    : Promise.resolve(removePicture ? "" : organizer.picture),

                editedBanner
                    ? fileToBase64(editedBanner)
                    : Promise.resolve(removeBanner ? "" : organizer.banner),
            ]);

            const payload: Omit<UpdateOrganizerRequest, "layout"> = {
                creator_id: organizer.creator_id,
                name: editedName,
                picture: pictureBase64,
                banner: bannerBase64,
                description,
                colors: organizer.colors,
                contact: organizer.contact,
            };

            const response = await fetch(`/api/site-accounts/${organizer.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                throw new Error(errorData?.message ?? "Failed to save organizer");
            }

            const updatedOrganizer: Organizer = await response.json();

            setOrganizer(updatedOrganizer);
            setEditedName(updatedOrganizer.name ?? "");
            setDescription(updatedOrganizer.description);

            setEditedBanner(null);
            setEditedPicture(null);
            setRemoveBanner(false);
            setRemovePicture(false);

            router.push(`/organizer/${slug}`);
        } catch (error) {
            console.error("Error saving organizer:", error);
            setSaveError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while saving"
            );
        } finally {
            setIsSaving(false);
        }
    };

    // Loading and access states

    if (loadingOrganizer || (organizer && loadingOwnership)) {
        return <div className="p-10">Loading organizer...</div>;
    }

    if (!organizer) {
        return <div className="p-10">Organizer not found</div>;
    }

    if (!isOwner) {
        return <div className="p-10">Redirecting...</div>;
    }

    // Organizer styling


    const [backgroundColor, accentColor, textColor] = organizer.colors?.length
    ? organizer.colors
    : [
        "var(--background)",
        "var(--header)",
        "var(--text)",
    ];

    //Update Fields

    const handleImageChange = (
        files: File[],
        field: "banner" | "picture"
    ) => {
        const file = files[0];
        if (!file) return;

        if (field === "banner") {
            setEditedBanner(file);
            setRemoveBanner(false);
        } else {
            setEditedPicture(file);
            setRemovePicture(false);
        }
    };

    const removeItem = (field: "banner" | "picture") => {
        if (field === "banner") {
            setEditedBanner(null);
            setRemoveBanner(true);
        } else {
            setEditedPicture(null);
            setRemovePicture(true);
        }
    };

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


    // Section management

    const createEmptySection = (): Sections => ({
        layout_variant: -1,
        data: {},
    });

    const addSectionAt = (index: number) => {
        setSections((current) => [
            ...current.slice(0, index),
            createEmptySection(),
            ...current.slice(index),
        ]);
    };

    

    return (
        <>
            {/* Banner */}
            <div style={{ backgroundColor, color: textColor }} className="pb-16 lg:pt-12 md:pt-13 sm:pt-14 pt-14">
                <div className="relative w-full overflow-x-hidden">
                    {/* Bannerimage */}
                    <EditableImage
                        image={removeBanner ? undefined : bannerPreview}
                        color={accentColor}
                        redColor="var(--filter-exclude-x-bg)"
                        textColor={textColor}
                        className="h-72 w-full"
                        alt={`${organizer.name} banner`}
                        onChange={(files) => handleImageChange(files, "banner")}
                        onRemove={() => removeItem("banner")}
                    />

                    {/* Top left field */}
                    <div 
                        className="absolute top-0 left-0 inline-flex max-w-[55%] items-center gap-3 rounded-br-lg bg-header/50 px-3 py-2 text-text"
                        style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 80%, transparent)`, color: textColor}}
                    >
                        <div className="relative h-6 md:h-8 lg:h-9 aspect-square shrink-0">
                            <EditableImage
                                image={removePicture ? undefined : picturePreview}
                                color={accentColor}
                                redColor="var(--filter-exclude-x-bg)"
                                textColor={textColor}
                                className="h-full w-full rounded-md object-cover text-xs"
                                alt="Profile picture"
                                onChange={(files) => handleImageChange(files, "picture")}
                                onRemove={() => removeItem("picture")}
                            />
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

                            <OrganizerColorPicker
                                organizer={organizer}
                                onColorsUpdated={(colors) => {
                                    setOrganizer((previous) =>
                                        previous ? { ...previous, colors } : previous
                                    );
                                }}
                            />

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
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="relative z-10 w-12 pt-0 pl-1 h-12 md:w-14 md:h-14 rounded-none rounded-bl-[70%]
                            flex items-center justify-center shadow-md origin-top-right transition-transform hover:scale-110
                            disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ backgroundColor: accentColor }}
                            aria-label="Save changes"
                        >
                            {isSaving ? (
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
                            ) : (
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
                            )}
                        </button>
                    </div>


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
                <PageContent className="flex items-center gap-2 py-2">
                    <div
                        className="flex-1 h-px"
                        style={{ backgroundColor: textColor, opacity: 0.3 }}
                    />

                    <button
                        type="button"
                        onClick={() => addSectionAt(sections.length)}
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
                                WebkitMaskSize: "contain",
                            }}
                        />
                    </button>

                    <div
                        className="flex-1 h-px"
                        style={{ backgroundColor: textColor, opacity: 0.3 }}
                    />
                </PageContent>
            </div>
        </>
    );
}
