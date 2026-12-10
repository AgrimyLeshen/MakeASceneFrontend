
import { useEffect, useState, useRef, useMemo } from "react";
import type { LayoutObject } from "@/lib/initiatives";
import EventCard from "@/components/events/EventCard";
import PageContent from "@/components/shared/PageContent";
import TextField from "../shared/TextField";
import EditableImage from "../shared/EditableImage";
import {
    sectionTestData,
    type Sections
} from "@/testdata/organizer";
import type { CombinedSectionItem } from "@/testdata/organizer";
import { Event } from "@/lib/events"; 

type OrganizerSectionProps = {
    section: Sections;
    sectionIndex?: number;
    onUpdateData?: (
        sectionIndex: number,
        field: keyof Sections["data"],
        value: string | Event | CombinedSectionItem[] | undefined
    ) => void;
    onChangeLayoutVariant?: (
        sectionIndex: number,
        layoutVariant: number
    ) => void;
    backgroundColor: string;
    accentColor: string;
    textColor: string;
    variant?: "default" | "edit";
};

const imageSizeCache = new Map<
    string,
    { width: number; height: number }
>();

const getImageSize = (src: string): Promise<{ width: number; height: number }> => {
    const cached = imageSizeCache.get(src);
    if (cached) return Promise.resolve(cached);

    return new Promise(resolve => {
        const img = new Image();

        const finish = (width: number, height: number) => {
            const size = { width, height };
            imageSizeCache.set(src, size);
            resolve(size);
        };

        img.onload = () => finish(img.naturalWidth, img.naturalHeight);
        img.onerror = () => finish(4, 3);

        img.src = src;
    });
};

