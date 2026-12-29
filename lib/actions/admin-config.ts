"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { blockInDemo, DEMO_MSG, isDemoMode } from "@/lib/demo";
import { slugify, parseList } from "@/lib/format";
import { encryptJson, decryptJson } from "@/lib/crypto";
import { GATEWAYS } from "@/lib/payments/gateways";
import { mailLayout, sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string, d = 0) => {
  const v = Number(str(fd, k));
  return Number.isFinite(v) && str(fd, k) !== "" ? v : d;
};
const bool = (fd: FormData, k: string) => ["on", "true", "1"].includes(str(fd, k));
const optional = (fd: FormData, k: string) => str(fd, k) || null;

/** Redirect to the page given in hidden `_back` (admin only) with query params. */
function back(fd: FormData, fallback: string, params: Record<string, string>): never {
  let path = str(fd, "_back") || fallback;
  if (!path.startsWith("/admin")) path = fallback;
  const [base, qs] = path.split("?");
  const q = new URLSearchParams(qs || "");
  q.delete("saved");
  q.delete("error");
  for (const [k, v] of Object.entries(params)) q.set(k, v);
  redirect(`${base}?${q.toString()}`);
}

/* --------------------------------- Rooms --------------------------------- */
export async function saveRoomTypeAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const fallback = id ? `/admin/rooms/${id}` : "/admin/rooms/new";
  if (!name) back(fd, fallback, { error: "Room name is required." });
  const price = num(fd, "price", -1);
  if (price < 0) back(fd, fallback, { error: "Enter a valid price." });
  const amenitiesRaw = str(fd, "amenities");
  const amenities = amenitiesRaw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  let images: string[] = [];
  try {
    images = parseList(str(fd, "images")).filter((x) => typeof x === "string");
  } catch {}

  let slug = slugify(str(fd, "slug") || name) || "room";
  const base = slug;
  for (let i = 2; ; i++) {
    const clash = await db.roomType.findUnique({ where: { slug } });
    if (!clash || clash.id === id) break;
    slug = `${base}-${i}`;
  }

  const data = {
    name,
    slug,
    category: str(fd, "category") || "Standard",
    description: str(fd, "description"),
    price,
    size: Math.max(1, Math.round(num(fd, "size", 30))),
    maxGuests: Math.max(1, Math.round(num(fd, "maxGuests", 2))),
    bed: str(fd, "bed") || "1 Queen bed",
    view: str(fd, "view"),
    tag: optional(fd, "tag"),
    amenities: JSON.stringify(amenities),
    images: JSON.stringify(images),
    isActive: bool(fd, "isActive"),
    sortOrder: Math.round(num(fd, "sortOrder", 0)),
  };
  let rid = id;
  if (id) await db.roomType.update({ where: { id }, data });
  else rid = (await db.roomType.create({ data })).id;
  revalidatePath("/", "layout");
  redirect(`/admin/rooms/${rid}?saved=1`);
}

export async function deleteRoomTypeAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const count = await db.booking.count({ where: { roomTypeId: id } });
  if (count > 0) {
    await db.roomType.update({ where: { id }, data: { isActive: false } });
    revalidatePath("/", "layout");
    redirect(`/admin/rooms?saved=${encodeURIComponent("Room type has bookings, so it was deactivated instead of deleted.")}`);
  }
  await db.roomType.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/admin/rooms?saved=Room type deleted.");
}

export async function addUnitAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const roomTypeId = str(fd, "roomTypeId");
  const floor = str(fd, "floor") || "1";
  const raw = str(fd, "number");
  const fallback = `/admin/rooms/${roomTypeId}`;
  if (!raw) back(fd, fallback, { error: "Enter a room number or a range like 101-110." });
  let numbers: string[] = [raw];
  const m = raw.match(/^(\d+)\s*-\s*(\d+)$/);
  if (m) {
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    if (b < a || b - a > 200) back(fd, fallback, { error: "Invalid range (max 200 rooms at once)." });
    const width = m[1].length;
    numbers = [];
    for (let n = a; n <= b; n++) numbers.push(String(n).padStart(width, "0"));
  }
  const existing = await db.roomUnit.findMany({ where: { number: { in: numbers } }, select: { number: true } });
  const taken = new Set(existing.map((e) => e.number));
  const fresh = numbers.filter((n) => !taken.has(n));
  if (fresh.length) await db.roomUnit.createMany({ data: fresh.map((number) => ({ number, floor, roomTypeId })) });
  revalidatePath("/admin/rooms", "layout");
  revalidatePath("/", "layout");
  if (taken.size)
    back(fd, fallback, { error: `Added ${fresh.length}. Already existing: ${[...taken].join(", ")}` });
  back(fd, fallback, { saved: `Added ${fresh.length} unit(s).` });
}

