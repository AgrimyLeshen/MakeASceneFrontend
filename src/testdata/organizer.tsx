import type { Event } from "@/lib/events";
import {testEvents} from "./EventPostData";

export type CombinedSectionItem =
    | { type: "title"; value: string }
    | { type: "text"; value: string }
    | { type: "image"; value: string }
    | { type: "events"; value: Event };

export type Sections = {
    layout_variant: number;
    data: {
        title?: string;
        text?: string;
        image?: string;
        events?: Event;
        combined?: CombinedSectionItem[];
    };
};

export const sectionTestData: Sections[] = [
    {
        layout_variant: 0,
        data: {
            title: "Welcome to Green Future!",
            text: [
                "Together, we can make our communities more sustainable. Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore et dolore magna aliquyam erat, sed diam voluptua. At vero eos et accusam et justo duo dolores et ea rebum. Stet clita kasd gubergren, no sea takimata sanctus est Lorem ipsum dolor sit amet.",
                "Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore et dolore magna aliquyam erat, sed diam voluptua. At vero eos et accusam et justo duo dolores et ea rebum. Stet clita kasd gubergren, no sea takimata sanctus est Lorem ipsum dolor sit amet.",
            ].join("\n\n"),
        },
    },
    {
        layout_variant: 1,
        data: {
            combined: [
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/postbg.jpg" },
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/image.png" },
            ],
        },
    },
    {
        layout_variant: 2,
        data: {
            title: "Game Night every Friday!",
            text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
            combined: testEvents.map((event) => ({
                type: "events" as const,
                value: event,
            })),
        },
    },
    {
        layout_variant: 3,
        data: {
            title: "Get involved in our next community project!",
            text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
            image: "/images/image.png",
        },
    },
    {
        layout_variant: 4,
        data: {
            title: "Our Team",
            text: [
                "Max Mustermann|Team Lead",
                "Max Mustermann",
                "Max Mustermann",
                "Max Mustermann",
                "Max Mustermann",
            ].join("\n\n"),
            combined: [
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/image.png" },
            ],
        },
    },
    {
        layout_variant: 5,
        data: {
            title: "Get involved in our next community project!",
            text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
            image: "/images/image.png",
        },
    },
    {
        layout_variant: 6,
        data: {
            title: "Buy our Merch now!",
            text: "Store|https://www.youtube.com/watch?v=xvFZjo5PgG0",
            combined: [
                { type: "image", value: "/images/image.png" },
                { type: "image", value: "/images/postbg.jpg" },
            ],
        },
    },
    {
        layout_variant: 7,
        data: {
            title: "Super cool shit!",
            text: "Sign up|https://www.youtube.com/watch?v=xvFZjo5PgG0",
            image: "/images/postbg.jpg",
        },
    },
];
