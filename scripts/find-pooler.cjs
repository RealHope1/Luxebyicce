// Probe Supabase pooler regions to find which one hosts this project.
// Usage: node scripts/find-pooler.cjs
const { PrismaClient } = require("@prisma/client");

const REF = "heqdgrsdlgmbjharaubn";
const PASS = encodeURIComponent("Callmenow@11");

const REGIONS = [
  "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "eu-central-2",
  "eu-north-1", "us-east-1", "us-east-2", "us-west-1", "us-west-2",
  "ca-central-1", "af-south-1", "me-south-1", "ap-south-1",
  "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2",
  "sa-east-1",
];
const PREFIXES = ["aws-0", "aws-1"];

async function tryHost(url) {
  const prisma = new PrismaClient({
    datasources: { db: { url } },
    log: [],
  });
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 9000)),
    ]);
    return "OK";
  } catch (e) {
    const msg = String(e.message || e);
    if (msg.includes("not found") || msg.includes("tenant")) return "wrong-region";
    if (msg.includes("timeout") || msg.includes("Can't reach") || msg.includes("P1001")) return "unreachable";
    if (msg.includes("password") || msg.includes("auth")) return "auth-fail";
    return msg.slice(0, 80);
  } finally {
    await prisma.$disconnect().catch(() => {});
  }
}

(async () => {
  for (const prefix of PREFIXES) {
    for (const region of REGIONS) {
      const host = `${prefix}-${region}.pooler.supabase.com`;
      const url = `postgresql://postgres.${REF}:${PASS}@${host}:6543/postgres?connect_timeout=6`;
      process.stdout.write(`${host} ... `);
      const result = await tryHost(url);
      console.log(result);
      if (result === "OK") {
        console.log(`\n>>> FOUND: ${host}`);
        process.exit(0);
      }
    }
  }
  console.log("\nNo working pooler found.");
})();
