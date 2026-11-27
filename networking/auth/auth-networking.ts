export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
};

type LoginResponse = {
  data?: { user?: AuthenticatedUser };
  error?: { message?: string };
};

async function readJsonResponse(response: Response): Promise<LoginResponse> {
  const responseText = await response.text();

  if (!responseText) {
    return {};
  }

  try {
    return JSON.parse(responseText) as LoginResponse;
  } catch {
    return {};
  }
}

export class AuthNetworking {
  async login(email: string, password: string) {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const result = await readJsonResponse(response);

    if (!response.ok || !result.data?.user) {
      throw new Error(result.error?.message ?? `Unable to sign in (HTTP ${response.status}).`);
    }

    return result.data.user;
  }

  async logout() {
    const response = await fetch("/api/auth/logout", { method: "POST" });

    if (!response.ok) {
      throw new Error("Unable to sign out. Please try again.");
    }
  }
}
