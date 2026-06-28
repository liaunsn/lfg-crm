"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LICENSE_STATUS, ORDER_STATUS } from "@/lib/constants";

const MONEY_DEFAULT = 0;

export async function createProduct(formData: FormData) {
  await requireAdmin();
  const code = normalizeCode(required(formData, "code"));
  const name = required(formData, "name");
  const latestVersion = optional(formData, "latestVersion");

  await prisma.product.create({
    data: {
      code,
      name,
      latestVersion,
      isActive: checkbox(formData, "isActive")
    }
  });

  revalidatePath("/products");
  revalidatePath("/");
}

export async function updateProduct(formData: FormData) {
  await requireAdmin();
  const id = required(formData, "id");

  await prisma.product.update({
    where: { id },
    data: {
      name: required(formData, "name"),
      latestVersion: optional(formData, "latestVersion"),
      isActive: checkbox(formData, "isActive")
    }
  });

  revalidatePath("/products");
  revalidatePath("/");
}

export async function createPricePlan(formData: FormData) {
  await requireAdmin();
  const productId = required(formData, "productId");
  const isLifetime = checkbox(formData, "isLifetime");

  await prisma.pricePlan.create({
    data: {
      productId,
      code: normalizeCode(required(formData, "code")),
      name: required(formData, "name"),
      durationDays: isLifetime ? null : intValue(formData, "durationDays"),
      priceVnd: moneyValue(formData, "priceVnd"),
      isTrial: checkbox(formData, "isTrial"),
      isLifetime,
      isActive: checkbox(formData, "isActive")
    }
  });

  revalidatePath("/products");
}

export async function updatePricePlan(formData: FormData) {
  await requireAdmin();
  const id = required(formData, "id");
  const isLifetime = checkbox(formData, "isLifetime");

  await prisma.pricePlan.update({
    where: { id },
    data: {
      name: required(formData, "name"),
      durationDays: isLifetime ? null : intValue(formData, "durationDays"),
      priceVnd: moneyValue(formData, "priceVnd"),
      isTrial: checkbox(formData, "isTrial"),
      isLifetime,
      isActive: checkbox(formData, "isActive")
    }
  });

  revalidatePath("/products");
}

export async function createAgent(formData: FormData) {
  await requireAdmin();
  const email = optional(formData, "email");
  const telegramId = optional(formData, "telegramId");
  const code = normalizeCode(required(formData, "code"));

  const user = await prisma.user.create({
    data: {
      name: required(formData, "name"),
      email,
      telegramId,
      role: "AGENT",
      status: "ACTIVE"
    }
  });

  await prisma.agent.create({
    data: {
      userId: user.id,
      code,
      mode: required(formData, "mode"),
      discountPercent: decimalValue(formData, "discountPercent"),
      commissionPercent: decimalValue(formData, "commissionPercent"),
      status: "ACTIVE"
    }
  });

  revalidatePath("/agents");
  revalidatePath("/");
}

export async function updateAgent(formData: FormData) {
  await requireAdmin();
  const id = required(formData, "id");
  const userId = required(formData, "userId");
  const email = optional(formData, "email");
  const telegramId = optional(formData, "telegramId");

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        name: required(formData, "name"),
        email,
        telegramId,
        status: required(formData, "status")
      }
    }),
    prisma.agent.update({
      where: { id },
      data: {
        mode: required(formData, "mode"),
        discountPercent: decimalValue(formData, "discountPercent"),
        commissionPercent: decimalValue(formData, "commissionPercent"),
        status: required(formData, "status")
      }
    })
  ]);

  revalidatePath("/agents");
}

export async function createClient(formData: FormData) {
  await requireAdmin();

  await prisma.client.create({
    data: {
      name: required(formData, "name"),
      telegramId: optional(formData, "telegramId"),
      agentId: optional(formData, "agentId")
    }
  });

  revalidatePath("/clients");
  revalidatePath("/");
}

export async function updateClient(formData: FormData) {
  await requireAdmin();

  await prisma.client.update({
    where: { id: required(formData, "id") },
    data: {
      name: required(formData, "name"),
      telegramId: optional(formData, "telegramId"),
      agentId: optional(formData, "agentId")
    }
  });

  revalidatePath("/clients");
  revalidatePath("/licenses");
}

