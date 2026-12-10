
import { NextResponse } from "next/server";
import {
    getOrganizer,
    updateOrganizer,
    deleteOrganizer,
} from "@/lib/initiativesAPI";
import type { UpdateOrganizerRequest } from "@/lib/initiatives";

type Context = {
    params: Promise<{ id: string }>;
};

function getId(id: string) {
    const organizerId = Number(id);

    return Number.isInteger(organizerId) && organizerId > 0
        ? organizerId
        : null;
}

// GET: Get organizer
export async function GET(
    _request: Request,
    { params }: Context
) {
    const { id } = await params;
    const organizerId = getId(id);

    if (!organizerId) {
        return NextResponse.json(
            { message: "Invalid organizer ID" },
            { status: 400 }
        );
    }

    try {
        const organizer = await getOrganizer(organizerId);
        return NextResponse.json(organizer);
    } catch (error) {
        console.error(`Failed to load organizer ${id}:`, error);

        return NextResponse.json(
            { message: "Failed to load organizer" },
            { status: 500 }
        );
    }
}

// PATCH: Update organizer
export async function PATCH(
    request: Request,
    { params }: Context
) {
    const { id } = await params;
    const organizerId = getId(id);

    if (!organizerId) {
        return NextResponse.json(
            { message: "Invalid organizer ID" },
            { status: 400 }
        );
    }

    try {
        const data =
            await request.json() as UpdateOrganizerRequest;

        const organizer = await updateOrganizer(
            organizerId,
            data
        );

        return NextResponse.json(organizer);
    } catch (error) {
        console.error(`Failed to update organizer ${id}:`, error);

        return NextResponse.json(
            { message: "Failed to update organizer" },
            { status: 500 }
        );
    }
}

// DELETE: Delete organizer
export async function DELETE(
    _request: Request,
    { params }: Context
) {
    const { id } = await params;
    const organizerId = getId(id);

    if (!organizerId) {
        return NextResponse.json(
            { message: "Invalid organizer ID" },
            { status: 400 }
        );
    }

    try {
        await deleteOrganizer(organizerId);

        return NextResponse.json(
            { message: "Organizer deleted successfully" }
        );
    } catch (error) {
        console.error(`Failed to delete organizer ${id}:`, error);

        return NextResponse.json(
            { message: "Failed to delete organizer" },
            { status: 500 }
        );
    }
}
