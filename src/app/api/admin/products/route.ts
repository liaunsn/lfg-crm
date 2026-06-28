import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRequest } from "@/lib/api-auth";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminRequest(request);
  if (unauthorized) {
    return unauthorized;
  }

  const products = await prisma.product.findMany({
    orderBy: { code: "asc" },
    include: { plans: true }
  });

  return NextResponse.json(products);
}
