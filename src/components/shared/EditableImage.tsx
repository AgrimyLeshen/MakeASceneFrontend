import { useState } from "react";

type EditableImageProps = {
    image?: string;
    color: string;
    redColor: string;
    textColor: string;
    onChange: (files: File[]) => void;
    onRemove?: () => void;
    alt?: string;
    className?: string;
    showAddOnly?: boolean;
    multiple?: boolean;
    placeholder?: string;
};

export default function EditableImage({
    image,
    color,
    redColor,
    textColor,
    onChange,
    onRemove,
    alt = "Image",
    className = "",
    showAddOnly = false,
    multiple = false,
    placeholder = "Add image",
}: EditableImageProps) {
    const [imageError, setImageError] = useState(false);

    const hasImage = Boolean(image?.trim()) && !imageError;
    const showImage = hasImage && !showAddOnly;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);

        if (files.length) {
            setImageError(false);
            onChange(files);
        }

        e.target.value = "";
    };

    return (
        <div
            className={`group relative w-full ${className}`}
        >
            {showImage ? (
                <>
                    <img
                        src={image}
                        alt={alt}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={() => setImageError(true)}
                    />

                    <label className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black">
                            Change image
                        </span>
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </label>

                    {onRemove && (
                        <button
                            type="button"
                            onClick={onRemove}
                            aria-label="Remove image"
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full font-bold shadow opacity-0 transition-all group-hover:opacity-100 hover:!bg-[var(--remove-hover-color)]"
                            style={{
                                backgroundColor: `color-mix(in srgb, ${redColor} 80%, transparent)`,
                                "--remove-hover-color": redColor,
                                color: textColor,
                            } as React.CSSProperties}
                        >
                            ×
                        </button>
                    )}
                </>
            ) : (
                <label
                    className="flex h-full min-h-0 w-full flex-col items-center justify-center
                        border-2 border-dashed rounded-lg p-3 cursor-pointer
                        transition mt-3"
                    style={{
                        backgroundColor: `color-mix(in srgb, ${color} 20%, transparent)`,
                        borderColor: color,
                        color: textColor,
                    }}
                >
                    <span className="text-3xl mb-2">+</span>

                    <span className="font-medium">
                        {placeholder}
                    </span>

                    <input
                        type="file"
                        accept="image/*"
                        multiple={multiple}
                        className="hidden"
                        onChange={handleFileChange}
                    />
                </label>
            )}
        </div>
    );
}