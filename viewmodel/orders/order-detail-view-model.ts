import { makeAutoObservable, runInAction } from "mobx";
import {
  type MailboxStatus,
  type OrderDetail,
  OrderNetworking,
} from "@/networking/orders/order-networking";

export type MailboxFilter = "ALL" | MailboxStatus;

export class OrderDetailViewModel {
  order: OrderDetail | null = null;
  mailboxFilter: MailboxFilter = "ALL";
  isLoading = true;
  isCancelling = false;
  error = "";

  constructor(private readonly orderNetworking = new OrderNetworking()) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get filteredMailboxes() {
    if (!this.order || this.mailboxFilter === "ALL") {
      return this.order?.mailboxes ?? [];
    }

    return this.order.mailboxes.filter((mailbox) => mailbox.status === this.mailboxFilter);
  }

  setMailboxFilter(filter: MailboxFilter) {
    this.mailboxFilter = filter;
  }

  async load(orderId: string) {
    this.isLoading = true;
    this.error = "";

    try {
      const order = await this.orderNetworking.getOrder(orderId);

      runInAction(() => {
        this.order = order;
      });
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to load this order.";
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async cancelOrder() {
    if (!this.order) {
      return;
    }

    this.isCancelling = true;
    this.error = "";

    try {
      await this.orderNetworking.cancelOrder(this.order.id);
      await this.load(this.order.id);
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to cancel this order.";
      });
    } finally {
      runInAction(() => {
        this.isCancelling = false;
      });
    }
  }
}