export async function updateUnitAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const unitId = str(fd, "unitId");
  const status = str(fd, "status");
  if (!["AVAILABLE", "CLEANING", "MAINTENANCE"].includes(status)) back(fd, "/admin/rooms", { error: "Invalid status." });
  const u = await db.roomUnit.update({ where: { id: unitId }, data: { status, floor: str(fd, "floor") || "1" } });
  revalidatePath("/admin", "layout");
  back(fd, `/admin/rooms/${u.roomTypeId}`, { saved: "Unit updated." });
}

export async function deleteUnitAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const unitId = str(fd, "unitId");
  const unit = await db.roomUnit.findUnique({ where: { id: unitId } });
  if (!unit) back(fd, "/admin/rooms", { error: "Unit not found." });
  const fallback = `/admin/rooms/${unit.roomTypeId}`;
  const startOfToday = new Date(new Date().toISOString().slice(0, 10));
  const blocking = await db.booking.count({
    where: {
      roomUnitId: unitId,
      status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
      checkOut: { gt: startOfToday },
    },
  });
  if (blocking > 0) back(fd, fallback, { error: `Room ${unit.number} has ${blocking} upcoming/active booking(s) and cannot be deleted.` });
  await db.roomUnit.delete({ where: { id: unitId } }).catch(async () => {
    // historic bookings reference it: detach them first
    await db.booking.updateMany({ where: { roomUnitId: unitId }, data: { roomUnitId: null } });
    await db.roomUnit.delete({ where: { id: unitId } });
  });
  revalidatePath("/admin", "layout");
  back(fd, fallback, { saved: `Room ${unit.number} deleted.` });
}

/* -------------------------------- Policies ------------------------------- */
export async function savePolicyAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const label = str(fd, "label");
  const minHours = Math.round(num(fd, "minHours", -1));
  const refundPercent = Math.round(num(fd, "refundPercent", -1));
  if (!label) back(fd, "/admin/policies", { error: "Label is required." });
  if (minHours < 0) back(fd, "/admin/policies", { error: "Hours must be 0 or more." });
  if (refundPercent < 0 || refundPercent > 100) back(fd, "/admin/policies", { error: "Refund must be between 0 and 100." });
  const data = { label, minHours, refundPercent, isActive: id ? bool(fd, "isActive") : fd.has("isActive") ? bool(fd, "isActive") : true };
  if (id) await db.policy.update({ where: { id }, data });
  else await db.policy.create({ data });
  revalidatePath("/", "layout");
  back(fd, "/admin/policies", { saved: "Policy saved." });
}

export async function deletePolicyAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  await db.policy.delete({ where: { id: str(fd, "id") } }).catch(() => {});
  revalidatePath("/", "layout");
  back(fd, "/admin/policies", { saved: "Policy deleted." });
}

export async function togglePolicyAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const p = await db.policy.findUnique({ where: { id } });
  if (p) await db.policy.update({ where: { id }, data: { isActive: !p.isActive } });
  revalidatePath("/", "layout");
  back(fd, "/admin/policies", { saved: "Policy updated." });
}