export default function OrganizerSection({
    section,
    sectionIndex,
    onUpdateData,
    onChangeLayoutVariant,
    backgroundColor,
    accentColor,
    textColor,
    variant = "default"
}: OrganizerSectionProps) {
    const { title, text, image, events, combined = [] } = section.data;
    const isGalleryLayout = section.layout_variant === 1;

    const sectionLayoutImages = [
        "0_Text.webp",
        "1_Gallery.webp",
        "2_EventNews.webp",
        "3_ImageText.webp",
        "4_Team.png",
        "5_ImageDescription.webp",
        "6_Advertizement.webp",
        "7_CTA.webp",
    ].map(filename => {
        const match = filename.match(/^(\d+)_(.+)\.[^.]+$/)!;

        return {
            layoutVariant: Number(match[1]),
            name: match[2].replace(/_/g, " "),
            src: `/sectionLayouts/${filename}`,
        };
    });

    type SectionField = keyof Sections["data"];
    type SectionValue = Sections["data"][SectionField];

    const updateField = (field: SectionField, value: SectionValue) => {
        if (sectionIndex === undefined || !onUpdateData) return;

        onUpdateData(sectionIndex, field, value);
    };

    // Text is now a single string, so update it as a whole.
    const updateFieldLines = (
        field: "title" | "text",
        value: string
    ) => {
        updateField(field, value);
    };

    const isDefault = variant === "default";

    // Keep track of where each gallery image is stored.
    // The standalone image comes first, followed by images in combined.
    const galleryImages = useMemo(() => {
        return [
            ...(image
                ? [{ src: image, source: "image" as const }]
                : []),

            ...combined.flatMap((item, combinedIndex) =>
                item.type === "image"
                    ? [{
                        src: item.value,
                        source: "combined" as const,
                        combinedIndex,
                    }]
                    : []
            ),
        ];
    }, [image, combined]);

    // Add, update, or remove gallery images while preserving other combined items.
    const handleImageChange = (
        files: File[],
        index = 0,
        operation: "update" | "add" = "update"
    ) => {
        const nextCombined = [...combined];
        let nextImage = image;

        files.forEach((file, fileIndex) => {
            const newImage = URL.createObjectURL(file);

            if (operation === "add") {
                nextCombined.push({
                    type: "image",
                    value: newImage,
                });
                return;
            }

            const galleryItem = galleryImages[index + fileIndex];

            // If the main image was removed, its slot is still the main image.
            if (
                galleryItem?.source === "image" ||
                (!galleryItem && index + fileIndex === 0 && !nextImage)
            ) {
                nextImage = newImage;
                return;
            }

            if (galleryItem?.source === "combined") {
                nextCombined[galleryItem.combinedIndex!] = {
                    type: "image",
                    value: newImage,
                };
                return;
            }

            nextCombined.push({
                type: "image",
                value: newImage,
            });
        });

        if (nextImage !== image) {
            updateField("image", nextImage);
        }

        if (nextCombined.length !== combined.length ||
            nextCombined.some((item, i) => item !== combined[i])) {
            updateField("combined", nextCombined);
        }
    };

    // Remove a gallery image by its visible gallery index.
    const removeGalleryImage = (index: number) => {
        const galleryItem = galleryImages[index];

        if (!galleryItem) return;

        if (galleryItem.source === "image") {
            updateField("image", undefined);
            return;
        }

        const nextCombined = combined.filter(
            (_, combinedIndex) => combinedIndex !== galleryItem.combinedIndex
        );

        updateField("combined", nextCombined);
    };

    // Remove a standalone field or a specific item from combined.
    const removeItem = (field: SectionField, index = 0) => {
        if (field === "image") {
            removeGalleryImage(index);
            return;
        }

        if (field === "combined") {
            updateField(
                "combined",
                combined.filter((_, combinedIndex) => combinedIndex !== index)
            );
            return;
        }

        updateField(field, undefined);
    };

    const [rows, setRows] = useState<
        { src: string; index: number; width: number; height: number }[][]
    >([]);

    const galleryRef = useRef<HTMLDivElement>(null);
    const [galleryWidth, setGalleryWidth] = useState(900);

    useEffect(() => {
        if (!isGalleryLayout) return;
        const element = galleryRef.current;
        if (!element) return;

        const observer = new ResizeObserver(entries => {
            const width = entries[0]?.contentRect.width ?? 0;

            setGalleryWidth(previous =>
                Math.abs(previous - width) > 1 ? width : previous
            );
        });

        observer.observe(element);

        return () => observer.disconnect();
    }, [isGalleryLayout]);

    useEffect(() => {
        if (!isGalleryLayout) return;

        if (galleryWidth <= 0 || galleryImages.length === 0) {
            setRows(prev => prev.length === 0 ? prev : []);
            return;
        }

        let cancelled = false;

        const createRows = async () => {
            const gap = 8;
            const maxImageWidth = 300;
            const targetHeight = 180;

            const minImageWidth = Math.min(140, galleryWidth);

            const items = await Promise.all(
                galleryImages.map(async ({ src }, index) => {
                    const size = await getImageSize(src);

                    return {
                        src,
                        index,
                        aspectRatio: size.width / size.height,
                    };
                })
            );

            if (cancelled) return;

            const newRows: typeof rows = [];
            let currentRow: typeof rows[number] = [];

            const getWidth = (ratio: number) =>
                Math.min(
                    maxImageWidth,
                    Math.max(minImageWidth, targetHeight * ratio),
                    galleryWidth
                );

            const finishRow = (isLastRow = false) => {
                if (!currentRow.length) return;

                const availableWidth =
                    galleryWidth - gap * (currentRow.length - 1);

                const totalRatio = currentRow.reduce(
                    (sum, item) => sum + item.width / item.height,
                    0
                );

                let height = availableWidth / totalRatio;

                if (isLastRow) {
                    height = Math.min(height, targetHeight);
                }

                height = Math.min(
                    height,
                    ...currentRow.map(item =>
                        maxImageWidth / (item.width / item.height)
                    )
                );

                const adjustedRow = currentRow.map(item => {
                    const ratio = item.width / item.height;

                    const width = Math.min(
                        maxImageWidth,
                        availableWidth * (ratio / totalRatio),
                        height * ratio
                    );

                    return {
                        ...item,
                        width,
                        height: width / ratio,
                    };
                });

                newRows.push(adjustedRow);
                currentRow = [];
            };

            for (const item of items) {
                const width = getWidth(item.aspectRatio);
                const height = width / item.aspectRatio;

                const nextRowWidth =
                    currentRow.reduce((sum, image) => sum + image.width, 0) +
                    width +
                    gap * currentRow.length;

                if (currentRow.length > 0 && nextRowWidth > galleryWidth) {
                    finishRow();
                }

                currentRow.push({
                    src: item.src,
                    index: item.index,
                    width,
                    height,
                });
            }

            finishRow(true);

            if (!cancelled) {
                setRows(newRows);
            }
        };

        createRows();

        return () => {
            cancelled = true;
        };
    }, [isGalleryLayout, galleryWidth, galleryImages]);

    switch (section.layout_variant) {
        default: {
            if (isDefault) return null;

            return (
                <section className="w-full">
                    <PageContent>
                        <h3 className="mb-4 text-lg font-bold">
                            Choose a section layout
                        </h3>
                    </PageContent>
                    <PageContent
                        scrollable
                        backgroundColor={accentColor}
                        accentColor={textColor}
                        className="pb-4"
                    >
                        <div className="flex items-start py-2" style={{ gap: "12px" }}>
                            {sectionLayoutImages.map((layout) => (
                                <button
                                    key={layout.layoutVariant}
                                    type="button"
                                    data-no-drag
                                    onClick={() =>
                                        onChangeLayoutVariant?.(
                                            sectionIndex!,
                                            layout.layoutVariant
                                        )
                                    }
                                    className="w-70 md:w-75 lg:w-80 flex-none cursor-pointer text-center"
                                >
                                    <img
                                        src={layout.src}
                                        alt={layout.name}
                                        className="w-full rounded-lg object-cover transition-opacity hover:opacity-80"
                                    />

                                    <p className="mt-2 font-semibold" style={{ color: textColor }}>
                                        {layout.name}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </PageContent>
                </section>
            );
        }
        
        // Text section
        case 0: {
            const { title = "", text = "" } = section.data;

            const paragraphs = text
                .split(/\n\n+/)
                .filter(paragraph => paragraph.trim().length > 0);

            if (variant === "default" && !text.trim()) {
                return null;
            }

            return (
                <section
                    className="w-full py-8"
                    style={{
                        backgroundColor,
                        color: textColor,
                    }}
                >
                    <PageContent>
                        <div className="flex flex-col gap-5">
                            {isDefault ? (
                                <>
                                    {title.trim().length > 0 && (
                                        <h2 className="!text-2xl !font-extrabold">
                                            {title}
                                        </h2>
                                    )}

                                    {paragraphs.map((paragraph, index) => (
                                        <p
                                            key={index}
                                            className="leading-relaxed whitespace-pre-line"
                                        >
                                            {paragraph}
                                        </p>
                                    ))}
                                </>
                            ) : (
                                <>
                                    <TextField
                                        value={title}
                                        onChange={newValue =>
                                            updateField("title", newValue)
                                        }
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        placeholder="Add a title"
                                        editable={false}
                                        confirmChanges
                                        multiline={false}
                                        className="!text-2xl !font-extrabold"
                                    />

                                    <TextField
                                        value={text}
                                        onChange={newValue =>
                                            updateField("text", newValue)
                                        }
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        placeholder="Write your description"
                                        multiline
                                    />
                                </>
                            )}
                        </div>
                    </PageContent>
                </section>
            );
        }

        // Image gallery
        case 1: {
            return (
                <section
                    className="w-full py-8"
                    style={{
                        backgroundColor,
                    }}
                >
                    <PageContent>
                        <div ref={galleryRef} className="flex flex-col gap-2">
                            {rows.map((row, rowIndex) => (
                                <div
                                    key={rowIndex}
                                    className="flex w-full justify-center gap-2"
                                >
                                    {row.map(({ src, index, width, height }) => (
                                        <div
                                            key={`${src}-${index}`}
                                            className="relative shrink-0"
                                            style={{ width, height }}
                                        >
                                            {isDefault ? (
                                                <img
                                                    src={src}
                                                    alt={`Organizer image ${index + 1}`}
                                                    loading="lazy"
                                                    className="h-full w-full rounded-lg object-contain"
                                                />
                                            ) : (
                                                <EditableImage
                                                    image={src}
                                                    color={accentColor}
                                                    redColor="var(--filter-exclude-x-bg)"
                                                    textColor={textColor}
                                                    className="h-full w-full"
                                                    alt={`Organizer image ${index + 1}`}
                                                    onChange={files =>
                                                        handleImageChange(files, index)
                                                    }
                                                    onRemove={() =>
                                                        removeGalleryImage(index)
                                                    }
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ))}

                            {/* Add images: edit mode only */}
                            {!isDefault && (
                                <EditableImage
                                    color={accentColor}
                                    redColor="var(--filter-exclude-x-bg)"
                                    textColor={textColor}
                                    showAddOnly
                                    multiple
                                    className="mt-3"
                                    onChange={files =>
                                        handleImageChange(files, 0, "add")
                                    }
                                />
                            )}
                        </div>
                    </PageContent>
                </section>
            );
        }
        // 1 Event + Text
        case 2: {
            const sectionEvents = [
                ...(events ? [events] : []),
                ...combined
                    .filter(
                        (item): item is Extract<CombinedSectionItem, { type: "events" }> =>
                            item.type === "events"
                    )
                    .map(item => item.value),
            ];

            const event = sectionEvents[0];

            const paragraphs = (text ?? "")
                .split(/\n\n+/)
                .filter(paragraph => paragraph.trim().length > 0);

            // Hide the section without an event in default mode.
            // In edit mode, keep it visible so it can be initialized.
            if (isDefault && !event) return null;

            if (isDefault && !text?.trim()) return null;

            return (
                <section
                    className="w-full pt-8"
                    style={{
                        backgroundColor: accentColor,
                        color: textColor,
                    }}
                >
                    <PageContent className="mx-auto !max-w-6xl px-6 pb-8 flow-root">
                        <div className="float-left mb-4 mr-8 w-64 md:w-72 lg:w-80">
                            {event ? (
                                <EventCard post={event} />
                            ) : (
                                !isDefault && (
                                    <div
                                        className="flex min-h-48 items-center justify-center rounded-lg border-2 border-dashed p-6 text-center"
                                        style={{
                                            borderColor: textColor,
                                            color: textColor,
                                        }}
                                    >
                                        No event selected
                                    </div>
                                )
                            )}
                        </div>

                        {isDefault ? (
                            <>
                                {title?.trim() && (
                                    <h2 className="!mb-6 !text-2xl !font-extrabold">
                                        {title}
                                    </h2>
                                )}

                                <div className="space-y-6 leading-relaxed">
                                    {paragraphs.map((paragraph, index) => (
                                        <p key={index}>
                                            {paragraph}
                                        </p>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="w-full">
                                <div className="mb-6 w-full">
                                    <TextField
                                        value={title ?? ""}
                                        onChange={newValue =>
                                            updateField("title", newValue)
                                        }
                                        backgroundColor={accentColor}
                                        textColor={textColor}
                                        placeholder="Add a title"
                                        editable={false}
                                        confirmChanges
                                        multiline={false}
                                        inline
                                        className="!text-2xl !font-extrabold"
                                    />
                                </div>

                                <div className="w-full leading-relaxed">
                                    <TextField
                                        value={text ?? ""}
                                        onChange={newValue =>
                                            updateField("text", newValue)
                                        }
                                        backgroundColor={accentColor}
                                        textColor={textColor}
                                        multiline
                                        inline
                                        placeholder="Write your description"
                                        className="w-full"
                                    />
                                </div>
                            </div>
                        )}
                    </PageContent>
                </section>
            );
        }

        // Text, image
        case 3: {
            const imageClassName = "w-full h-auto rounded-sm object-contain";

            const hasImage =
                typeof image === "string" && image.trim().length > 0;

            if (isDefault && (!hasImage || !text?.trim())) return null;

            return (
                <section
                    className="w-full pt-8"
                    style={{
                        backgroundColor,
                        color: textColor,
                    }}
                >
                    <PageContent
                        className={`mx-auto flow-root px-6 ${
                            title?.length ? "!max-w-6xl pb-8" : "pb-4"
                        }`}
                    >
                        <div
                            className={`float-right mb-4 ml-4 w-full min-[500px]:w-72 ${
                                title?.length
                                    ? "min-[700px]:w-80"
                                    : "min-[500px]:w-80 min-[900px]:w-96"
                            }`}
                        >
                            {isDefault ? (
                                hasImage && (
                                    <img
                                        src={image}
                                        alt="Organizer"
                                        loading="lazy"
                                        className={imageClassName}
                                    />
                                )
                            ) : (
                                <div className="relative group">
                                    <EditableImage
                                        image={image || undefined}
                                        color={accentColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className={imageClassName}
                                        onChange={files =>
                                            handleImageChange(files, 0)
                                        }
                                        onRemove={() =>
                                            removeItem("image", 0)
                                        }
                                    />
                                </div>
                            )}
                        </div>

                        {title?.trim() && (
                            isDefault ? (
                                <h2 className="!mb-6 !text-2xl !font-extrabold [text-wrap:balance]">
                                    {title}
                                </h2>
                            ) : (
                                <div className="mb-6 w-full">
                                    <TextField
                                        value={title}
                                        onChange={newValue =>
                                            updateField("title", newValue)
                                        }
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        placeholder="Add a title"
                                        editable={false}
                                        confirmChanges
                                        multiline={false}
                                        inline
                                        className="!text-2xl !font-extrabold"
                                    />
                                </div>
                            )
                        )}

                        {isDefault ? (
                            <div className="space-y-6 leading-relaxed">
                                {(text ?? "")
                                    .split(/\n\n+/)
                                    .filter(paragraph => paragraph.trim().length > 0)
                                    .map((paragraph, index) => (
                                        <p key={index}>{paragraph}</p>
                                    ))}
                            </div>
                        ) : (
                            <div className="w-full leading-relaxed">
                                <TextField
                                    value={text ?? ""}
                                    onChange={newValue =>
                                        updateField("text", newValue)
                                    }
                                    backgroundColor={backgroundColor}
                                    textColor={textColor}
                                    multiline
                                    inline
                                    placeholder="Write your description"
                                    className="w-full"
                                />
                            </div>
                        )}
                    </PageContent>
                </section>
            );
        }
        
        // Our Team
        case 4: {
            // Each paragraph belongs to the corresponding team member.
            const teamTexts = (text ?? "").split("\n\n");

            // Images include the standalone image and combined image items.
            const teamImages = galleryImages;

            const hasImages = teamImages.length > 0;
            const hasText = teamTexts.some(value => value.trim().length > 0);

            if (isDefault && (!hasImages || !hasText)) return null;

            // Update one person's text while preserving the other entries.
            const updateTeamText = (index: number, value: string) => {
                const nextTexts = [...teamTexts];

                nextTexts[index] = value.replace(/\r?\n/g, "|");

                updateField("text", nextTexts.join("\n\n"));
            };

            // Remove a person and their corresponding text.
            const removeTeamMember = (index: number) => {
                removeGalleryImage(index);

                const nextTexts = [...teamTexts];
                nextTexts.splice(index, 1);

                updateField(
                    "text",
                    nextTexts.join("\n\n")
                );
            };

            return (
                <section
                    className="w-full pt-8"
                    style={{
                        backgroundColor,
                        color: textColor,
                    }}
                >
                    <PageContent>
                        {isDefault ? (
                            <>
                                {title?.trim() && (
                                    <h2 className="!mb-6 !text-2xl !font-extrabold">
                                        {title}
                                    </h2>
                                )}

                                <div className="flex flex-row flex-wrap justify-center gap-8">
                                    {teamImages.map(({ src }, index) => (
                                        <div
                                            key={`${src}-${index}`}
                                            className="flex min-w-25 flex-col items-center justify-start gap-2"
                                        >
                                            <img
                                                src={src}
                                                alt={`Team member ${index + 1}`}
                                                loading="lazy"
                                                className="h-48 w-48 shrink-0 rounded-lg object-cover"
                                            />

                                            {(teamTexts[index] ?? "")
                                                .split("|")
                                                .map((line, lineIndex) => (
                                                    <p
                                                        key={lineIndex}
                                                        className="w-full text-center leading-relaxed"
                                                    >
                                                        {line}
                                                    </p>
                                                ))}
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <>
                                {title?.trim() && (
                                    <div className="mb-6 !text-2xl !font-extrabold">
                                        <TextField
                                            value={title}
                                            onChange={value =>
                                                updateField("title", value)
                                            }
                                            backgroundColor={backgroundColor}
                                            textColor={textColor}
                                            editable={false}
                                            confirmChanges
                                            multiline={false}
                                        />
                                    </div>
                                )}

                                <div className="flex flex-row flex-wrap justify-center gap-8">
                                    {teamImages.map(({ src }, index) => (
                                        <div
                                            key={`${src}-${index}`}
                                            className="flex min-w-25 flex-col items-center justify-start gap-2"
                                        >
                                            <EditableImage
                                                image={src}
                                                color={accentColor}
                                                redColor="var(--filter-exclude-x-bg)"
                                                textColor={textColor}
                                                className="h-48 w-48"
                                                alt={`Team member ${index + 1}`}
                                                onChange={files =>
                                                    handleImageChange(files, index)
                                                }
                                                onRemove={() =>
                                                    removeTeamMember(index)
                                                }
                                            />

                                            <div className="w-full">
                                                <TextField
                                                    value={(teamTexts[index] ?? "")
                                                        .split("|")
                                                        .join("\n")}
                                                    onChange={value =>
                                                        updateTeamText(index, value)
                                                    }
                                                    backgroundColor={backgroundColor}
                                                    textColor={textColor}
                                                    editable
                                                    confirmChanges
                                                    multiline
                                                    inline
                                                    placeholder="Enter name..."
                                                    className="text-center"
                                                />
                                            </div>
                                        </div>
                                    ))}

                                    {/* Add another team member */}
                                    <EditableImage
                                        color={accentColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        showAddOnly
                                        multiple
                                        className="h-20 w-48 mb-8"
                                        onChange={files =>
                                            handleImageChange(files, 0, "add")
                                        }
                                        placeholder="Add person"
                                    />
                                </div>
                            </>
                        )}
                    </PageContent>
                </section>
            );
        }
        // Image with description
        case 5: {
            const hasImage =
                typeof image === "string" && image.trim().length > 0;

            if (isDefault && !hasImage) return null;

            return (
                <section
                    className="w-full pt-8"
                    style={{
                        backgroundColor,
                        color: textColor,
                    }}
                >
                    <PageContent className="mx-auto px-4 sm:px-6 pb-8">
                        <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:gap-6">
                            <div className="w-full sm:w-3/5 sm:shrink-0">
                                {isDefault ? (
                                    hasImage ? (
                                        <img
                                            src={image}
                                            alt="Organizer"
                                            loading="lazy"
                                            className="h-auto max-h-[280px] w-full rounded-lg object-cover sm:h-full sm:max-h-none sm:min-h-[280px]"
                                        />
                                    ) : null
                                ) : (
                                    <EditableImage
                                        image={hasImage ? image : undefined}
                                        color={accentColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className="min-h-[280px] w-full"
                                        onChange={files =>
                                            handleImageChange(
                                                files,
                                                0,
                                                hasImage ? "update" : "update"
                                            )
                                        }
                                        onRemove={() => removeItem("image")}
                                    />
                                )}
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col self-stretch">
                                {isDefault ? (
                                    title?.trim() && (
                                        <h2 className="!mb-3 break-normal hyphens-auto text-lg sm:!mb-6 md:text-2xl">
                                            {title}
                                        </h2>
                                    )
                                ) : (
                                    <div className="mb-3 text-lg sm:mb-6 md:text-2xl">
                                        <TextField
                                            value={title ?? ""}
                                            onChange={newValue =>
                                                updateField("title", newValue)
                                            }
                                            backgroundColor={backgroundColor}
                                            textColor={textColor}
                                            placeholder="Add a title"
                                            editable={false}
                                            confirmChanges
                                            multiline={false}
                                            inline
                                            className="!text-2xl !font-extrabold"
                                        />
                                    </div>
                                )}

                                {isDefault ? (
                                    text?.trim() && (
                                        <div className="!mt-auto space-y-3 leading-relaxed !text-xs sm:!text-sm">
                                            {text
                                                .split(/\n\n+/)
                                                .filter(paragraph => paragraph.trim())
                                                .map((paragraph, index) => (
                                                    <p key={index}>{paragraph}</p>
                                                ))}
                                        </div>
                                    )
                                ) : (
                                    <div className="!mt-auto !text-xs sm:!text-sm">
                                        <TextField
                                            value={text ?? ""}
                                            onChange={value =>
                                                updateField("text", value)
                                            }
                                            backgroundColor={backgroundColor}
                                            textColor={textColor}
                                            multiline
                                            inline
                                            placeholder="Write your description"
                                            className="w-full"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </PageContent>
                </section>
            );
        }

        // Call to action: Title + ButtonText|ButtonLink + left/right images
        case 6: {
            const [label = "", url = ""] = (text ?? "|").split("|");

            const getImageSlot = (slot: number) =>
                combined.filter(item => item.type === "image")[slot]?.value || undefined;

            const clearImageSlot = (slot: number) => {
                const imageIndices = combined
                    .map((item, index) => ({ item, index }))
                    .filter(({ item }) => item.type === "image");

                const target = imageIndices[slot];
                if (!target) return;

                const updated = [...combined];

                updated[target.index] = {
                    type: "image",
                    value: "",
                };

                updateField("combined", updated);
            };

            const handleImageSlotChange = (files: File[], slot: number) => {
                const file = files[0];
                if (!file) return;

                const imageUrl = URL.createObjectURL(file);

                const imageIndices = combined
                    .map((item, index) => ({ item, index }))
                    .filter(({ item }) => item.type === "image");

                const target = imageIndices[slot];

                const updated = [...combined];

                if (target) {
                    updated[target.index] = {
                        type: "image",
                        value: imageUrl,
                    };
                } else {
                    updated.push({
                        type: "image",
                        value: imageUrl,
                    });
                }

                updateField("combined", updated);
            };

            const leftImage = getImageSlot(0);
            const rightImage = getImageSlot(1);

            if (isDefault && !text?.trim()) return null;

            return (
                <section
                    className="w-full overflow-hidden"
                    style={{
                        background: accentColor,
                        color: textColor,
                    }}
                >
                    <div
                        className={`flex w-full items-stretch justify-between sm:gap-4 ${
                            isDefault ? "" : "px-12 sm:px-16 md:px-18 lg:px-22"
                        }`}
                    >
                        {/* Left image */}
                        {(isDefault ? leftImage : true) && (
                            <div className="flex min-w-0 flex-1 items-center justify-start">
                                {isDefault ? (
                                    leftImage && (
                                        <img
                                            src={leftImage}
                                            alt="Organizer"
                                            loading="lazy"
                                            className="h-full max-h-[320px] w-full object-cover object-center"
                                        />
                                    )
                                ) : (
                                    <EditableImage
                                        image={leftImage}
                                        color={textColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className="h-full w-full"
                                        alt="Organizer"
                                        onChange={files =>
                                            handleImageSlotChange(files, 0)
                                        }
                                        onRemove={() => clearImageSlot(0)}
                                    />
                                )}
                            </div>
                        )}

                        <PageContent className="mx-0 flex w-0 min-w-0 flex-[2_1_0%] flex-col items-center justify-center gap-4 overflow-hidden px-0 pt-6 pb-8 text-center md:gap-8">
                            {isDefault ? (
                                title?.trim() && (
                                    <h2 className="!mb-6 !text-2xl !font-extrabold md:!text-4xl lg:!text-5xl">
                                        {title}
                                    </h2>
                                )
                            ) : (
                                <div className="mb-6 w-full">
                                    <TextField
                                        value={title ?? ""}
                                        onChange={newValue =>
                                            updateField("title", newValue)
                                        }
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        placeholder="Add Title here"
                                        editable={false}
                                        confirmChanges
                                        multiline={false}
                                        inline
                                        className="!text-lg !font-extrabold sm:!text-xl md:!text-3xl lg:!text-5xl"
                                    />
                                </div>
                            )}

                            {isDefault ? (
                                <a
                                    href={url.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                        backgroundColor: textColor,
                                        color: accentColor,
                                    }}
                                    className="inline-flex min-h-[42px] w-full max-w-fit min-w-0 cursor-pointer items-center justify-center break-words rounded-xl px-4 py-2 text-base !font-extrabold shadow-lg transition-all hover:opacity-80 sm:min-h-[50px] sm:px-8 sm:py-3 sm:text-xl lg:min-h-[64px] lg:px-12 lg:py-4 lg:text-2xl xl:min-h-[72px] xl:text-3xl"
                                >
                                    {label.trim()}
                                </a>
                            ) : (
                                <div className="flex w-full flex-col items-center gap-3">
                                    <div
                                        style={{
                                            backgroundColor: textColor,
                                            color: accentColor,
                                        }}
                                        className="inline-flex min-h-[42px] w-full max-w-fit min-w-0 items-center justify-center break-words rounded-xl px-4 py-2 text-base !font-extrabold shadow-lg sm:min-h-[50px] sm:px-8 sm:py-3 sm:!text-lg lg:min-h-[64px] lg:px-12 lg:py-4 lg:!text-2xl xl:min-h-[72px] xl:!text-3xl"
                                    >
                                        <TextField
                                            value={label}
                                            onChange={value =>
                                                updateField("text", `${value}|${url}`)
                                            }
                                            backgroundColor={textColor}
                                            textColor={accentColor}
                                            placeholder="Button label"
                                            editable={false}
                                            confirmChanges
                                            className="!text-center !font-extrabold"
                                        />
                                    </div>

                                    <TextField
                                        value={url}
                                        onChange={value =>
                                            updateField("text", `${label}|${value}`)
                                        }
                                        backgroundColor={accentColor}
                                        textColor={`color-mix(in srgb, ${textColor} 80%, transparent)`}
                                        placeholder="Button URL"
                                        editable
                                        className="!text-xs md:!text-sm text-center"
                                    />
                                </div>
                            )}
                        </PageContent>

                        {/* Right image */}
                        {(isDefault ? rightImage : true) && (
                            <div className="flex min-w-0 flex-1 items-center justify-end">
                                {isDefault ? (
                                    rightImage && (
                                        <img
                                            src={rightImage}
                                            alt="Organizer"
                                            loading="lazy"
                                            className="h-full max-h-[320px] w-full object-cover object-center"
                                        />
                                    )
                                ) : (
                                    <EditableImage
                                        image={rightImage}
                                        color={textColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className="h-full w-full"
                                        alt="Organizer"
                                        onChange={files =>
                                            handleImageSlotChange(files, 1)
                                        }
                                        onRemove={() => clearImageSlot(1)}
                                    />
                                )}
                            </div>
                        )}
                    </div>
                </section>
            );
        }

        // Call to action on image: Image + Title(?) + Text = ButtonText|ButtonLink
        case 7: {
            if (isDefault && (!text?.trim() || !image?.trim())) return null;

            const [label = "", url = ""] = (text ?? "|").split("|");

            const handleBackgroundImageChange = (files: File[]) => {
                const file = files[0];
                if (!file) return;

                updateField("image", URL.createObjectURL(file));
            };

            return (
                <div
                    style={{ backgroundColor, color: textColor }}
                    className="pb-16"
                >
                    <div className="relative isolate w-full">
                        {image?.trim() ? (
                            <img
                                src={image}
                                alt="Organizer"
                                className="pointer-events-none block h-auto max-h-[40vh] min-h-[110px] w-full object-cover object-center"
                            />
                        ) : (
                            <div
                                className="h-[clamp(110px,40vw,30vh)] w-full"
                                style={{ backgroundColor }}
                            />
                        )}

                        <PageContent className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 px-8 pb-8 pt-8 text-center">
                            {isDefault ? (
                                title?.trim() && (
                                    <h2
                                        className="!mb-0 !text-2xl !font-extrabold md:!text-4xl lg:!text-5xl"
                                        style={{ color: textColor }}
                                    >
                                        {title}
                                    </h2>
                                )
                            ) : (
                                <div className="flex w-full items-center justify-center text-center">
                                    <TextField
                                        value={title ?? ""}
                                        onChange={value => updateField("title", value)}
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        placeholder="Add Title here"
                                        editable={false}
                                        confirmChanges
                                        inline
                                        className="w-full !mb-0 !text-2xl !font-extrabold md:!text-4xl lg:!text-5xl !text-center"
                                    />
                                </div>
                            )}

                            {isDefault ? (
                                <a
                                    href={url.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                        backgroundColor: textColor,
                                        color: accentColor,
                                    }}
                                    className="inline-flex min-h-[42px] min-w-[220px] cursor-pointer items-center justify-center rounded-xl px-8 py-2 text-lg !font-extrabold shadow-lg transition-all hover:opacity-80 sm:min-h-[50px] sm:min-w-[280px] sm:px-12 sm:py-3 sm:text-xl lg:min-h-[64px] lg:min-w-[340px] lg:px-16 lg:py-4 lg:text-2xl xl:min-h-[72px] xl:min-w-[380px] xl:text-3xl"
                                >
                                    {label.trim()}
                                </a>
                            ) : (
                                <div className="flex w-full flex-col items-center gap-3">
                                    <div
                                        style={{
                                            backgroundColor: textColor,
                                            color: accentColor,
                                        }}
                                        className="flex inline-flex min-h-[42px] min-w-[220px] items-center justify-center rounded-xl px-8 py-2 text-lg !font-extrabold shadow-lg sm:min-h-[50px] sm:min-w-[280px] sm:px-12 sm:py-3 sm:text-xl lg:min-h-[64px] lg:min-w-[340px] lg:px-16 lg:py-4 lg:text-2xl xl:min-h-[72px] xl:min-w-[380px] xl:text-3xl"
                                    >
                                        <TextField
                                            value={label}
                                            onChange={value =>
                                                updateField("text", `${value}|${url}`)
                                            }
                                            backgroundColor={textColor}
                                            textColor={accentColor}
                                            placeholder="Button label"
                                            editable={false}
                                            confirmChanges
                                            className="w-full !text-center !font-extrabold"
                                        />
                                    </div>

                                    <TextField
                                        value={url}
                                        onChange={value =>
                                            updateField("text", `${label}|${value}`)
                                        }
                                        backgroundColor={`color-mix(in srgb, ${backgroundColor} 30%, transparent)`}
                                        textColor={`color-mix(in srgb, ${textColor} 80%, transparent)`}
                                        placeholder="Button URL"
                                        editable
                                        className="!text-xs md:!text-sm text-center"
                                    />
                                </div>
                            )}
                        </PageContent>
                    </div>

                    <PageContent>
                        {!isDefault && (
                            <div className="w-full">
                                <EditableImage
                                    image={image}
                                    color={accentColor}
                                    redColor="var(--filter-exclude-x-bg)"
                                    textColor={textColor}
                                    showAddOnly
                                    className="!min-h-0 w-48"
                                    onChange={handleBackgroundImageChange}
                                    placeholder="Change Background"
                                />
                            </div>
                        )}
                    </PageContent>
                </div>
            );
        }
    }
}
