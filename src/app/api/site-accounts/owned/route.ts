import { NextResponse } from "next/server";
import { getUserInitiatives } from "@/lib/initiativesAPI";

export async function GET() {
  try {
    const initiatives = await getUserInitiatives();
    return NextResponse.json(initiatives);
  } catch (error) {
    console.error("Failed to fetch owned initiatives:", error);

    return NextResponse.json(
      { message: "Failed to fetch initiatives" },
      { status: 500 }
    );
  }
}