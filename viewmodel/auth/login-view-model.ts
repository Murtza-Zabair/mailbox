import { makeAutoObservable, runInAction } from "mobx";
import { type AuthenticatedUser, AuthNetworking } from "@/networking/auth/auth-networking";

export class LoginViewModel {
  email = "";
  password = "";
  error = "";
  isLoading = false;
  user: AuthenticatedUser | null = null;

  constructor(private readonly authNetworking = new AuthNetworking()) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  setEmail(email: string) {
    this.email = email;
  }

  setPassword(password: string) {
    this.password = password;
  }

  async login() {
    this.error = "";

    if (!this.email.trim() || !this.password) {
      this.error = "Enter your email and password.";
      return;
    }

    this.isLoading = true;

    try {
      const user = await this.authNetworking.login(this.email.trim(), this.password);

      runInAction(() => {
        this.user = user;
        this.password = "";
      });
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to sign in. Please try again.";
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }
}
