import { prisma } from "@/lib/db";
import { LICENSE_STATUS } from "@/lib/constants";

export const LICENSE_RESPONSES = {
  ok: "AUTH_OK",
  expired: "AUTH_EXPIRED",
  blocked: "AUTH_BLOCKED",
  deniedMachine: "AUTH_DENIED_MACHINE",
  updateRequired: "UPDATE_REQUIRED",
  denied: "AUTH_DENIED"
} as const;

type CheckLicenseInput = {
  accountId: string;
  hwid: string;
  version?: string;
  productCode: string;
};

export async function checkLicense(input: CheckLicenseInput) {
  const product = await prisma.product.findUnique({
    where: { code: input.productCode }
  });

  if (!product || !product.isActive) {
    return LICENSE_RESPONSES.denied;
  }

  if (
    product.latestVersion &&
    input.version &&
    input.version.trim() !== product.latestVersion.trim()
  ) {
    return LICENSE_RESPONSES.updateRequired;
  }

  const license = await prisma.license.findUnique({
    where: {
      accountId_productCode: {
        accountId: input.accountId,
        productCode: input.productCode
      }
    }
  });

  if (!license) {
    return LICENSE_RESPONSES.denied;
  }

  if (license.status === LICENSE_STATUS.blocked) {
    return LICENSE_RESPONSES.blocked;
  }

  const now = new Date();
  if (license.status === LICENSE_STATUS.expired || license.expiryDate <= now) {
    if (license.status !== LICENSE_STATUS.expired) {
      await prisma.license.update({
        where: { id: license.id },
        data: { status: LICENSE_STATUS.expired }
      });
    }

    return LICENSE_RESPONSES.expired;
  }

  if (!license.hwid) {
    await prisma.license.update({
      where: { id: license.id },
      data: { hwid: input.hwid }
    });
    return LICENSE_RESPONSES.ok;
  }

  if (license.hwid !== input.hwid) {
    return LICENSE_RESPONSES.deniedMachine;
  }

  return LICENSE_RESPONSES.ok;
}

export function normalizeProductCode(productCode: string) {
  return productCode.trim().toUpperCase().replaceAll("-", "_");
}
