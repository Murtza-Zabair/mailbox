export const orderStatuses = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;

export type OrderStatusValue = (typeof orderStatuses)[number];

const transitions: Record<OrderStatusValue, readonly OrderStatusValue[]> = {
  PENDING: ["PROVISIONING"],
  PROVISIONING: ["ACTIVE", "FAILED"],
  ACTIVE: [],
  FAILED: ["PENDING"],
};

export function canTransitionOrder(from: OrderStatusValue, to: OrderStatusValue) {
  return transitions[from].includes(to);
}

