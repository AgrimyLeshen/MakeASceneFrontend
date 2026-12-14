"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Event } from "@/lib/events";
import MaskIcon from "@/components/shared/MaskIcon";
import type { Route } from "next";
import calendarIcon from "../../app/oldJsVersion/assets/addCalendar.png";
import { FavoriteButton } from "../shared/CardActions";

type EventCardHeaderProps = {
    post: Event;
};

export default function EventCardHeader({
    post,
}: EventCardHeaderProps) {
    const [isSubscribed, setIsSubscribed] = useState(
        post.subscribed ?? false
    );
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function fillEvent() {
            try {
                const response = await fetch(
                    "/api/users/me/subscriptions",
                    { cache: "no-store" }
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch subscriptions");
                }

                const subscriptions: { events: number[] } =
                    await response.json();

                const subscribed = subscriptions.events.includes(
                    Number(post.id)
                );

                console.log("[EventCardHeader] Subscription:", {
                    id: post.id,
                    subscribed,
                });

                if (!cancelled) {
                    setIsSubscribed(subscribed);
                }
            } catch (error) {
                console.error("Failed to fill event:", error);
            } finally {
                if (!cancelled) setLoaded(true);
            }
        }

        fillEvent();

        return () => {
            cancelled = true;
        };
    }, [post.id]);
    
    return (
        <div className="flex items-center justify-between bg-event-header p-1.5 [container-type:inline-size]">
            <div className="flex min-w-0 items-center text-event-header-text gap-[2cqw]">
                    <img
                        src={post["owner-picture"]}
                        alt={post["owner-name"]}
                        className="aspect-square w-[7cqw] shrink-0 rounded-sm object-cover"
                    />
                <Link href={`/organizer/${post["owner-id"]}` as Route}>
                    <span className="min-w-0 font-semibold leading-[1.1] text-[clamp(8px,3.6cqw,20px)]">
                        {post["owner-name"]}
                    </span>
                </Link>
            </div>

            <div className="flex shrink-0 gap-[2.5cqw]">
                <FavoriteButton
                    kind="events"
                    id={Number(post.id)}
                    initial={isSubscribed}
                    label={post.name}
                    className="h-[7cqw] w-[7cqw]"
                    iconClassName="h-full w-full"
                />

                <button
                    type="button"
                    aria-label="Add to calendar"
                    className="flex aspect-square w-[7cqw] items-center justify-center text-event-header-icons hover:text-icons-dark border-0 bg-transparent cursor-pointer"
                >
                    <MaskIcon src={calendarIcon.src} />
                </button>

                <button
                    type="button"
                    aria-label="More options"
                    className="flex aspect-square w-[7cqw] items-center justify-center border-0 bg-transparent text-[clamp(12px,5cqw,20px)] text-event-header-icons cursor-pointer"
                >
                    ⋯
                </button>
            </div>
        </div>
    );
}