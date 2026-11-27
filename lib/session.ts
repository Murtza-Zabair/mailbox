import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "mailboxes_session";
export const SESSION_MAX_AGE = 60 * 60 * 8;

type Session = {
  userId: string;
  role: "ADMIN" | "USER";
  expiresAt: number;
};

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;

  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production.");
  }

  return "development-session-secret-change-before-production";
}

function sign(value: string) {
  return createHmac("sha256", getSessionSecret()).update(value).digest("base64url");
}

export function createSessionToken(userId: string, role: Session["role"]) {
  const session: Session = {
    userId,
    role,
    expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
  };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string): Session | null {
  const [payload, signature] = token.split(".");

  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = sign(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;

    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}
