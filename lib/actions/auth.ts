"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "../db";
import { createSession, destroySession, getCurrentUser } from "../auth";
import { getSettings } from "../settings";
import { sendMail, mailLayout } from "../mail";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "");

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(str(fd, "password"), user.passwordHash))) return { error: "Incorrect email or password" };
  await createSession(user);
  const next = safeNext(str(fd, "next"));
  if (user.role === "ADMIN") redirect(next.startsWith("/admin") ? next : "/admin");
  redirect(next || "/dashboard");
}

const newOtp = () => String(Math.floor(100000 + Math.random() * 900000));

async function sendOtpEmail(email: string, name: string, otp: string) {
  const s = await getSettings();
  const body = `
    <p style="margin-top:0">Hi <b>${name}</b>,</p>
    <p>Use the 6-digit verification code below to verify your email address. This code expires in <b>15 minutes</b>.</p>
    <div style="margin:24px 0;padding:18px;background:#f5efe4;border-radius:12px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#1d3a2f;">${otp}</div>
    <p style="font-size:13px;color:#6b7068">If you did not create an account at ${s.hotelName}, you can safely ignore this email.</p>`;
  return sendMail(email, `${otp} is your verification code · ${s.hotelName}`, mailLayout("Email Verification", body, s.hotelName, { primary: s.primaryColor, accent: s.accentColor }));
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (name.length < 2) return { error: "Please enter your name" };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email" };
  if (password.length < 6) return { error: "Password must be at least 6 characters" };
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists" };
  const otp = newOtp();
  const user = await db.user.create({
    data: {
      name,
      email,
      phone: str(fd, "phone") || null,
      passwordHash: await bcrypt.hash(password, 10),
      otpCode: otp,
      otpExpires: new Date(Date.now() + 15 * 60 * 1000),
    },
  });
  await sendOtpEmail(email, name, otp);
  await createSession(user);
  const next = safeNext(str(fd, "next"));
  redirect(next ? `/verify-email?next=${encodeURIComponent(next)}` : "/verify-email");
}

export async function verifyOtpAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.emailVerified) redirect(safeNext(str(fd, "next")) || "/dashboard");
  const code = str(fd, "otp").replace(/\s+/g, "");
  if (!user.otpCode || user.otpCode !== code) return { error: "Invalid verification code" };
  if (user.otpExpires && user.otpExpires < new Date()) return { error: "Code has expired. Please request a new one." };
  await db.user.update({ where: { id: user.id }, data: { emailVerified: new Date(), otpCode: null, otpExpires: null } });
  const s = await getSettings();
  await sendMail(
    user.email,
    `Welcome to ${s.hotelName}!`,
    mailLayout("Welcome", `<p style="margin-top:0">Hi <b>${user.name}</b>,</p><p>Your email is verified and your guest account is ready. You can now book rooms, manage stays, and download invoices anytime.</p>`, s.hotelName, { primary: s.primaryColor, accent: s.accentColor }),
  );
  redirect(safeNext(str(fd, "next")) || "/dashboard");
}

export async function resendOtpAction(_: FormState): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first" };
  if (user.emailVerified) return { ok: "Your email is already verified." };
  const otp = newOtp();
  await db.user.update({ where: { id: user.id }, data: { otpCode: otp, otpExpires: new Date(Date.now() + 15 * 60 * 1000) } });
  const sent = await sendOtpEmail(user.email, user.name, otp);
  return { ok: sent ? "A new 6-digit code has been sent to your email." : "New OTP generated (configure SMTP in Admin → Settings to send live emails)." };
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/** First-run wizard: only works while no admin exists. */
export async function setupAction(_: FormState, fd: FormData): Promise<FormState> {
  if ((await db.user.count({ where: { role: "ADMIN" } })) > 0) redirect("/login");
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!str(fd, "hotelName")) return { error: "Hotel name is required" };
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter admin name and a valid email" };
  if (password.length < 8) return { error: "Admin password must be at least 8 characters" };
  await db.setting.upsert({
    where: { id: 1 },
    update: { hotelName: str(fd, "hotelName"), currency: str(fd, "currency") || "USD", email, city: str(fd, "city") || undefined },
    create: { id: 1, hotelName: str(fd, "hotelName"), currency: str(fd, "currency") || "USD", email },
  });
  const existing = await db.user.findUnique({ where: { email } });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = existing
    ? await db.user.update({ where: { email }, data: { role: "ADMIN", passwordHash, name } })
    : await db.user.create({ data: { name, email, passwordHash, role: "ADMIN" } });
  await createSession(user);
  redirect("/admin");
}

export async function contactAction(_: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const email = str(fd, "email");
  const body = str(fd, "body");
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || body.length < 5) return { error: "Please fill in your name, a valid email and a message" };
  await db.message.create({ data: { name, email, phone: str(fd, "phone") || null, topic: str(fd, "topic") || null, body } });
  return { ok: "Thank you! Your message has been sent. We'll reply shortly." };
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first" };
  const name = str(fd, "name");
  const phone = str(fd, "phone");
  if (name.length < 2) return { error: "Name must be at least 2 characters" };
  const updated = await db.user.update({ where: { id: user.id }, data: { name, phone: phone || null } });
  await createSession(updated);
  return { ok: "Profile updated successfully." };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first" };
  const current = str(fd, "currentPassword");
  const next = str(fd, "newPassword");
  if (!(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is incorrect" };
  if (next.length < 6) return { error: "New password must be at least 6 characters" };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  return { ok: "Password changed successfully." };
}
