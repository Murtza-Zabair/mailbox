import { makeAutoObservable, runInAction } from "mobx";
import { AdminNetworking, type AdminOrder, type AdminUser } from "@/networking/admin/admin-networking";
import type { OrderStatus } from "@/networking/orders/order-networking";

export class AdminDashboardViewModel {
  orders: AdminOrder[] = [];
  users: AdminUser[] = [];
  status: OrderStatus | "ALL" = "ALL";
  provider: "GOOGLE" | "MICROSOFT" | "ALL" = "ALL";
  page = 1;
  totalPages = 1;
  totalOrders = 0;
  isLoadingOrders = true;
  isLoadingUsers = true;
  isRetryingOrderId = "";
  ordersError = "";
  usersError = "";

  constructor(private readonly adminNetworking = new AdminNetworking()) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  setStatus(status: OrderStatus | "ALL") {
    this.status = status;
    this.page = 1;
    void this.loadOrders();
  }

  setProvider(provider: "GOOGLE" | "MICROSOFT" | "ALL") {
    this.provider = provider;
    this.page = 1;
    void this.loadOrders();
  }

  setPage(page: number) {
    this.page = page;
    void this.loadOrders();
  }

  async loadOrders() {
    this.isLoadingOrders = true;
    this.ordersError = "";

    try {
      const result = await this.adminNetworking.getOrders({ status: this.status, provider: this.provider, page: this.page });

      runInAction(() => {
        this.orders = result.orders;
        this.totalPages = result.pagination.totalPages || 1;
        this.totalOrders = result.pagination.total;
      });
    } catch (error) {
      runInAction(() => {
        this.ordersError = error instanceof Error ? error.message : "Unable to load orders.";
      });
    } finally {
      runInAction(() => {
        this.isLoadingOrders = false;
      });
    }
  }

  async loadUsers() {
    this.isLoadingUsers = true;
    this.usersError = "";

    try {
      const users = await this.adminNetworking.getUsers();

      runInAction(() => {
        this.users = users;
      });
    } catch (error) {
      runInAction(() => {
        this.usersError = error instanceof Error ? error.message : "Unable to load users.";
      });
    } finally {
      runInAction(() => {
        this.isLoadingUsers = false;
      });
    }
  }

  async retryOrder(orderId: string) {
    this.isRetryingOrderId = orderId;

    try {
      await this.adminNetworking.retryOrder(orderId);
      await this.loadOrders();
    } catch (error) {
      runInAction(() => {
        this.ordersError = error instanceof Error ? error.message : "Unable to retry this order.";
      });
    } finally {
      runInAction(() => {
        this.isRetryingOrderId = "";
      });
    }
  }
}
