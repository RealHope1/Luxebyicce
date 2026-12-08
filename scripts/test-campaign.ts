import { prisma } from "../src/lib/prisma";
import { createCampaign } from "../src/services/campaign";
import { getAdProducts, generateAdCopy } from "../src/services/ads";

async function main() {
  const products = await getAdProducts({ promoOnly: true });
  console.log(`Promo products available: ${products.length}`);
  for (const p of products.slice(0, 3)) {
    console.log(`- ${p.name} | ${p.price}${p.compareAtPrice ? ` was ${p.compareAtPrice}` : ""} | -${p.discountPct}% | img=${p.imageUrl ? "yes" : "NO"}`);
    console.log(generateAdCopy(p, 1, "Luxebyicce").split("\n").slice(0, 4).join("\n"));
  }

  const campaign = await createCampaign({
    name: "SMOKE TEST — delete me",
    intro: "Test intro",
    filter: { promoOnly: true },
  });
  console.log(`\nCreated draft campaign ${campaign.id} with ${campaign.products.length} products, status=${campaign.status}`);

  await prisma.campaignMessage.deleteMany({ where: { campaignId: campaign.id } });
  await prisma.campaignProduct.deleteMany({ where: { campaignId: campaign.id } });
  await prisma.adCampaign.delete({ where: { id: campaign.id } });
  console.log("Cleaned up test campaign.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
