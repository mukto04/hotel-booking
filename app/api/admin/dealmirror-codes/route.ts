import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode(prefix = "DM1"): string {
  const bytes = randomBytes(12);
  let raw = "";
  for (let i = 0; i < 12; i++) raw += CHARS[bytes[i] % CHARS.length];
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

/**
 * Owner-only endpoint: requires BOTH Admin login AND the private AUTH_SECRET key
 * so demo visitors logged into the demo admin account can NEVER access or download codes.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  const key = req.nextUrl.searchParams.get("key");
  if (!session || session.role !== "ADMIN" || !process.env.AUTH_SECRET || key !== process.env.AUTH_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const targetCount = 100;
  const existing = await db.redemptionCode.findMany({ where: { tier: 1 }, orderBy: { createdAt: "asc" } });
  const codes = new Set(existing.map((e) => e.code));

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
  }

  const all = await db.redemptionCode.findMany({ where: { tier: 1 }, orderBy: { createdAt: "asc" } });
  const csv = ["code", ...all.map((r) => r.code)].join("\n") + "\n";

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="dealmirror_tier1_100codes.csv"',
      "Cache-Control": "no-store",
    },
  });
}
