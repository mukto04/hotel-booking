import { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const db = new PrismaClient();
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // typo-resistant (no 0/O/1/I)

function makeCode(prefix = "DM1"): string {
  const bytes = randomBytes(12);
  let raw = "";
  for (let i = 0; i < 12; i++) raw += CHARS[bytes[i] % CHARS.length];
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

async function main() {
  const targetCount = 100;
  const existing = await db.redemptionCode.findMany({ where: { tier: 1 }, orderBy: { createdAt: "asc" } });
  const codes = new Set(existing.map((e) => e.code));
  const created: string[] = [];

  while (codes.size < targetCount) {
    const c = makeCode("DM1");
    if (codes.has(c)) continue;
    codes.add(c);
    await db.redemptionCode.create({
      data: {
        code: c,
        tier: 1,
        planName: "DealMirror Tier 1 — Single Hotel License",
        priceUsd: 39,
        source: "DealMirror",
      },
    });
    created.push(c);
  }

  const all = await db.redemptionCode.findMany({ where: { tier: 1 }, orderBy: { createdAt: "asc" } });
  const outDir = path.join(process.cwd(), "dealmirror-codes");
  mkdirSync(outDir, { recursive: true });

  // Clean 1-column CSV for DealMirror upload
  writeFileSync(path.join(outDir, "dealmirror_tier1_100codes.csv"), ["code", ...all.map((r) => r.code)].join("\n") + "\n");

  // Master CSV for internal tracking
  writeFileSync(
    path.join(outDir, "dealmirror_tier1_master.csv"),
    ["code,tier,planName,priceUsd,isRedeemed", ...all.map((r) => `${r.code},${r.tier},"${r.planName}",${r.priceUsd},${r.isRedeemed}`)].join("\n") + "\n",
  );

  console.log(`Done! Created ${created.length} new codes. Total Tier 1 codes in DB: ${all.length}`);
  console.log(`Exported CSV to: ${path.join(outDir, "dealmirror_tier1_100codes.csv")}`);
}

main().finally(() => db.$disconnect());
