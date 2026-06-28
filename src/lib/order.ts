import { prisma } from "@/lib/db";
import { LICENSE_STATUS, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/constants";

type CreateOrderInput = {
  accountId: string;
  productCode: string;
  planCode: string;
  clientName: string;
  telegramId?: string;
  agentCode?: string;
};

export async function createOrder(input: CreateOrderInput) {
  const product = await prisma.product.findUniqueOrThrow({
    where: { code: input.productCode },
    include: { plans: true }
  });
  const plan = product.plans.find((item) => item.code === input.planCode && item.isActive);

  if (!plan) {
    throw new Error("PRICE_PLAN_NOT_FOUND");
  }

  const agent = input.agentCode
    ? await prisma.agent.findUnique({ where: { code: input.agentCode } })
    : null;

  const client = await prisma.client.upsert({
    where: input.telegramId
      ? { telegramId: input.telegramId }
      : { id: `manual-${input.productCode}-${input.accountId}` },
    update: {
      name: input.clientName,
      agentId: agent?.id
    },
    create: {
      name: input.clientName,
      telegramId: input.telegramId,
      agentId: agent?.id
    }
  });

  const orderCode = makeOrderCode(input.productCode);
  const paymentNote = `LFG-${orderCode}`;

  return prisma.order.create({
    data: {
      orderCode,
      clientId: client.id,
      agentId: agent?.id,
      productCode: product.code,
      planId: plan.id,
      accountId: input.accountId,
      amountVnd: plan.priceVnd,
      paymentNote,
      status: ORDER_STATUS.pending
    },
    include: {
      plan: true,
      client: true
    }
  });
}

export async function markOrderPaid(orderCode: string, amountVnd: number, rawWebhook?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderCode },
      include: {
        plan: true,
        client: true
      }
    });

    if (!order) {
      await tx.paymentTransaction.create({
        data: {
          provider: "PAYOS",
          amountVnd,
          status: PAYMENT_STATUS.needReview,
          rawWebhook
        }
      });
      throw new Error("ORDER_NOT_FOUND");
    }

    const isExactAmount = order.amountVnd === amountVnd;
    await tx.paymentTransaction.create({
      data: {
        orderId: order.id,
        provider: "PAYOS",
        amountVnd,
        status: isExactAmount ? PAYMENT_STATUS.success : PAYMENT_STATUS.needReview,
        rawWebhook
      }
    });

    if (!isExactAmount) {
      return tx.order.update({
        where: { id: order.id },
        data: { status: ORDER_STATUS.needReview }
      });
    }

    const currentLicense = await tx.license.findUnique({
      where: {
        accountId_productCode: {
          accountId: order.accountId,
          productCode: order.productCode
        }
      }
    });

    const baseDate =
      currentLicense && currentLicense.expiryDate > new Date()
        ? currentLicense.expiryDate
        : new Date();
    const nextExpiryDate = order.plan.isLifetime
      ? new Date("2099-12-31T23:59:59.000Z")
      : addDays(baseDate, order.plan.durationDays ?? 0);

    const license = await tx.license.upsert({
      where: {
        accountId_productCode: {
          accountId: order.accountId,
          productCode: order.productCode
        }
      },
      update: {
        clientId: order.clientId ?? undefined,
        status: LICENSE_STATUS.active,
        expiryDate: nextExpiryDate
      },
      create: {
        accountId: order.accountId,
        productCode: order.productCode,
        clientId: order.clientId ?? order.client!.id,
        status: LICENSE_STATUS.active,
        expiryDate: nextExpiryDate
      }
    });

    await tx.licenseHistory.create({
      data: {
        licenseId: license.id,
        action: "PAYMENT_RENEWAL",
        note: `Order ${order.orderCode} paid`
      }
    });

    if (order.agentId) {
      const agent = await tx.agent.findUnique({ where: { id: order.agentId } });
      const commissionPercent = Number(agent?.commissionPercent ?? 0);
      const commission = Math.floor((order.amountVnd * commissionPercent) / 100);

      if (commission > 0) {
        await tx.commissionTransaction.create({
          data: {
            agentId: order.agentId,
            orderId: order.id,
            type: "CREDIT",
            amountVnd: commission,
            note: `Commission for order ${order.orderCode}`
          }
        });
      }
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: ORDER_STATUS.paid,
        paidAt: new Date(),
        licenseId: license.id
      }
    });
  });
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function makeOrderCode(productCode: string) {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${productCode}-${Date.now()}-${random}`;
}
