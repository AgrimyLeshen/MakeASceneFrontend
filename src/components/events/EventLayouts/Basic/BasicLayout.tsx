import type { Event } from "@/lib/events";
import { getEventData, getPlaceData } from "@/lib/events";
import { useEffect, useState } from "react";

import { formatDate, formatTime } from "@/utils/PostDateTime";
import styles from "./BasicLayout.module.css";

type BasicLayoutProps = {
  post: Event;
};


export default function BasicLayout({ post }: { post: Event }) {
    const imageValue = getEventData(post.data, "image");
    const [tagNames, setTagNames] = useState<string[]>([]);

    useEffect(() => {
        const fetchTags = async () => {
            try {
                if (!post.tags.length) {
                    setTagNames([]);
                    return;
                }

                const params = new URLSearchParams();

                post.tags.forEach((id) => {
                    params.append("id", String(id));
                });

                const response = await fetch(`/api/tags?${params.toString()}`);

                if (!response.ok) {
                    throw new Error("Failed to fetch tags");
                }

                const names: string[] = await response.json();
                setTagNames(names);
            } catch (error) {
                console.error(error);
            }
        };

        fetchTags();
    }, [post.tags]);

    
    return (
        <div className={`relative isolate w-full overflow-hidden bg-clip-padding [aspect-ratio:1/0.9] [container-type:inline-size] font-sans font-semibold text-[var(--color-tertiary)] bg-event-header ${styles.layout}`}>
            <img
                className="absolute -inset-0 -z-[2] h-full w-full object-cover object-center"
                src={getEventData(post.data, "image") as string}
                alt={post.name}
            />

            <div className={styles.topShape} />

            <div className={styles.transitionShape} />

            <div className={`absolute pl-4 pr-6 top-4 z-[2] ${styles.heading}`}>
                <h2 className="mb-[0.3em] overflow-wrap-anywhere text-[var(--color-tertiary)] text-[clamp(8px,7cqw,37px)] font-sans font-extrabold leading-[1]">
                    {post.name}
                </h2>
                <p className="m-0 max-w-[50%] text-[clamp(8px,4cqw,21px)] leading-[1.1] tracking-[0.03em]">
                    {getEventData(post.data, "slogan") as string}
                </p>
            </div>

            <div className={styles.bottomTriangle} />

            <div className="absolute inset-x-0 bottom-0 grid grid-cols-[44%_56%] items-end gap-[2cqw] px-[2cqw] text-[clamp(4px,3cqw,16px)] [box-sizing:border-box]">
                <div className="min-w-0 leading-[1.25] p-[2cqw] [overflow-wrap:anywhere]">
                    <p className="mb-[7px] mt-0 flex items-start gap-[5px]">
                        <span className="shrink-0 leading-none">◷</span>
                        <span>
                            {formatTime(post.from, post.till)}
                            <br />
                            {formatDate(post.from, post.till)}
                        </span>
                    </p>

                    <p className="mb-[7px] mt-0 flex items-start gap-[5px]">
                        <span className="shrink-0 leading-none">⌖</span>
                        <span>{getPlaceData(post["place-data"])}</span>
                    </p>
                </div>

                <div className={`relative min-w-0 self-stretch box-border bg-[var(--color-secondary)] p-[2cqw] pb-[4cqw] mr-[2cqw] leading-[1.35] [overflow-wrap:anywhere]`}>
                    <p className="mb-[1.5cqw] mt-0">{post.description}</p>

                    <div className="flex flex-wrap gap-x-[1.5cqw] leading-none text-[clamp(4px,2cqw,14px)]">
                        {post.access.map((access) => (
                            <span key={access}>*{access}</span>
                        ))}
                        <div className="basis-full h-1" />
                        {tagNames.map((tag) => (
                            <span key={tag}>#{tag}</span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}