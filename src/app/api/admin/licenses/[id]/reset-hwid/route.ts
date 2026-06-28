import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRequest } from "@/lib/api-auth";

type Params = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, { params }: Params) {
  const unauthorized = requireAdminRequest(request);
  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const license = await prisma.license.update({
    where: { id },
    data: { hwid: null }
  });

  await prisma.licenseHistory.create({
    data: {
      licenseId: id,
      action: "RESET_HWID",
      actorUserId: body.actorUserId,
      note: "HWID reset by super admin endpoint"
    }
  });

  return NextResponse.json(license);
}
