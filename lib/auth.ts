import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";

export async function getAuthenticatedUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const session = readSessionToken(token);

  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });

  return user?.status === "ACTIVE" ? user : null;
}

export async function getAdminUser() {
  const user = await getAuthenticatedUser();

  return user?.role === "ADMIN" ? user : null;
}
