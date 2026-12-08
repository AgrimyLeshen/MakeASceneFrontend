
"use client";

import {
    useLayoutEffect,
    useRef,
    useState
} from "react";

import type {
    PointerEvent as ReactPointerEvent,
    ReactNode
} from "react";

type SortableListProps<T extends object> = {
    items: T[];
    onChange: (items: T[]) => void;
    renderItem: (item: T, index: number) => ReactNode;
};

export default function SortableList<T extends object>({
    items,
    onChange,
    renderItem
}: SortableListProps<T>) {
    const [draggingKey, setDraggingKey] = useState<string | null>(null);

    const draggedKey = useRef<string | null>(null);
    const itemsRef = useRef(items);

    const itemRefs = useRef(new Map<string, HTMLDivElement>());
    const previousRects = useRef<Map<string, DOMRect> | null>(null);

    // Stable keys without requiring an ID property.
    const keys = useRef(new WeakMap<T, string>());
    const nextKey = useRef(0);

    // Pointer tracking.
    const activePointerId = useRef<number | null>(null);
    const pointerStart = useRef<{ x: number; y: number } | null>(null);
    const pointerPosition = useRef<{ x: number; y: number } | null>(null);

    const isDragging = useRef(false);
    const autoScrollFrame = useRef<number | null>(null);

    const getKey = (item: T) => {
        let key = keys.current.get(item);

        if (!key) {
            key = `sortable-${nextKey.current++}`;
            keys.current.set(item, key);
        }

        return key;
    };

    itemsRef.current = items;

    // Animate items into their new positions.
    useLayoutEffect(() => {
        const oldRects = previousRects.current;
        if (!oldRects) return;

        previousRects.current = null;

        itemRefs.current.forEach((element, key) => {
            const oldRect = oldRects.get(key);
            if (!oldRect) return;

            const newRect = element.getBoundingClientRect();
            const difference = oldRect.top - newRect.top;

            if (difference === 0) return;

            element.style.transition = "none";
            element.style.transform = `translateY(${difference}px)`;

            requestAnimationFrame(() => {
                element.style.transition = "transform 400ms ease";
                element.style.transform = "";

                window.setTimeout(() => {
                    element.style.transition = "";
                }, 420);
            });
        });
    }, [items]);

    // Reorder the list based on the current pointer position.
    const reorderAtPoint = (x: number, y: number) => {
        const sourceKey = draggedKey.current;
        if (!sourceKey) return;

        const targetElement = document
            .elementFromPoint(x, y)
            ?.closest<HTMLElement>("[data-sortable-key]");

        if (!targetElement) return;

        const targetKey = targetElement.dataset.sortableKey;
        if (!targetKey || targetKey === sourceKey) return;

        const currentItems = itemsRef.current;

        const sourceIndex = currentItems.findIndex(
            item => getKey(item) === sourceKey
        );

        const targetIndex = currentItems.findIndex(
            item => getKey(item) === targetKey
        );

        if (sourceIndex === -1 || targetIndex === -1) return;

        const rect = targetElement.getBoundingClientRect();

        // Determine whether the pointer is in the upper or lower half.
        const insertAfter = y > rect.top + rect.height / 2;

        let destinationIndex = targetIndex + (insertAfter ? 1 : 0);

        // Account for removing the dragged item.
        if (sourceIndex < destinationIndex) {
            destinationIndex--;
        }

        if (sourceIndex === destinationIndex) return;

        // Remember positions for animation.
        previousRects.current = new Map(
            Array.from(itemRefs.current.entries()).map(([key, element]) => [
                key,
                element.getBoundingClientRect()
            ])
        );

        const updated = [...currentItems];
        const [movedItem] = updated.splice(sourceIndex, 1);

        updated.splice(destinationIndex, 0, movedItem);

        itemsRef.current = updated;
        onChange(updated);
    };

    // Automatically scroll the entire page while dragging.
    const autoScroll = () => {
        if (!isDragging.current) {
            autoScrollFrame.current = null;
            return;
        }

        const position = pointerPosition.current;

        if (position) {
            const viewportHeight = window.innerHeight;
            const edgeSize = 100;
            const scrollSpeed = 8;

            if (position.y < edgeSize) {
                window.scrollBy(0, -scrollSpeed);
            } else if (position.y > viewportHeight - edgeSize) {
                window.scrollBy(0, scrollSpeed);
            }

            // Recalculate the item under the pointer after scrolling.
            reorderAtPoint(position.x, position.y);
        }

        autoScrollFrame.current = requestAnimationFrame(autoScroll);
    };

    // Start tracking a possible drag.
    
    const handlePointerDown = (
        e: ReactPointerEvent<HTMLDivElement>,
        key: string
    ) => {
        if (e.button !== 0) return;

        const target = e.target as HTMLElement;

        // Only allow dragging from the dedicated handle.
        if (!target.closest("[data-drag-handle]")) {
            return;
        }

        // Ignore interactive elements.
        if (
            target.closest(
                'button, a, input, textarea, select, [contenteditable="true"], [data-no-drag]'
            )
        ) {
            return;
        }

        activePointerId.current = e.pointerId;
        draggedKey.current = key;

        pointerStart.current = {
            x: e.clientX,
            y: e.clientY
        };

        pointerPosition.current = {
            x: e.clientX,
            y: e.clientY
        };

        e.currentTarget.setPointerCapture(e.pointerId);
    };


    // Move the item when the pointer moves.
    const handlePointerMove = (
        e: ReactPointerEvent<HTMLDivElement>
    ) => {
        if (activePointerId.current !== e.pointerId) return;

        pointerPosition.current = {
            x: e.clientX,
            y: e.clientY
        };

        // Require a small movement before starting the drag.
        if (!isDragging.current) {
            const start = pointerStart.current;
            if (!start) return;

            const distance = Math.hypot(
                e.clientX - start.x,
                e.clientY - start.y
            );

            if (distance < 5) return;

            isDragging.current = true;
            setDraggingKey(draggedKey.current);

            document.body.classList.add("sortable-list-dragging");

            e.preventDefault();

            reorderAtPoint(e.clientX, e.clientY);

            if (autoScrollFrame.current === null) {
                autoScrollFrame.current = requestAnimationFrame(autoScroll);
            }

            return;
        }

        e.preventDefault();

        reorderAtPoint(e.clientX, e.clientY);
    };

    // Finish dragging.
    const handlePointerUp = (
        e: ReactPointerEvent<HTMLDivElement>
    ) => {
        if (activePointerId.current !== e.pointerId) return;

        finishDragging();
    };

    const finishDragging = () => {
        activePointerId.current = null;
        draggedKey.current = null;

        pointerStart.current = null;
        pointerPosition.current = null;

        isDragging.current = false;

        setDraggingKey(null);

        document.body.classList.remove("sortable-list-dragging");

        previousRects.current = null;

        if (autoScrollFrame.current !== null) {
            cancelAnimationFrame(autoScrollFrame.current);
            autoScrollFrame.current = null;
        }
    };

    // Clean up if the component unmounts.
    useLayoutEffect(() => {
        return () => {
            document.body.classList.remove("sortable-list-dragging");

            if (autoScrollFrame.current !== null) {
                cancelAnimationFrame(autoScrollFrame.current);
            }
        };
    }, []);

    return (
        <div className="w-full flex flex-col">
            <style>{`
                body.sortable-list-dragging,
                body.sortable-list-dragging * {
                    cursor: grabbing !important;
                    user-select: none !important;
                }
            `}</style>

            {items.map((item, index) => {
                const key = getKey(item);

                return (
                    <div
                        key={key}
                        data-sortable-key={key}
                        ref={(element) => {
                            if (element) {
                                itemRefs.current.set(key, element);
                            } else {
                                itemRefs.current.delete(key);
                            }
                        }}
                        onPointerDown={(e) => handlePointerDown(e, key)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={finishDragging}
                        className={`w-full ${
                            draggingKey === key
                                ? "cursor-default"
                                : "cursor-default"
                        }`}
                        style={{
                            opacity: draggingKey === key ? 0.9 : 1,
                            touchAction: "none"
                        }}
                    >
                        {renderItem(item, index)}
                    </div>
                );
            })}
        </div>
    );
}
