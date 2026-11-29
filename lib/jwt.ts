export const AUTH_COOKIE_NAME = "learnova_token";

export interface JwtPayload {
  sub?: string;
  email?: string;
  exp?: number;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const bytes = base64UrlToUint8Array(segment);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export async function verifyJwtToken(token: string): Promise<JwtPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string }>(headerB64);
  const payload = decodeBase64UrlJson<JwtPayload>(payloadB64);

  if (!header || header.alg !== "HS256" || !payload || !payload.sub) {
    return null;
  }

  if (typeof payload.exp === "number" && Date.now() >= payload.exp * 1000) {
    return null;
  }

  const secret =
    process.env.JWT_SECRET_KEY || "learnova-dev-secret-change-in-production";

  try {
    const keyData = new TextEncoder().encode(secret);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signatureBytes = base64UrlToUint8Array(signatureB64);

    const valid = await crypto.subtle.verify(
      "HMAC",
      cryptoKey,
      signatureBytes.buffer as ArrayBuffer,
      signedData
    );
    return valid ? payload : null;
  } catch {
    return null;
  }
}
