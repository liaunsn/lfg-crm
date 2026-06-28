import { NextRequest, NextResponse } from "next/server";
import { extractPayosOrder, verifyPayosSignature, type PayosWebhookPayload } from "@/lib/payos";
import { markOrderPaid } from "@/lib/order";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-payos-signature") ?? undefined;

  if (!verifyPayosSignature(rawBody, signature)) {
    return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as PayosWebhookPayload;
  const { orderCode, amountVnd } = extractPayosOrder(payload);

  if (!orderCode || !amountVnd) {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  await markOrderPaid(orderCode, amountVnd, rawBody);
  return NextResponse.json({ ok: true });
}
