import crypto from "node:crypto";

export type PayosWebhookPayload = {
  orderCode?: string | number;
  amount?: number;
  data?: {
    orderCode?: string | number;
    amount?: number;
    description?: string;
  };
  signature?: string;
};

export function extractPayosOrder(payload: PayosWebhookPayload) {
  const nested = payload.data ?? {};
  return {
    orderCode: String(nested.orderCode ?? payload.orderCode ?? ""),
    amountVnd: Number(nested.amount ?? payload.amount ?? 0),
    description: nested.description
  };
}

export function verifyPayosSignature(rawBody: string, signature?: string) {
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY;

  if (!checksumKey) {
    return true;
  }

  if (!signature) {
    return false;
  }

  const digest = crypto.createHmac("sha256", checksumKey).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
}
