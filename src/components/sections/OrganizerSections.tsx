
import { useEffect, useState, useRef } from "react";
import type { Sections } from "@/testdata/organizer";
import EventCard from "@/components/events/EventCard";
import PageContent from "@/components/shared/PageContent";
import TextField from "../shared/TextField";
import EditableImage from "../shared/EditableImage";

type OrganizerSectionProps = {
    section: Sections;
    sectionIndex?: number;
    onUpdateData?: (
        sectionIndex: number,
        field: keyof Sections["data"],
        valueIndex: number,
        value: string,
        operation?: "update" | "add" | "remove"
    ) => void;
    onChangeLayoutVariant?: (sectionIndex: number, layoutVariant: number) => void;
    backgroundColor: string;
    accentColor: string;
    textColor: string;
    variant?: "default" | "edit";
};

type SectionLayoutImage = {
    src: string;
    width?: number;
    height?: number;
    blurWidth?: number;
    blurHeight?: number;
    blurDataURL?: string;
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
    const { title, text, image, events } = section.data;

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
        
    const updateField = (
        field: keyof Sections["data"],
        valueIndex: number,
        value: string,
        operation: "update" | "add" | "remove" = "update"
    ) => {
        if (sectionIndex === undefined || !onUpdateData) return;

        onUpdateData(sectionIndex, field, valueIndex, value, operation);
    };

    const updateFieldLines = (
        field: keyof Sections["data"],
        value: string,
        separator: string = "\n"
    ) => {
        value.split(separator).forEach((line, index) => {
            updateField(field, index, line);
        });
    };

    const handleImageChange = (
        files: File[],
        index = 0,
        operation: "update" | "add" = "update"
    ) => {
        files.forEach((file, fileIndex) => {
            const newImage = URL.createObjectURL(file);

            if (operation === "add") {
                updateField("image", 0, newImage, "add");
            } else {
                updateField("image", index + fileIndex, newImage);
            }
        });
    };

    const removeItem = (field: keyof Sections["data"], index: number) => {
        updateField(field, index, "", "remove");
    };

    const isDefault = variant === "default";

    const [rows, setRows] = useState<
        { src: string; index: number; width: number; height: number }[][]
    >([]);
    const galleryRef = useRef<HTMLDivElement>(null);
    const [galleryWidth, setGalleryWidth] = useState(900);
    useEffect(() => {
        const element = galleryRef.current;
        if (!element) return;

        const observer = new ResizeObserver(([entry]) => {
            setGalleryWidth(entry.contentRect.width);
        });

        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        let cancelled = false;

        const createRows = async () => {
            const gap = 8;
            const targetWidth = galleryWidth;
            const minImageWidth = 140;
            const maxImageWidth = 300;
            const targetHeight = 180;

            const items = await Promise.all(
                (image ?? []).map(
                    (src, index) =>
                        new Promise<{
                            src: string;
                            index: number;
                            aspectRatio: number;
                        }>((resolve) => {
                            const img = new Image();

                            img.onload = () => resolve({
                                src,
                                index,
                                aspectRatio: img.naturalWidth / img.naturalHeight,
                            });

                            img.onerror = () => resolve({
                                src,
                                index,
                                aspectRatio: 4 / 3,
                            });

                            img.src = src;
                        })
                )
            );

            if (cancelled) return;

            const newRows: typeof rows = [];
            let currentRow: typeof rows[number] = [];

            const getWidth = (aspectRatio: number, height: number) =>
                Math.min(
                    maxImageWidth,
                    Math.max(minImageWidth, height * aspectRatio)
                );

            const finishRow = (row: typeof rows[number]) => {
                if (!row.length) return;

                const availableWidth = targetWidth - gap * (row.length - 1);

                // Find a common height that fits the row as closely as possible.
                let height = availableWidth /
                    row.reduce((sum, item) => sum + item.width / item.height, 0);

                height = Math.min(
                    height,
                    ...row.map(item => maxImageWidth / (item.width / item.height))
                );

                height = Math.max(
                    height,
                    ...row.map(item => minImageWidth / (item.width / item.height))
                );

                const adjustedRow = row.map(item => {
                    const aspectRatio = item.width / item.height;
                    const width = Math.min(
                        maxImageWidth,
                        Math.max(minImageWidth, height * aspectRatio)
                    );

                    return {
                        ...item,
                        width,
                        height: width / aspectRatio,
                    };
                });

                newRows.push(adjustedRow);
            };

            items.forEach(({ src, index, aspectRatio }) => {
                const width = getWidth(aspectRatio, targetHeight);
                const height = width / aspectRatio;

                const nextRow = [
                    ...currentRow,
                    { src, index, width, height },
                ];

                const nextWidth =
                    nextRow.reduce((sum, item) => sum + item.width, 0) +
                    gap * (nextRow.length - 1);

                if (currentRow.length > 0 && nextWidth > targetWidth) {
                    finishRow(currentRow);
                    currentRow = [];
                }

                currentRow.push({ src, index, width, height });
            });

            finishRow(currentRow);

            if (!cancelled) setRows(newRows);
        };

        createRows();

        return () => {
            cancelled = true;
        };
    }, [image, galleryWidth]);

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
            const { title = [], text = [] } = section.data;

            if (variant === "default" && (!text || text.length === 0)) {
                return null;
            }

            return (
                <section
                    className="w-full py-8"
                    style={{
                        backgroundColor: backgroundColor,
                        color: textColor,
                    }}
                >
                    <PageContent>
                        <div className="flex flex-col gap-5">

                            {isDefault ? (
                                <>
                                    {title && title.length > 0 && (
                                        <h2 className="!text-2xl !font-extrabold">
                                            {title}
                                        </h2>
                                    )}

                                    {text?.map((paragraph, index) => (
                                        <p key={index} className="leading-relaxed">
                                            {paragraph}
                                        </p>
                                    ))}
                                </>
                            ) : (
                                <>
                                    {(title.length > 0 ? title : [""]).map((value, index) => (
                                        <TextField
                                            key={`title-${index}`}
                                            value={value}
                                            onChange={newValue => updateField("title", index, newValue)}
                                            backgroundColor={backgroundColor}
                                            textColor={textColor}
                                            placeholder="Add a title"
                                            editable={false}
                                            confirmChanges
                                            multiline={false}
                                            className="!text-2xl !font-extrabold"
                                        />
                                    ))}

                                    <TextField
                                        value={text.join("\n\n")}
                                        onChange={newValue => updateFieldLines("text", newValue, "\n\n")}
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
                        backgroundColor: backgroundColor,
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
                                                    onChange={(files) =>
                                                        handleImageChange(files, index)
                                                    }
                                                    onRemove={() => removeItem("image", index)}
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
                                    onChange={(files) => handleImageChange(files, 0, "add")}
                                />
                            )}

                        </div>
                    </PageContent>
                </section>
            );
        }
        // 1 Event + Text
        case 2: {
            if (!events?.length || (isDefault && !text?.length)) return null;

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
                            {events[0] && (
                                <EventCard post={events[0]} />
                            )}
                        </div>

                        {isDefault ? (
                            <>
                                {title && title.length > 0 && (
                                    <h2 className="!text-2xl !font-extrabold !mb-6">
                                        {title}
                                    </h2>
                                )}

                                <p className="space-y-6 leading-relaxed">
                                    {text}
                                </p>
                            </>
                        ) : (
                            <div className="w-full">
                                {title && title.length > 0 && (
                                    <div className="mb-6 w-full">
                                        <TextField
                                            value={title.join("\n")}
                                            onChange={newValue => updateFieldLines("title", newValue)}
                                            backgroundColor={accentColor}
                                            textColor={textColor}
                                            editable={false}
                                            confirmChanges={true}
                                            multiline={false}
                                            inline={true}
                                            className="!text-2xl !font-extrabold"
                                        />
                                    </div>
                                )}

                                <div className="w-full leading-relaxed">
                                    <TextField
                                        value={(text ?? []).join("\n\n")}
                                        onChange={newValue => updateFieldLines("text", newValue, "\n\n")}
                                        backgroundColor={accentColor}
                                        textColor={textColor}
                                        multiline={true}
                                        inline={true}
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
            const hasImage = typeof image?.[0] === "string" && image[0].trim().length > 0;

            if (isDefault && (!hasImage || !text?.length)) return null;

            const handleFieldChange = (
                field: "title" | "text",
                newValue: string,
                separator: string
            ) => {
                if (sectionIndex !== undefined && onUpdateData) {
                    newValue.split(separator).forEach((value, index) => {
                        onUpdateData(sectionIndex, field, index, value);
                    });
                }
            };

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
                            {isDefault && hasImage ? (
                                <img
                                    src={image[0]}
                                    alt="Organizer"
                                    loading="lazy"
                                    className={imageClassName}
                                />
                            ) : (
                                <div className="relative group">
                                    {isDefault ? (
                                        image?.length ? (
                                            <img
                                                src={image[0]}
                                                alt="Organizer"
                                                loading="lazy"
                                                className={imageClassName}
                                            />
                                        ) : null
                                    ) : (
                                        <EditableImage
                                            image={image?.[0]}
                                            color={accentColor}
                                            redColor="var(--filter-exclude-x-bg)"
                                            textColor={textColor}
                                            className={imageClassName}
                                            onChange={(files) => handleImageChange(files, 0)}
                                            onRemove={() => removeItem("image", 0)}
                                        />
                                    )}
                                </div>
                            )}
                        </div>

                        {title && title.length > 0 && (
                            isDefault ? (
                                <h2 className="!mb-6 !text-2xl !font-extrabold [text-wrap:balance]">
                                    {title}
                                </h2>
                            ) : (
                                <div className="mb-6 w-full">
                                    <TextField
                                        value={title.join("\n")}
                                        onChange={newValue => updateFieldLines("title", newValue, "\n")}
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        editable={false}
                                        confirmChanges={true}
                                        multiline={false}
                                        inline={true}
                                        className="!text-2xl !font-extrabold"
                                    />
                                </div>
                            )
                        )}

                        {isDefault ? (
                            <p className="leading-relaxed">
                                {text}
                            </p>
                        ) : (
                            <div className="w-full leading-relaxed">
                                <TextField
                                    value={(text ?? []).join("\n\n")}
                                    onChange={newValue => updateFieldLines("text", newValue, "\n\n")}
                                    backgroundColor={backgroundColor}
                                    textColor={textColor}
                                    multiline={true}
                                    inline={true}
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
            const hasImage =
                typeof image?.[0] === "string" && image[0].trim().length > 0;

            if (isDefault && (!image?.length || !text?.length)) return null;

            return (
                <section
                    className="w-full pt-8"
                    style={{
                        backgroundColor,
                        color: textColor,
                    }}
                >
                    <PageContent>
                        {isDefault && hasImage && text?.length ? (
                            <>
                                {title && title.length > 0 && (
                                    <h2 className="!mb-6 !text-2xl !font-extrabold">
                                        {title}
                                    </h2>
                                )}

                                <div className="flex flex-row flex-wrap justify-center gap-8">
                                    {image.map((img, index) => (
                                        <div
                                            key={index}
                                            className="flex min-w-25 flex-col items-center justify-start gap-2"
                                        >
                                            <img
                                                src={img}
                                                alt={`Image ${index + 1}`}
                                                loading="lazy"
                                                className="h-48 w-48 shrink-0 rounded-lg object-cover"
                                            />

                                            {text[index]?.split("|").map((line, i) => (
                                                <p
                                                    key={i}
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
                                {title && title.length > 0 && (
                                    <div className="mb-6 !text-2xl !font-extrabold">
                                        <TextField
                                            value={title.join("\n")}
                                            onChange={value => updateFieldLines("title", value, "\n")}
                                            backgroundColor={backgroundColor}
                                            textColor={textColor}
                                            editable={false}
                                            confirmChanges={true}
                                            multiline={false}
                                        />
                                    </div>
                                )}

                                <div className="flex flex-row flex-wrap justify-center gap-8">
                                    {(image ?? []).map((img, index) => (
                                        <div
                                            key={index}
                                            className="flex min-w-25 flex-col items-center justify-start gap-2"
                                        >
                                            <EditableImage
                                                image={img}
                                                color={accentColor}
                                                redColor="var(--filter-exclude-x-bg)"
                                                textColor={textColor}
                                                className="h-48 w-48"
                                                alt={`Image ${index + 1}`}
                                                onChange={(files) =>
                                                    handleImageChange(files, index)
                                                }
                                                onRemove={() => {
                                                    removeItem("image", index);
                                                    removeItem("text", index);
                                                }}
                                            />

                                            <div className="w-full">
                                                <TextField
                                                    value={(text?.[index] ?? "").split("|").join("\n")}
                                                    onChange={(value) =>
                                                        updateField(
                                                            "text",
                                                            index,
                                                            value.replace(/\r?\n/g, "|")
                                                        )
                                                    }
                                                    backgroundColor={backgroundColor}
                                                    textColor={textColor}
                                                    editable={true}
                                                    confirmChanges={true}
                                                    multiline={true}
                                                    inline={true}
                                                    placeholder="Enter name..."
                                                    className="text-center"
                                                />
                                            </div>
                                        </div>
                                    ))}

                                    {/* Add another image + text combination */}
                                    <EditableImage
                                        color={accentColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        showAddOnly
                                        multiple
                                        className="h-20 w-48 mb-8"
                                        onChange={(files) =>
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
        //Image with description
        case 5: {
            const hasImage =
                typeof image?.[0] === "string" && image[0].trim().length > 0;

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
                                            src={image[0]}
                                            alt="Organizer"
                                            loading="lazy"
                                            className="h-auto max-h-[280px] w-full rounded-lg object-cover sm:h-full sm:max-h-none sm:min-h-[280px]"
                                        />
                                    ) : null
                                ) : (
                                    <EditableImage
                                        image={hasImage ? image[0] : undefined}
                                        color={accentColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className="min-h-[280px] w-full"
                                        onChange={(files) => handleImageChange(files, 0, hasImage ? "update" : "add")}
                                    />
                                )}
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col self-stretch">
                                {isDefault ? (
                                    title && title.length > 0 && (
                                        <h2 className="!mb-3 break-normal hyphens-auto text-lg sm:!mb-6 md:text-2xl">
                                            {title}
                                        </h2>
                                    )
                                ) : (
                                    <div className="mb-3 sm:mb-6 text-lg md:text-2xl">
                                        <TextField
                                            value={(title ?? []).join("\n")}
                                            onChange={newValue => updateFieldLines("title", newValue, "\n")}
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
                                    text && text.length > 0 && (
                                        <p className="!mt-auto leading-relaxed !text-xs sm:!text-sm">
                                            {text}
                                        </p>
                                    )
                                ) : (
                                    <div className="!mt-auto !text-xs sm:!text-sm">
                                        <TextField
                                            value={(text ?? []).join("\n\n")}
                                            onChange={value => updateFieldLines("text", value, "\n\n")}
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

        //Call to action: (Title) + Text = ButtonText|Buttonlink + (Image[0]-left imgage Image[1]-right image)
        case 6: {
            if (isDefault && !text?.length) return null;

            const [label = "", url = ""] = (text?.[0] ?? "|").split("|");
            const clearImageSlot = (index: number) => {
                updateField("image", index, "");
            };
            const handleImageSlotChange = (files: File[], index: number) => {
                const file = files[0];
                if (!file) return;

                updateField("image", index, URL.createObjectURL(file));
            };

            return (
                <section
                    className="w-full overflow-hidden"
                    style={{
                        background: accentColor,
                        color: textColor,
                    }}
                >
                    <div className={`flex w-full items-stretch justify-between sm:gap-4 ${
                        isDefault ? "" : "px-12 sm:px-16 md:px-18 lg:px-22"
                    }`}>
                        
                        {/* Left image */}
                        {(isDefault ? image?.[0] : true) && (
                            <div className="flex min-w-0 flex-1 items-center justify-start">
                                {isDefault ? (
                                    <img
                                        src={image?.[0] ?? ""}
                                        alt="Organizer"
                                        loading="lazy"
                                        className="h-full max-h-[320px] w-full object-cover object-center"
                                    />
                                ) : (
                                    <EditableImage
                                        image={image?.[0]}
                                        color={textColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className="h-full w-full"
                                        alt="Organizer"
                                        onChange={(files) => handleImageSlotChange(files, 0)}
                                        onRemove={() => clearImageSlot(0)}
                                    />
                                )}
                            </div>
                        )}

                        <PageContent className="mx-0 flex w-0 min-w-0 flex-[2_1_0%] flex-col items-center justify-center gap-4 overflow-hidden px-0 pt-6 pb-8 text-center md:gap-8">
                            {isDefault ? (
                                title && title.length > 0 && (
                                    <h2 className="!mb-6 !text-2xl !font-extrabold md:!text-4xl lg:!text-5xl">
                                        {title}
                                    </h2>
                                )
                            ) : (
                                <div className="mb-6 w-full">
                                    <TextField
                                        value={(title ?? []).join("\n")}
                                        onChange={newValue => updateFieldLines("title", newValue, "\n")}
                                        backgroundColor={backgroundColor}
                                        textColor={textColor}
                                        placeholder="Add Title here"
                                        editable={false}
                                        confirmChanges={true}
                                        multiline={false}
                                        inline={true}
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
                                                updateField("text", 0, `${value}|${url}`)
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
                                            updateField("text", 0, `${label}|${value}`)
                                        }
                                        backgroundColor={accentColor}
                                        textColor={`color-mix(in srgb, ${textColor} 80%, transparent)`}
                                        placeholder="Button URL"
                                        editable={true}
                                        className="!text-xs md:!text-sm text-center "
                                    />
                                </div>
                            )}
                        </PageContent>

                        {/* Right image */}
                        {(isDefault ? image?.[1] : true) && (
                            <div className="flex min-w-0 flex-1 items-center justify-end">
                                {isDefault ? (
                                    <img
                                        src={image?.[1] ?? ""}
                                        alt="Organizer"
                                        loading="lazy"
                                        className="h-full max-h-[320px] w-full object-cover object-center"
                                    />
                                ) : (
                                    <EditableImage
                                        image={image?.[1]}
                                        color={textColor}
                                        redColor="var(--filter-exclude-x-bg)"
                                        textColor={textColor}
                                        className="h-full w-full"
                                        alt="Organizer"
                                        onChange={(files) =>
                                            handleImageChange(
                                                files,
                                                1,
                                                image?.[1] ? "update" : "add"
                                            )
                                        }
                                        onRemove={() => removeItem("image", 1)}
                                    />
                                )}
                            </div>
                        )}

                    </div>
                </section>
            );
        }

        //Call to action on image: Image + Title(?) + Text = ButtonText|Buttonlink
        case 7: {
            if (isDefault && (!text?.length || !image?.length)) return null;

            const [label = "", url = ""] = (text?.[0] ?? "|").split("|");

            return (
                <div
                    style={{ backgroundColor, color: textColor }}
                    className="pb-16"
                >
                    <div className="relative isolate w-full">
                        {image?.[0] ? (
                            <img
                                src={image[0]}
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
                                title && title.length > 0 && (
                                    <h2 className="!mb-0 !text-2xl !font-extrabold md:!text-4xl lg:!text-5xl" style={{ color: textColor }}>
                                        {title}
                                    </h2>
                                )
                            ) : (
                                <div className="flex w-full items-center justify-center text-center">
                                    <TextField
                                        value={(title ?? []).join("\n")}
                                        onChange={value => updateFieldLines("title", value, "\n")}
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
                                            onChange={value => updateField("text", 0, `${value}|${url}`)}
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
                                        onChange={value => updateField("text", 0, `${label}|${value}`)}
                                        backgroundColor={`color-mix(in srgb, ${backgroundColor} 30%, transparent)`}
                                        textColor={`color-mix(in srgb, ${textColor} 80%, transparent)`}
                                        placeholder="Button URL"
                                        editable={true}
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
                                    color={accentColor}
                                    redColor="var(--filter-exclude-x-bg)"
                                    textColor={textColor}
                                    showAddOnly
                                    className="!min-h-0 w-48"
                                    onChange={(files) => handleImageChange(files, 0, image?.[0] ? "update" : "add")}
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
