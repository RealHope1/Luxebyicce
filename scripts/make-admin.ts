import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const oldProfile = await prisma.profile.findUnique({
    where: { phone: "233200000000" },
    include: { roles: true },
  });
  const newProfile = await prisma.profile.findUnique({ where: { phone: "233247559387" } });

  if (!newProfile) {
    console.log("No profile found for 233247559387");
    return;
  }
  if (oldProfile) {
    for (const r of oldProfile.roles) {
      await prisma.profileRole.upsert({
        where: { profileId_role: { profileId: newProfile.id, role: r.role } },
        create: { profileId: newProfile.id, role: r.role },
        update: {},
      });
    }
    console.log(`Moved ${oldProfile.roles.length} role(s) to ${newProfile.phone}`);
  }
  const check = await prisma.profileRole.findMany({ where: { profileId: newProfile.id } });
  console.log("Roles now:", check.map((r) => r.role).join(", "));
}

main().finally(() => prisma.$disconnect());
