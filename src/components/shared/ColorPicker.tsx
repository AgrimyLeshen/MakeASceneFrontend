
"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import type { Organizer, UpdateOrganizerRequest } from "@/lib/initiatives";

interface OrganizerColorPickerProps {
    organizer: Organizer;
    onColorsChange: (colors: string[]) => void;
    onColorsUpdated: (colors: string[]) => void;
}

export default function OrganizerColorPicker({
    organizer,
    onColorsChange,
    onColorsUpdated,
}: OrganizerColorPickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [colors, setColors] = useState<string[]>([]);
    const [originalColors, setOriginalColors] = useState<string[]>([]);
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
        const initial = getInitialColors();

        setColors(initial);
        setOriginalColors(initial);
        setError("");
        setIsOpen(true);
    };

    const updateColor = (index: number, value: string) => {
        const updated = [...colors];
        updated[index] = value;

        setColors(updated);
        onColorsChange(updated);
    };

    const handleCancel = () => {
        onColorsChange(originalColors);

        setColors(originalColors);
        setIsOpen(false);
        setError("");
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
        <div className="relative z-100">
            <button
                type="button"
                onClick={openPicker}
                className="flex items-center justify-center transition-opacity duration-200 hover:opacity-80"
                aria-label="Edit Organizer Colors"
            >
                <span
                    className="block h-4 w-4"
                    style={{
                        backgroundColor: organizer.colors[2],
                        maskImage: "url('/palette.svg')",
                        WebkitMaskImage: "url('/palette.svg')",
                        maskRepeat: "no-repeat",
                        WebkitMaskRepeat: "no-repeat",
                        maskSize: "contain",
                        WebkitMaskSize: "contain",
                    }}
                />
            </button>

            {isOpen &&
                createPortal(
                    <div className="fixed left-3/4 top-1/3 z-[99999] w-64 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/10 bg-[var(--background)] p-4 shadow-xl">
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
                                <label className="text-sm">{label}</label>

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
                                onClick={handleCancel}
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
                    </div>,
                    document.body
                )}
        </div>
    );
}
