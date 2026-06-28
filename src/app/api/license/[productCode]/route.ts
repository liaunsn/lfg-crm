import { NextRequest, NextResponse } from "next/server";
import { checkLicense, LICENSE_RESPONSES, normalizeProductCode } from "@/lib/license";

type Params = {
  params: Promise<{
    productCode: string;
  }>;
};

export async function GET(request: NextRequest, { params }: Params) {
  const searchParams = request.nextUrl.searchParams;
  const accountId = searchParams.get("id")?.trim();
  const hwid = searchParams.get("hwid")?.trim();
  const version = searchParams.get("v")?.trim() || undefined;
  const { productCode } = await params;

  if (!accountId || !hwid) {
    return plain(LICENSE_RESPONSES.denied);
  }

  const response = await checkLicense({
    accountId,
    hwid,
    version,
    productCode: normalizeProductCode(productCode)
  });

  return plain(response);
}

function plain(body: string) {
  return new NextResponse(body, {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
