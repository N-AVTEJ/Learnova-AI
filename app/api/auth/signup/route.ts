import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/jwt";
import {
  BackendUrlNotConfiguredError,
  getServerApiBaseUrl,
} from "@/lib/auth-server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch(`${getServerApiBaseUrl()}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { detail: data?.detail || "Unable to create account" },
        { status: res.status }
      );
    }

    const response = NextResponse.json({ user: data.user }, { status: 201 });
    response.cookies.set(AUTH_COOKIE_NAME, data.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      {
        detail:
          err instanceof Error
            ? err.message
            : "Unable to connect to the Learnova API.",
      },
      {
        status:
          err instanceof BackendUrlNotConfiguredError
            ? 503
            : 502,
      }
    );
  }
}