/* -------------------------------- Gateways ------------------------------- */
export async function saveGatewayAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const def = GATEWAYS.find((g) => g.id === id);
  if (!def) back(fd, "/admin/gateways", { error: "Unknown gateway." });
  const existing = await db.gateway.findUnique({ where: { id } });
  const creds = decryptJson(existing?.credentials || "");
  for (const f of def.fields) {
    const v = String(fd.get(`cred_${f.key}`) ?? "");
    if (f.secret) {
      if (v.trim() !== "") creds[f.key] = v.trim();
    } else {
      creds[f.key] = f.textarea ? v.trim() : v.trim();
    }
  }
  const isEnabled = bool(fd, "isEnabled");
  const isSandbox = str(fd, "mode") ? str(fd, "mode") !== "live" : bool(fd, "isSandbox");
  if (isEnabled && def.online && !isSandbox) {
    const missing = def.fields.filter((f) => !(creds[f.key] || "").trim()).map((f) => f.label);
    if (missing.length) back(fd, "/admin/gateways", { error: `${def.name}: LIVE mode needs all keys. Missing: ${missing.join(", ")}` });
  }
  const feePercent = Math.max(0, num(fd, "feePercent", 0));
  const feeFixed = Math.max(0, num(fd, "feeFixed", 0));
  const data = { isEnabled, isSandbox, feePercent, feeFixed, credentials: encryptJson(creds) };
  await db.gateway.upsert({
    where: { id },
    update: data,
    create: { id, sortOrder: GATEWAYS.findIndex((g) => g.id === id), ...data },
  });
  revalidatePath("/", "layout");
  back(fd, "/admin/gateways", { saved: `${def.name} saved.` });
}

export async function toggleGatewayAction(id: string, isEnabled: boolean) {
  await requireAdmin();
  if (isDemoMode()) return { error: DEMO_MSG };
  const def = GATEWAYS.find((g) => g.id === id);
  if (!def) return { error: "Unknown gateway" };
  const existing = await db.gateway.findUnique({ where: { id } });
  const isSandbox = existing?.isSandbox ?? true;
  if (isEnabled && def.online && !isSandbox) {
    const creds = decryptJson(existing?.credentials || "");
    const missing = def.fields.filter((f) => !(creds[f.key] || "").trim()).map((f) => f.label);
    if (missing.length) return { error: `${def.name}: LIVE mode needs keys first (${missing.join(", ")}).` };
  }
  await db.gateway.upsert({
    where: { id },
    update: { isEnabled },
    create: { id, sortOrder: GATEWAYS.findIndex((g) => g.id === id), isEnabled, isSandbox },
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin/gateways");
  return { ok: true };
}

/* --------------------------------- Coupons -------------------------------- */
export async function saveCouponAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const code = str(fd, "code").toUpperCase().replace(/\s+/g, "");
  const type = str(fd, "type") === "FLAT" ? "FLAT" : "PERCENT";
  const value = num(fd, "value", -1);
  if (!code) back(fd, "/admin/coupons", { error: "Coupon code is required." });
  if (value <= 0) back(fd, "/admin/coupons", { error: "Value must be greater than 0." });
  if (type === "PERCENT" && value > 100) back(fd, "/admin/coupons", { error: "Percent coupons cannot exceed 100." });
  const clash = await db.coupon.findUnique({ where: { code } });
  if (clash && clash.id !== id) back(fd, "/admin/coupons", { error: `Code ${code} already exists.` });
  const maxUsesRaw = str(fd, "maxUses");
  const exp = str(fd, "expiresAt");
  const data = {
    code,
    type,
    value,
    minAmount: Math.max(0, num(fd, "minAmount", 0)),
    maxUses: maxUsesRaw ? Math.max(1, Math.round(Number(maxUsesRaw))) : null,
    expiresAt: exp ? new Date(`${exp}T23:59:59.000Z`) : null,
    isActive: bool(fd, "isActive"),
  };
  if (id) await db.coupon.update({ where: { id }, data });
  else await db.coupon.create({ data });
  revalidatePath("/admin/coupons");
  back(fd, "/admin/coupons", { saved: "Coupon saved." });
}

export async function deleteCouponAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  await db.coupon.delete({ where: { id: str(fd, "id") } }).catch(() => {});
  revalidatePath("/admin/coupons");
  back(fd, "/admin/coupons", { saved: "Coupon deleted." });
}

