import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createOrder } from "@/lib/order";
import { normalizeProductCode } from "@/lib/license";
import { requireAdminRequest } from "@/lib/api-auth";

const schema = z.object({
  accountId: z.string().min(1),
  productCode: z.string().min(1),
  planCode: z.string().min(1),
  clientName: z.string().min(1),
  telegramId: z.string().optional(),
  agentCode: z.string().optional()
});

export async function POST(request: NextRequest) {
  const unauthorized = requireAdminRequest(request);
  if (unauthorized) {
    return unauthorized;
  }

  const input = schema.parse(await request.json());
  const order = await createOrder({
    ...input,
    productCode: normalizeProductCode(input.productCode)
  });

  return NextResponse.json(order, { status: 201 });
}
