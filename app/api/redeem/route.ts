import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { mailLayout, sendMail } from "@/lib/mail";

const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

// Simple in-memory IP rate limit for failed attempts (max 5 per 15 min)
const attempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < 5;
}

function recordFailure(ip: string) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Please wait 15 minutes or contact support on WhatsApp." },
      { status: 429 },
    );
  }

  let body: { code?: string; name?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const code = String(body.code ?? "").trim().toUpperCase();
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();

  if (!code || code.length < 8) {
    return NextResponse.json({ error: "Please enter a valid DealMirror purchase code." }, { status: 400 });
  }
  if (name.length < 2) {
    return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const existing = await db.redemptionCode.findUnique({ where: { code } });
  if (!existing) {
    recordFailure(ip);
    return NextResponse.json({ error: "Invalid purchase code. Please double-check your DealMirror code." }, { status: 404 });
  }

  // Allow the original buyer to re-download using the exact same code + email
  if (existing.isRedeemed) {
    if (existing.redeemedByEmail?.toLowerCase() === email) {
      const token = await new SignJWT({ code: existing.code, email })
        .setProtectedHeader({ alg: "HS256" })
        .setExpirationTime("24h")
        .sign(secret());
      return NextResponse.json({
        ok: true,
        reDownload: true,
        planName: existing.planName,
        code: existing.code,
        downloadUrl: `/api/redeem/download?token=${encodeURIComponent(token)}`,
      });
    }
    recordFailure(ip);
    return NextResponse.json(
      { error: "This purchase code has already been redeemed. If this is an error, please contact WhatsApp support." },
      { status: 409 },
    );
  }

  // Atomic single-use redemption
  const updated = await db.redemptionCode.updateMany({
    where: { id: existing.id, isRedeemed: false },
    data: { isRedeemed: true, redeemedAt: new Date(), redeemedByName: name, redeemedByEmail: email },
  });

  if (updated.count === 0) {
    return NextResponse.json({ error: "This purchase code was just redeemed." }, { status: 409 });
  }

  const token = await new SignJWT({ code: existing.code, email })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("24h")
    .sign(secret());

  // Send confirmation email if email delivery is configured
  const s = await getSettings();
  await sendMail(
    email,
    `Your Vellora Hotel Booking License & Source Code · ${existing.code}`,
    mailLayout(
      "License Activated",
      `<p style="margin-top:0">Hi <b>${name}</b>,</p>
       <p>Thank you for purchasing <b>${existing.planName}</b> via DealMirror!</p>
       <p><b>License Code:</b> <code>${existing.code}</code><br/><b>Licensed To:</b> ${email}</p>
       <p>You can re-download your source code anytime by visiting our <b>/redeem</b> page with your license code and this email address.</p>`,
      s.hotelName,
      { primary: s.primaryColor, accent: s.accentColor },
    ),
  );

  return NextResponse.json({
    ok: true,
    planName: existing.planName,
    code: existing.code,
    downloadUrl: `/api/redeem/download?token=${encodeURIComponent(token)}`,
  });
}
