import { NextResponse } from "next/server";
import { getOrganizerEvents } from "@/lib/initiativesAPI";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const organizerId = Number(id);

  // Validate the organizer ID
  if (!Number.isInteger(organizerId) || organizerId <= 0) {
    return NextResponse.json(
      { message: "Invalid organizer ID" },
      { status: 400 }
    );
  }

  try {
    const events = await getOrganizerEvents(organizerId);

    return NextResponse.json(events);
  } catch (error) {
    console.error(
      `Failed to fetch events for organizer ${organizerId}:`,
      error
    );

    return NextResponse.json(
      { message: "Failed to fetch organizer events" },
      { status: 500 }
    );
  }
}