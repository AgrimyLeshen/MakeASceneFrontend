import { NextResponse } from "next/server";
import { getTags } from "@/lib/tags";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const tagIds = searchParams.getAll("id").map(Number);

        if (
            !tagIds.every(
                (id) => Number.isInteger(id) && id >= 0
            )
        ) {
            return NextResponse.json(
                { message: "Invalid tag IDs" },
                { status: 400 }
            );
        }

        const tags = await getTags(tagIds);

        return NextResponse.json(tags);
    } catch (error) {
        console.error("Failed to fetch tags:", error);

        return NextResponse.json(
            {
                message: error instanceof Error
                    ? error.message
                    : "Failed to fetch tags",
            },
            { status: 500 }
        );
    }
}