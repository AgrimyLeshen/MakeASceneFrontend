import { NextResponse } from "next/server";
import { getSubscriptions } from "@/lib/subscribed";

export async function GET() {
    try {
        const subscriptions = await getSubscriptions();

        return NextResponse.json({
            events: Array.from(subscriptions.events),
            siteAccounts: Array.from(subscriptions.siteAccounts),
            tags: Array.from(subscriptions.tags),
        });
    } catch (error) {
        console.error("Failed to fetch subscriptions:", error);

        return NextResponse.json(
            { message: "Failed to fetch subscriptions" },
            { status: 500 }
        );
    }
}