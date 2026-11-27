import { makeAutoObservable, runInAction } from "mobx";
import { OrderNetworking } from "@/networking/orders/order-networking";

function normalizeDomain(domain: string) {
  return domain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/\.$/, "");
}

function isValidDomain(domain: string) {
  return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain);
}

export class CreateOrderViewModel {
  domain = "";
  provider: "GOOGLE" | "MICROSOFT" = "GOOGLE";
  mailboxCount = 1;
  idempotencyKey = "";
  isSubmitting = false;
  error = "";

  constructor(private readonly orderNetworking = new OrderNetworking()) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  setDomain(domain: string) {
    this.domain = domain;
  }

  setProvider(provider: "GOOGLE" | "MICROSOFT") {
    this.provider = provider;
  }

  setMailboxCount(mailboxCount: number) {
    this.mailboxCount = mailboxCount;
  }

  reset() {
    this.domain = "";
    this.provider = "GOOGLE";
    this.mailboxCount = 1;
    this.error = "";
    this.idempotencyKey = "";
  }

  async submit() {
    this.error = "";
    const domain = normalizeDomain(this.domain);

    if (!isValidDomain(domain)) {
      this.error = "Enter a valid domain such as example.com, not an email address.";
      return false;
    }

    if (!Number.isInteger(this.mailboxCount) || this.mailboxCount < 1 || this.mailboxCount > 50) {
      this.error = "Choose between 1 and 50 mailboxes.";
      return false;
    }

    this.isSubmitting = true;
    const idempotencyKey = this.idempotencyKey || crypto.randomUUID();
    this.idempotencyKey = idempotencyKey;

    try {
      await this.orderNetworking.createOrder({
        domain,
        provider: this.provider,
        mailboxCount: this.mailboxCount,
      }, idempotencyKey);
      runInAction(() => this.reset());
      return true;
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to create the order.";
      });
      return false;
    } finally {
      runInAction(() => {
        this.isSubmitting = false;
      });
    }
  }
}
