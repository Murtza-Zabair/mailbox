import { describe, expect, it } from "vitest";
import { canTransitionOrder } from "@/business-logic/orders/order-state-machine";

describe("order state machine", () => {
  it("only allows the required lifecycle transitions", () => {
    expect(canTransitionOrder("PENDING", "PROVISIONING")).toBe(true);
    expect(canTransitionOrder("PROVISIONING", "ACTIVE")).toBe(true);
    expect(canTransitionOrder("PROVISIONING", "FAILED")).toBe(true);
    expect(canTransitionOrder("FAILED", "PENDING")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransitionOrder("PENDING", "ACTIVE")).toBe(false);
    expect(canTransitionOrder("ACTIVE", "PENDING")).toBe(false);
    expect(canTransitionOrder("FAILED", "ACTIVE")).toBe(false);
  });
});
