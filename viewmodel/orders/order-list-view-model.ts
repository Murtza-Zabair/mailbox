import { makeAutoObservable, runInAction } from "mobx";
import { type CustomerOrder, OrderNetworking } from "@/networking/orders/order-networking";

export type OrderListFilter = "ALL" | "ACTIVE" | "INACTIVE";

export class OrderListViewModel {
  orders: CustomerOrder[] = [];
  filter: OrderListFilter = "ALL";
  isLoading = true;
  error = "";

  constructor(private readonly orderNetworking = new OrderNetworking()) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get filteredOrders() {
    if (this.filter === "ACTIVE") {
      return this.orders.filter((order) => order.status === "ACTIVE" && !order.isCancelled);
    }

    if (this.filter === "INACTIVE") {
      return this.orders.filter((order) => order.status !== "ACTIVE" || order.isCancelled);
    }

    return this.orders;
  }

  setFilter(filter: OrderListFilter) {
    this.filter = filter;
  }

  async load() {
    this.isLoading = true;
    this.error = "";

    try {
      const orders = await this.orderNetworking.getOrders();

      runInAction(() => {
        this.orders = orders;
      });
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : "Unable to load your orders.";
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }
}
