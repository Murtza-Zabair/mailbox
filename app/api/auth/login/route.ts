import { apiError } from "@/lib/api-response";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_REQUEST", "Request body must be valid JSON.");
  }

  if (
    !body ||
    typeof body !== "object" ||
    typeof (body as { email?: unknown }).email !== "string" ||
    typeof (body as { password?: unknown }).password !== "string"
  ) {
    return apiError(400, "INVALID_REQUEST", "Email and password are required.");
  }

  const { email, password } = body as { email: string; password: string };
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || normalizedEmail.length > 320 || !password || password.length > 1024) {
    return apiError(400, "INVALID_REQUEST", "Email or password is invalid.");
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (!user || user.status !== "ACTIVE" || !(await verifyPassword(password, user.password))) {
    return apiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  const response = NextResponse.json({
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });

  response.cookies.set(SESSION_COOKIE, createSessionToken(user.id, user.role), {
    httpOnly: true,
    maxAge: SESSION_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}
