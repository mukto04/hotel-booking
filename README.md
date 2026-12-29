# Vellora — White-Label Hotel Booking & Operations System

A complete, turnkey **Next.js 15 + Prisma** white-label hotel booking platform. Deploy once, run the 1-minute `/setup` wizard, and manage your entire hotel website, rooms, bookings, cancellation policies, and multi-country payment gateways directly from the Admin Panel.

---

## Quick Start (5 Minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and set a strong `AUTH_SECRET`:
```bash
cp .env.example .env
```

### 3. Initialize Database & Seed Starter Data
```bash
npm run setup
```
*(Runs `prisma db push` and seeds starter rooms, default 48h/12h cancellation policies, FAQs, and gateways. No admin user is created yet.)*

### 4. Run the Application
```bash
npm run dev
```
Open **http://localhost:3000** — you will automatically be guided to **`/setup`** to enter your Hotel Name, Currency, and Admin Account.

---

## Switching to PostgreSQL (For Vercel / Cloud)

SQLite works out of the box for local & VPS deployments. For Vercel/Neon/Supabase:
1. Open `prisma/schema.prisma` and change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL` in `.env` to your PostgreSQL connection string.
3. Run `npm run setup`.

---

## Key Features Included
- **100% Dynamic White-Label**: Control Branding, Logo, Colors, Currency, Tax %, Advance %, Hero, Amenities, Why Choose Us, About, Map, Testimonials & FAQs from **Admin → Section update** & **Hotel settings**.
- **Smart Availability Engine**: Real-time date-range conflict prevention, multi-unit inventory, automatic pending-hold expiry, and 30-day visual Room Calendar.
- **Flexible Payments & Gateways**: 50% Advance or 100% Full Payment, per-gateway Fees & Charges, and built-in adapters for **Stripe**, **PayPal**, **Razorpay (India)**, **Paystack (Nigeria/Africa)**, **Safepay (Pakistan)**, **SSLCommerz (Bangladesh)**, and **Pay at Hotel / Bank Transfer**.
- **Dynamic Cancellation Engine**: Rule-based refund tiers (default 48h → 100%, 12h → 50%, <12h → 0%) managed in Admin.
- **Multi-Language (6 Languages + RTL)**: English, Bengali, Hindi, Arabic (RTL), Spanish, French.
- **Guest Portal, OTP Verification & Printable Invoices**: Responsive HTML emails, 6-digit email OTP, guest dashboard, balance payment, and PDF-ready invoices.