/* --------------------------------- Content -------------------------------- */
export async function saveTestimonialAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const text = str(fd, "text");
  if (!name || !text) back(fd, "/admin/content", { error: "Name and testimonial text are required." });
  const data = {
    name,
    text,
    location: str(fd, "location"),
    stay: str(fd, "stay"),
    rating: Math.min(5, Math.max(1, Math.round(num(fd, "rating", 5)))),
    isActive: bool(fd, "isActive"),
  };
  if (id) await db.testimonial.update({ where: { id }, data });
  else await db.testimonial.create({ data });
  revalidatePath("/", "layout");
  back(fd, "/admin/content?tab=testimonials", { saved: "Testimonial saved." });
}

export async function deleteTestimonialAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  await db.testimonial.delete({ where: { id: str(fd, "id") } }).catch(() => {});
  revalidatePath("/", "layout");
  back(fd, "/admin/content?tab=testimonials", { saved: "Testimonial deleted." });
}

export async function saveFaqAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const question = str(fd, "question");
  const answer = str(fd, "answer");
  if (!question || !answer) back(fd, "/admin/content?tab=faq", { error: "Question and answer are required." });
  const data = { question, answer, sortOrder: Math.round(num(fd, "sortOrder", 0)), isActive: bool(fd, "isActive") };
  if (id) await db.faq.update({ where: { id }, data });
  else await db.faq.create({ data });
  revalidatePath("/", "layout");
  back(fd, "/admin/content?tab=faq", { saved: "FAQ saved." });
}

export async function deleteFaqAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  await db.faq.delete({ where: { id: str(fd, "id") } }).catch(() => {});
  revalidatePath("/", "layout");
  back(fd, "/admin/content?tab=faq", { saved: "FAQ deleted." });
}

/* -------------------------------- Messages -------------------------------- */
export async function markMessageReadAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  await db.message.update({ where: { id: str(fd, "id") }, data: { isRead: str(fd, "read") !== "false" } }).catch(() => {});
  revalidatePath("/admin", "layout");
  redirect("/admin/messages");
}

export async function deleteMessageAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  await db.message.delete({ where: { id: str(fd, "id") } }).catch(() => {});
  revalidatePath("/admin", "layout");
  redirect("/admin/messages?saved=Message deleted.");
}

/* -------------------------------- Settings -------------------------------- */
export async function saveSectionsAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const old = await getSettings();
  const text = (k: string, fallback: string) => str(fd, k) || fallback;
  const amenities = str(fd, "amenitiesList")
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const whyItems = [0, 1, 2, 3]
    .map((i) => ({ title: str(fd, `why_title_${i}`), desc: str(fd, `why_desc_${i}`) }))
    .filter((x) => x.title);
  const aboutValues = [0, 1, 2]
    .map((i) => ({ title: str(fd, `val_title_${i}`), desc: str(fd, `val_desc_${i}`) }))
    .filter((x) => x.title);

  await db.setting.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {
      heroImage: text("heroImage", old.heroImage),
      heroTitle: text("heroTitle", old.heroTitle),
      heroSubtitle: str(fd, "heroSubtitle"),
      amenitiesList: JSON.stringify(amenities.length ? amenities : ["Infinity pool", "Free Wi-Fi"]),
      whyImage: text("whyImage", old.whyImage),
      whyHeading: text("whyHeading", old.whyHeading),
      whySubheading: str(fd, "whySubheading"),
      whyItems: JSON.stringify(whyItems),
      aboutImage: text("aboutImage", old.aboutImage),
      aboutTitle: text("aboutTitle", old.aboutTitle),
      aboutText: str(fd, "aboutText"),
      aboutValues: JSON.stringify(aboutValues),
      mapEmbed: str(fd, "mapEmbed"),
    },
  });
  revalidatePath("/", "layout");
  redirect("/admin/sections?saved=Website sections updated.");
}