export async function manualCreateOrRenewLicense(formData: FormData) {
  await requireAdmin();
  const accountId = required(formData, "accountId");
  const clientId = required(formData, "clientId");
  const planId = required(formData, "planId");
  const hwid = optional(formData, "hwid");
  const note = optional(formData, "note");

  const plan = await prisma.pricePlan.findUniqueOrThrow({
    where: { id: planId },
    include: { product: true }
  });
  const productCode = plan.product.code;

  const currentLicense = await prisma.license.findUnique({
    where: {
      accountId_productCode: {
        accountId,
        productCode
      }
    }
  });

  const baseDate =
    currentLicense && currentLicense.expiryDate > new Date()
      ? currentLicense.expiryDate
      : new Date();
  const expiryDate = plan.isLifetime
    ? new Date("2099-12-31T23:59:59.000Z")
    : addDays(baseDate, plan.durationDays ?? 0);
  const status = plan.isTrial ? LICENSE_STATUS.trial : LICENSE_STATUS.active;

  const license = await prisma.license.upsert({
    where: {
      accountId_productCode: {
        accountId,
        productCode
      }
    },
    update: {
      clientId,
      hwid: hwid ?? currentLicense?.hwid ?? null,
      status,
      expiryDate
    },
    create: {
      accountId,
      productCode,
      clientId,
      hwid,
      status,
      expiryDate
    }
  });

  await prisma.licenseHistory.create({
    data: {
      licenseId: license.id,
      action: currentLicense ? "MANUAL_RENEW" : "MANUAL_CREATE",
      beforeJson: currentLicense ? JSON.stringify(currentLicense) : null,
      afterJson: JSON.stringify({
        accountId,
        productCode,
        planCode: plan.code,
        expiryDate,
        status
      }),
      note
    }
  });

  revalidatePath("/licenses");
  revalidatePath("/");
}

export async function updateLicenseStatus(formData: FormData) {
  await requireAdmin();
  const id = required(formData, "id");
  const status = required(formData, "status");
  const before = await prisma.license.findUniqueOrThrow({ where: { id } });
  const after = await prisma.license.update({
    where: { id },
    data: { status }
  });

  await prisma.licenseHistory.create({
    data: {
      licenseId: id,
      action: "STATUS_UPDATE",
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(after)
    }
  });

  revalidatePath("/licenses");
  revalidatePath("/");
}

export async function resetLicenseHwid(formData: FormData) {
  await requireAdmin();
  const id = required(formData, "id");
  const before = await prisma.license.findUniqueOrThrow({ where: { id } });
  const after = await prisma.license.update({
    where: { id },
    data: { hwid: null }
  });

  await prisma.licenseHistory.create({
    data: {
      licenseId: id,
      action: "RESET_HWID",
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(after),
      note: "Reset from admin dashboard"
    }
  });

  revalidatePath("/licenses");
}

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();

  await prisma.order.update({
    where: { id: required(formData, "id") },
    data: {
      status: required(formData, "status") || ORDER_STATUS.needReview
    }
  });

  revalidatePath("/orders");
  revalidatePath("/");
}

export async function createManualOrder(formData: FormData) {
  await requireAdmin();
  const accountId = required(formData, "accountId");
  const clientId = optional(formData, "clientId");
  const planId = required(formData, "planId");
  const plan = await prisma.pricePlan.findUniqueOrThrow({
    where: { id: planId },
    include: { product: true }
  });

  await prisma.order.create({
    data: {
      orderCode: `MANUAL-${Date.now()}`,
      clientId,
      productCode: plan.product.code,
      planId: plan.id,
      accountId,
      amountVnd: plan.priceVnd,
      status: ORDER_STATUS.pending,
      paymentNote: `LFG-MANUAL-${Date.now()}`
    }
  });

  revalidatePath("/orders");
  revalidatePath("/");
}

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  if (!value) {
    throw new Error(`${key} is required.`);
  }

  return value;
}

function optional(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value || null;
}

function checkbox(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function intValue(formData: FormData, key: string) {
  const value = Number(formData.get(key) ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function moneyValue(formData: FormData, key: string) {
  const value = intValue(formData, key);
  return value > 0 ? value : MONEY_DEFAULT;
}

function decimalValue(formData: FormData, key: string) {
  const value = Number(formData.get(key) ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function normalizeCode(value: string) {
  return value.trim().toUpperCase().replaceAll("-", "_").replaceAll(" ", "_");
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
