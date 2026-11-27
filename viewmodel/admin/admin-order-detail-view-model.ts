import { makeAutoObservable, runInAction } from "mobx";
import { AdminNetworking, type AdminOrderDetail } from "@/networking/admin/admin-networking";
import type { MailboxStatus } from "@/networking/orders/order-networking";

export type AdminMailboxFilter = "ALL" | MailboxStatus;

export class AdminOrderDetailViewModel {
  order: AdminOrderDetail | null = null;
  mailboxFilter: AdminMailboxFilter = "ALL";
  isLoading = true;
  isRetrying = false;
  retryingMailboxId = "";
  error = "";

  constructor(private readonly adminNetworking = new AdminNetworking()) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get filteredMailboxes() {
    if (!this.order || this.mailboxFilter === "ALL") {
      return this.order?.mailboxes ?? [];
    }

    return this.order.mailboxes.filter((mailbox) => mailbox.status === this.mailboxFilter);
  }

  setMailboxFilter(filter: AdminMailboxFilter) {
    this.mailboxFilter = filter;
  }

  async load(orderId: string) {
    this.isLoading = true;
    this.error = "";

    try {
      const order = await this.adminNetworking.getOrder(orderId);
      runInAction(() => {
        this.order = order;
      });
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to load order.";
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async retry() {
    if (!this.order) {
      return;
    }

    this.isRetrying = true;
    this.error = "";

    try {
      await this.adminNetworking.retryOrder(this.order.id);
      await this.load(this.order.id);
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to retry order.";
      });
    } finally {
      runInAction(() => {
        this.isRetrying = false;
      });
    }
  }

  async retryMailbox(mailboxId: string) {
    if (!this.order) {
      return;
    }

    this.retryingMailboxId = mailboxId;
    this.error = "";

    try {
      await this.adminNetworking.retryMailbox(this.order.id, mailboxId);
      await this.load(this.order.id);
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to retry mailbox.";
      });
    } finally {
      runInAction(() => {
        this.retryingMailboxId = "";
      });
    }
  }
}
