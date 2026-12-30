import Link from "next/link";

export const metadata = {
  title: "Documentation",
  description: "Installation, configuration, payment gateways, and deployment guide for Vellora White-Label Hotel Booking System.",
};

export default function DocsPage() {
  return (
    <section className="px-5 pt-28 pb-24 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-4xl space-y-10">
        <div className="border-b border-ink/10 pb-6">
          <p className="eyebrow">Documentation</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">Vellora Setup &amp; Deployment Guide</h1>
          <p className="mt-3 text-mute">
            Everything you need to install, customize, and launch your white-label hotel booking platform in under 5 minutes.
          </p>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl text-forest">1. Quick Start (Local / VPS)</h2>
          <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-ink/85">
            <li>Unzip <code>vellora-hotel-booking-v1.0.zip</code> and open the folder in your terminal.</li>
            <li>Install dependencies: <code>npm install</code></li>
            <li>Copy <code>.env.example</code> to <code>.env</code> and set a strong random <code>AUTH_SECRET</code>.</li>
            <li>Initialize the database and starter content: <code>npm run setup</code></li>
            <li>Start the app: <code>npm run dev</code> (or <code>npm run build &amp;&amp; npm run start</code> for production).</li>
            <li>Open <code>http://localhost:3000</code> — you will be guided to <code>/setup</code> to enter your Hotel Name, Currency, and Admin Account.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl text-forest">2. Deploying to Vercel + PostgreSQL</h2>
          <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-ink/85">
            <li>Open <code>prisma/schema.prisma</code> and change <code>provider = &quot;sqlite&quot;</code> to <code>provider = &quot;postgresql&quot;</code>.</li>
            <li>Push the project to GitHub and import it on Vercel.</li>
            <li>Connect a free <b>Neon</b> or <b>Prisma Postgres</b> database from Vercel → Storage (sets <code>DATABASE_URL</code> automatically).</li>
            <li>Add <code>AUTH_SECRET</code> in Vercel Environment Variables and deploy.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl text-forest">3. White-Label Admin Control</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink/85">
            <li><b>Hotel Settings (<code>/admin/settings</code>):</b> Update Hotel Name, Logo, Brand Colors, Currency, Tax %, Advance Payment %, Check-in/Check-out times, Contact Info, and Email Delivery (Reachead or Custom SMTP).</li>
            <li><b>Section Update (<code>/admin/sections</code>):</b> Edit Hero Banner, Amenity Marquee, Why Choose Us, About Story &amp; Values, and Google Maps Location Picker.</li>
            <li><b>Payment Gateways (<code>/admin/gateways</code>):</b> Enable/disable Stripe, PayPal, Razorpay, Paystack, Safepay, SSLCommerz, or Pay at Hotel — with Sandbox/Live toggle and per-gateway fees.</li>
            <li><b>Cancellation Policy (<code>/admin/policies</code>):</b> Configure automated refund tiers (e.g. 48h+ → 100%, 12h+ → 50%, &lt;12h → 0%).</li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-forest p-6 text-paper sm:p-8">
          <div>
            <p className="font-display text-2xl">Ready to explore the live demo?</p>
            <p className="mt-1 text-sm text-paper/75">Test the public booking flow, guest portal, and admin panel.</p>
          </div>
          <Link href="/" className="rounded-full bg-brass px-6 py-3 text-sm font-bold text-white hover:bg-clay">
            Back to Live Demo →
          </Link>
        </div>
      </div>
    </section>
  );
}
