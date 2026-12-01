import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/jwt";

export class BackendUrlNotConfiguredError extends Error {
  constructor() {
    super(
      "The backend URL is not configured. Set API_URL to the deployed Learnova API address."
    );
    this.name = "BackendUrlNotConfiguredError";
  }
}

export function getServerApiBaseUrl(): string {
  const configuredUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!configuredUrl && process.env.NODE_ENV === "production") {
    throw new BackendUrlNotConfiguredError();
  }

  return (configuredUrl || "http://127.0.0.1:8000")
    .replace("://localhost:", "://127.0.0.1:")
    .replace(/\/$/, "");
}

export interface ServerAuthSession {
  token: string;
  userId: string;
  email: string | null;
}

export async function getServerAuth(): Promise<ServerAuthSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyJwtToken(token);
  if (!payload?.sub) return null;

  return {
    token,
    userId: payload.sub,
    email: payload.email ?? null,
  };
}
