export const USER_ROLES = {
  superAdmin: "SUPER_ADMIN",
  manager: "MANAGER",
  agent: "AGENT",
  client: "CLIENT"
} as const;

export const LICENSE_STATUS = {
  trial: "TRIAL",
  active: "ACTIVE",
  expired: "EXPIRED",
  blocked: "BLOCKED"
} as const;

export const ORDER_STATUS = {
  pending: "PENDING",
  paid: "PAID",
  needReview: "NEED_REVIEW",
  canceled: "CANCELED"
} as const;

export const PAYMENT_STATUS = {
  pending: "PENDING",
  success: "SUCCESS",
  failed: "FAILED",
  needReview: "NEED_REVIEW"
} as const;
