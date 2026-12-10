
"use client";

import { useState } from "react";
import type { Organizer, UpdateOrganizerRequest } from "@/lib/initiatives";

interface OrganizerColorPickerProps {
    organizer: Organizer;
    onColorsUpdated: (colors: string[]) => void;
}

export default function OrganizerColorPicker({
    organizer,
    onColorsUpdated,
}: OrganizerColorPickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [colors, setColors] = useState<string[]>(organizer.colors ?? []);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const defaultColors = [
        "var(--background)",
        "var(--header)",
        "var(--text)",
    ];

    const getInitialColors = () => {
        if (organizer.colors?.length) {
            return [
                organizer.colors[0] || defaultColors[0],
                organizer.colors[1] || defaultColors[1],
                organizer.colors[2] || defaultColors[2],
            ];
        }

        return defaultColors.map((variable) => {
            const cssVariable = variable.slice(4, -1);

            return getComputedStyle(document.documentElement)
                .getPropertyValue(cssVariable)
                .trim();
        });
    };

    const openPicker = () => {
        setColors(getInitialColors());
        setError("");
        setIsOpen(true);
    };

    const updateColor = (index: number, value: string) => {
        setColors((previous) => {
            const updated = [...previous];
            updated[index] = value;
            return updated;
        });
    };

    const handleSave = async () => {
        setSaving(true);
        setError("");

        try {
            const response = await fetch(
                `/api/site-accounts/${organizer.id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        ...organizer,
                        colors,
                    } satisfies UpdateOrganizerRequest),
                }
            );

            if (!response.ok) {
                throw new Error("Failed to update organizer colors.");
            }

            onColorsUpdated(colors);
            setIsOpen(false);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="relative">
            <button
                type="button"
                onClick={openPicker}
                className="transition-opacity duration-200 hover:opacity-80"
                aria-label="Edit Organizer Colors"
            >
                <span
                    className="block h-4 w-4"
                    style={{
                        backgroundColor: "var(--text)",
                        maskImage: "url('/palette.svg')",
                        WebkitMaskImage: "url('/palette.svg')",
                        maskRepeat: "no-repeat",
                        WebkitMaskRepeat: "no-repeat",
                        maskSize: "contain",
                        WebkitMaskSize: "contain",
                    }}
                />
            </button>

            {isOpen && (
                <div className="absolute right-0 top-8 z-50 w-64 rounded-xl border border-white/10 bg-[var(--background)] p-4 shadow-xl">
                    <h3 className="mb-4 font-semibold">
                        Organizer Colors
                    </h3>

                    {[
                        { label: "Background", index: 0 },
                        { label: "Accent", index: 1 },
                        { label: "Text", index: 2 },
                    ].map(({ label, index }) => (
                        <div
                            key={label}
                            className="mb-3 flex items-center justify-between"
                        >
                            <label className="text-sm">
                                {label}
                            </label>

                            <input
                                type="color"
                                value={colors[index] || "#000000"}
                                onChange={(event) =>
                                    updateColor(index, event.target.value)
                                }
                                className="h-8 w-10 cursor-pointer rounded bg-transparent"
                            />
                        </div>
                    ))}

                    {error && (
                        <p className="mb-3 text-sm text-red-500">
                            {error}
                        </p>
                    )}

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            disabled={saving}
                            className="rounded-lg px-3 py-2 text-sm hover:bg-white/10"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="rounded-lg bg-[var(--header)] px-3 py-2 text-sm text-white disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
