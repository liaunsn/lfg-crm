import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  { code: "NIGHTFURY", name: "NightFuryxAI" },
  { code: "LFG_REBATE", name: "LFG Rebate" },
  { code: "RAINBOW", name: "Rainbow" }
];

const plans = [
  { code: "TRIAL", name: "Trial", durationDays: 7, priceVnd: 0, isTrial: true },
  { code: "1M", name: "1 month", durationDays: 30, priceVnd: 0 },
  { code: "3M", name: "3 months", durationDays: 90, priceVnd: 0 },
  { code: "6M", name: "6 months", durationDays: 180, priceVnd: 0 },
  { code: "12M", name: "12 months", durationDays: 365, priceVnd: 0 },
  { code: "LIFETIME", name: "Lifetime", durationDays: null, priceVnd: 0, isLifetime: true }
];

async function main() {
  await prisma.user.upsert({
    where: { email: "admin@lfg.local" },
    update: {},
    create: {
      name: "LFG Super Admin",
      email: "admin@lfg.local",
      role: "SUPER_ADMIN"
    }
  });

  for (const product of products) {
    await prisma.product.upsert({
      where: { code: product.code },
      update: product,
      create: product
    });

    const savedProduct = await prisma.product.findUniqueOrThrow({
      where: { code: product.code }
    });

    for (const plan of plans) {
      await prisma.pricePlan.upsert({
        where: {
          productId_code: {
            productId: savedProduct.id,
            code: plan.code
          }
        },
        update: plan,
        create: {
          ...plan,
          productId: savedProduct.id
        }
      });
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
