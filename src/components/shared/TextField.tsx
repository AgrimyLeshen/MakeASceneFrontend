"use client";

import { useEffect, useRef, useState } from "react";

type TextFieldProps = {
    value?: string;
    onChange: (value: string) => void;
    backgroundColor?: string;
    textColor: string;
    placeholder?: string;
    maxLength?: number;
    editable?: boolean;
    confirmChanges?: boolean;
    multiline?: boolean;
    inline?: boolean;
    className?: string;
};

function darkenColor(color: string, amount = 0.1): string {
    if (!color || color === "transparent") return "transparent";

    const hex = color.replace("#", "");

    if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(hex)) {
        return color;
    }

    const fullHex = hex.length === 3
        ? hex.split("").map(c => c + c).join("")
        : hex;

    const channels = [0, 2, 4].map(i =>
        Math.round(parseInt(fullHex.slice(i, i + 2), 16) * (1 - amount))
    );

    return `rgb(${channels.join(", ")})`;
}

export default function TextField({
    value = "",
    onChange,
    backgroundColor = "transparent",
    textColor,
    placeholder = "",
    maxLength,
    editable = true,
    confirmChanges = false,
    multiline = true,
    inline = false,
    className = ""
}: TextFieldProps) {
    const [isEditing, setIsEditing] = useState(editable);
    const [editedValue, setEditedValue] = useState(value ?? "");

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (!isEditing) {
            setEditedValue(value);
        }
    }, [value, isEditing]);

    useEffect(() => {
        if (!isEditing || !multiline) return;

        const textarea = textareaRef.current;
        if (!textarea) return;

        const adjustHeight = () => {
            textarea.style.height = "auto";
            textarea.style.height = `${textarea.scrollHeight}px`;
        };

        // Initial height calculation
        adjustHeight();

        // Recalculate whenever the textarea's width changes
        const resizeObserver = new ResizeObserver(() => {
            adjustHeight();
        });

        resizeObserver.observe(textarea);

        return () => {
            resizeObserver.disconnect();
        };
    }, [editedValue, isEditing, multiline]);

    const handleSave = () => {
        onChange(editedValue);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditedValue(value);
        setIsEditing(false);
    };

    const handleEdit = () => {
        setEditedValue(value);
        setIsEditing(true);
    };

    const isPlaceholder = !value?.trim();

    const sharedStyle = {
        backgroundColor: isEditing ? darkenColor(backgroundColor) : "transparent",
        color: !editable && isPlaceholder
            ? `color-mix(in srgb, ${textColor} 50%, transparent)`
            : textColor
    };

    useEffect(() => {
        setEditedValue(value ?? "");
    }, [value]);

    return (
        <div
            className={
                inline
                    ? "flex items-center gap-2 min-w-0 w-full sm:w-auto sm:max-w-full"
                    : "flex items-center gap-2 w-full min-w-0"
            }
        >
            {isEditing ? (
                multiline ? (
                    <textarea
                        ref={textareaRef}
                        value={editedValue}
                        onChange={(e) => {
                            setEditedValue(e.target.value);
                            if (editable) onChange(e.target.value);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Escape") handleCancel();

                            if (e.key === "Enter" && e.ctrlKey && confirmChanges) {
                                e.preventDefault();
                                handleSave();
                            }
                        }}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        autoFocus
                        className={`${
                            inline
                                ? "w-full min-w-0 flex-1"
                                : "w-full"
                        } resize-none rounded-md p-2 leading-relaxed outline-none overflow-hidden ${className}`}
                        style={sharedStyle}
                    />
                ) : (
                    <input
                        type="text"
                        value={editedValue}
                        onChange={(e) => {
                            setEditedValue(e.target.value);
                            if (editable) onChange(e.target.value);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Escape") handleCancel();

                            if (e.key === "Enter") {
                                e.preventDefault();
                                if (confirmChanges) handleSave();
                                else onChange(editedValue);
                            }
                        }}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        autoFocus
                        className={`${
                            inline
                                ? "w-full min-w-0 flex-1"
                                : "w-full"
                        } resize-none rounded-md p-2 leading-relaxed outline-none overflow-hidden ${className}`}
                        style={sharedStyle}
                    />
                )
            ) : (
                <span
                    className={className.replace("border-b", "")}
                    style={sharedStyle}
                >
                    {value || placeholder}
                </span>
            )}

            {!editable && (
                <button
                    onClick={() => {
                        if (!isEditing) {
                            handleEdit();
                        } else {
                            handleSave();
                        }
                    }}
                    className="shrink-0 transition-opacity duration-200 hover:opacity-80"
                    aria-label={isEditing ? "Save text" : "Edit text"}
                >
                    <span
                        className="block h-5 w-5"
                        style={{
                            backgroundColor: textColor,
                            maskImage: isEditing
                                ? "url('/Check_ring.svg')"
                                : "url('/Edit.svg')",
                            WebkitMaskImage: isEditing
                                ? "url('/Check_ring.svg')"
                                : "url('/Edit.svg')",
                            maskRepeat: "no-repeat",
                            WebkitMaskRepeat: "no-repeat",
                            maskSize: "contain",
                            WebkitMaskSize: "contain"
                        }}
                    />
                </button>
            )}
        </div>
    );
}