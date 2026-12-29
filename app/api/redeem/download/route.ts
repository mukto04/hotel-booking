import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";

const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Missing download token" }, { status: 401 });

  let payload: { code?: string; email?: string };
  try {
    const res = await jwtVerify(token, secret());
    payload = res.payload as { code?: string; email?: string };
  } catch {
    return NextResponse.json({ error: "Download link expired or invalid. Please re-verify your code on /redeem." }, { status: 401 });
  }

  if (!payload.code || !payload.email) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const record = await db.redemptionCode.findUnique({ where: { code: payload.code } });
  if (!record || !record.isRedeemed || record.redeemedByEmail?.toLowerCase() !== payload.email.toLowerCase()) {
    return NextResponse.json({ error: "License not verified" }, { status: 403 });
  }

  const zipPath = path.join(process.cwd(), "private", "vellora-hotel-booking-v1.0.zip");
  try {
    const file = await readFile(zipPath);
    return new NextResponse(file, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="vellora-hotel-booking-v1.0.zip"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Source package not found on server. Please contact support." }, { status: 500 });
  }
}
