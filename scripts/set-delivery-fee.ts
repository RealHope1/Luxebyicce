import { prisma } from "../src/lib/prisma";

async function main() {
  await prisma.setting.upsert({
    where: { key: "deliveryFeeGhs" },
    update: { value: "40" },
    create: { key: "deliveryFeeGhs", value: "40" },
  });
  await prisma.setting.upsert({
    where: { key: "freeDeliveryThresholdGhs" },
    update: { value: "" },
    create: { key: "freeDeliveryThresholdGhs", value: "" },
  });
  console.log("Delivery fee set to GH₵40 flat; free-delivery threshold disabled.");
}

main().finally(() => prisma.$disconnect());
