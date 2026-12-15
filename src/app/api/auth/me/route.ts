import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export async function GET() {
    const token = await getSession();

    if (!token) {
        return NextResponse.json(
        { error: "Not logged in" },
        { status: 401 }
        );
    }

    const res = await fetch(
        `https://api.makeascene.social/v1/users/me`,
        {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        }
    );

    if (!res.ok) {
        return NextResponse.json(
        { error: "User konnte nicht geladen werden" },
        { status: res.status }
        );
    }

    const user = await res.json();

    return NextResponse.json(user);
}