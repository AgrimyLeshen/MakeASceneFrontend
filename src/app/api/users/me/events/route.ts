
import { NextResponse } from "next/server";
import { getSession, getRefreshToken, setSession } from "@/lib/session";
import { isExpired, refreshTokens } from "@/lib/tokens";

const API = process.env.API_URL ?? "https://api.makeascene.social/v1";

export async function GET() {
  try {
    let session = await getSession();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    if (isExpired(session)) {
      const refreshToken = await getRefreshToken();

      if (!refreshToken) {
        return NextResponse.json(
          { message: "Session expired" },
          { status: 401 },
        );
      }

      const tokens = await refreshTokens(refreshToken);

      if (!tokens) {
        return NextResponse.json(
          { message: "Token refresh failed" },
          { status: 401 },
        );
      }

      await setSession(tokens);
      session = tokens.access_token;
    }

    const response = await fetch(`${API}/users/me/events`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session}`,
      },
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Failed to fetch user events:", error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