export async function saveSettingsAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const advance = num(fd, "advancePercent", 50);
  if (advance < 1 || advance > 100) redirect("/admin/settings?error=Advance percent must be between 1 and 100.");
  const tax = num(fd, "taxPercent", 0);
  if (tax < 0 || tax > 100) redirect("/admin/settings?error=Tax percent must be between 0 and 100.");
  const old = await getSettings();
  const mailProvider = str(fd, "mailProvider") === "smtp" ? "smtp" : "reachead";
  const portRaw = str(fd, "smtpPort");
  const pass = String(fd.get(mailProvider === "reachead" ? "reacheadApiKey" : "smtpPass") ?? "");
  const text = (k: string, fallback: string) => str(fd, k) || fallback;
  await db.setting.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {
      hotelName: text("hotelName", old.hotelName),
      tagline: str(fd, "tagline"),
      logo: optional(fd, "logo"),
      primaryColor: text("primaryColor", old.primaryColor),
      accentColor: text("accentColor", old.accentColor),
      currency: text("currency", old.currency).toUpperCase(),
      taxPercent: tax,
      advancePercent: advance,
      checkInTime: text("checkInTime", old.checkInTime),
      checkOutTime: text("checkOutTime", old.checkOutTime),
      pendingHoldMinutes: Math.max(5, Math.round(num(fd, "pendingHoldMinutes", 30))),
      city: str(fd, "city"),
      address: str(fd, "address"),
      phone: str(fd, "phone"),
      email: str(fd, "email"),
      facebook: optional(fd, "facebook"),
      instagram: optional(fd, "instagram"),
      twitter: optional(fd, "twitter"),
      smtpHost: mailProvider === "reachead" ? "reachead" : optional(fd, "smtpHost"),
      smtpPort: mailProvider === "reachead" ? null : portRaw && Number.isFinite(Number(portRaw)) ? Math.round(Number(portRaw)) : null,
      smtpUser: mailProvider === "reachead" ? str(fd, "reacheadEndpoint") || "https://api.reachead.com/v1/emails" : optional(fd, "smtpUser"),
      smtpPass: pass.trim() ? pass.trim() : old.smtpPass,
      smtpFrom: optional(fd, "smtpFrom"),
    },
  });
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function sendTestEmailAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const to = str(fd, "to");
  if (!/^\S+@\S+\.\S+$/.test(to)) redirect("/admin/settings?error=Enter a valid test email address.");
  const s = await getSettings();
  const ok = await sendMail(
    to,
    `Test email from ${s.hotelName}`,
    mailLayout(
      "SMTP Test",
      `<p style="margin-top:0">This is a test email from your <b>${s.hotelName}</b> admin panel. Your SMTP settings are working properly!</p>`,
      s.hotelName,
      { primary: s.primaryColor, accent: s.accentColor },
    ),
  );
  if (!ok) redirect("/admin/settings?error=Test email failed. Check SMTP host, port, user and password (save settings first).");
  redirect(`/admin/settings?saved=${encodeURIComponent(`Test email sent to ${to}.`)}`);
}

/* ---------------------------------- Staff --------------------------------- */
export async function saveStaffAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const phone = optional(fd, "phone");
  const designation = str(fd, "designation") || "Receptionist";
  const password = str(fd, "password");
  if (name.length < 2) back(fd, "/admin/staff", { error: "Staff name is required." });
  if (!/^\S+@\S+\.\S+$/.test(email)) back(fd, "/admin/staff", { error: "Valid email is required." });

  const role = `STAFF:${designation}`;
  if (id) {
    const data: { name: string; email: string; phone: string | null; role: string; passwordHash?: string } = { name, email, phone, role };
    if (password.length >= 6) data.passwordHash = await bcrypt.hash(password, 10);
    await db.user.update({ where: { id }, data });
    revalidatePath("/admin/staff");
    back(fd, "/admin/staff", { saved: `${name} updated.` });
  } else {
    if (await db.user.findUnique({ where: { email } })) back(fd, "/admin/staff", { error: "A user with this email already exists." });
    const hash = await bcrypt.hash(password.length >= 6 ? password : Math.random().toString(36).slice(2, 12), 10);
    await db.user.create({ data: { name, email, phone, role, passwordHash: hash, emailVerified: new Date() } });
    revalidatePath("/admin/staff");
    back(fd, "/admin/staff", { saved: `${name} added to staff.` });
  }
}

export async function deleteStaffAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/settings");
  const id = str(fd, "id");
  if (id) await db.user.deleteMany({ where: { id, role: { startsWith: "STAFF:" } } });
  revalidatePath("/admin/staff");
  back(fd, "/admin/staff", { saved: "Staff member removed." });
}
