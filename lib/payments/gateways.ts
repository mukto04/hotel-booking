/**
 * Unified payment adapter layer.
 * Every gateway implements create() -> redirect URL and verify() -> paid or not.
 * When a gateway is in Sandbox mode and has no keys entered, a built-in demo checkout (/pay/mock) is used,
 * so the complete flow can be tested without any account.
 */
export type GatewayCtx = {
  trxRef: string;
  gatewayRef?: string | null;
  amount: number;
  currency: string;
  returnUrl: string; // our /api/payments/return?trx=REF
  customer: { name: string; email: string; phone?: string | null };
  siteName: string;
  creds: Record<string, string>;
  sandbox: boolean;
  query: Record<string, string>; // params received on return
};

export type GatewayDef = {
  id: string;
  name: string;
  regions: string;
  description: string;
  currencies: string[] | "*";
  fields: { key: string; label: string; secret?: boolean; placeholder?: string; textarea?: boolean }[];
  online: boolean;
  create?: (c: GatewayCtx) => Promise<{ url: string; gatewayRef?: string }>;
  verify?: (c: GatewayCtx) => Promise<{ ok: boolean; gatewayRef?: string }>;
};

const ZERO_DEC = new Set(["JPY", "KRW", "VND", "CLP", "UGX", "XAF", "XOF"]);
const minor = (amount: number, cur: string) => (ZERO_DEC.has(cur) ? Math.round(amount) : Math.round(amount * 100));
const form = (o: Record<string, string | number>) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));

async function json(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Gateway returned non-JSON (${res.status}): ${text.slice(0, 200)}`);
  }
}

/* ---------------------------------- Stripe --------------------------------- */
const stripe: GatewayDef = {
  id: "stripe",
  name: "Stripe (Cards)",
  regions: "Global",
  description: "Visa, Mastercard, Amex, Apple Pay, Google Pay",
  currencies: "*",
  online: true,
  fields: [
    { key: "secretKey", label: "Secret key", secret: true, placeholder: "sk_test_..." },
  ],
  async create(c) {
    const body = form({
      mode: "payment",
      success_url: `${c.returnUrl}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${c.returnUrl}&cancelled=1`,
      "line_items[0][price_data][currency]": c.currency.toLowerCase(),
      "line_items[0][price_data][product_data][name]": `${c.siteName} booking`,
      "line_items[0][price_data][unit_amount]": minor(c.amount, c.currency),
      "line_items[0][quantity]": 1,
      customer_email: c.customer.email,
      client_reference_id: c.trxRef,
    });
    const r = await json(
      await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: { Authorization: `Bearer ${c.creds.secretKey}`, "Content-Type": "application/x-www-form-urlencoded" },
        body,
      }),
    );
    if (!r.url) throw new Error(r.error?.message || "Stripe error");
    return { url: r.url, gatewayRef: r.id };
  },
  async verify(c) {
    if (c.query.cancelled) return { ok: false };
    const r = await json(
      await fetch(`https://api.stripe.com/v1/checkout/sessions/${c.gatewayRef}`, {
        headers: { Authorization: `Bearer ${c.creds.secretKey}` },
      }),
    );
    return { ok: r.payment_status === "paid", gatewayRef: r.payment_intent || c.gatewayRef || undefined };
  },
};

/* ---------------------------------- PayPal --------------------------------- */
const ppBase = (sandbox: boolean) => (sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com");
async function ppToken(c: GatewayCtx) {
  const r = await json(
    await fetch(`${ppBase(c.sandbox)}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${c.creds.clientId}:${c.creds.clientSecret}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    }),
  );
  if (!r.access_token) throw new Error("PayPal auth failed");
  return r.access_token as string;
}
const paypal: GatewayDef = {
  id: "paypal",
  name: "PayPal",
  regions: "India & Global",
  description: "PayPal balance & cards (international payments)",
  currencies: ["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "JPY", "CHF", "SEK", "NOK", "DKK", "NZD", "HKD", "MYR", "THB", "PHP", "MXN", "BRL", "PLN", "CZK", "HUF", "ILS", "TWD", "INR"],
  online: true,
  fields: [
    { key: "clientId", label: "Client ID" },
    { key: "clientSecret", label: "Client secret", secret: true },
  ],
  async create(c) {
    const token = await ppToken(c);
    const r = await json(
      await fetch(`${ppBase(c.sandbox)}/v2/checkout/orders`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [{ reference_id: c.trxRef, amount: { currency_code: c.currency, value: c.amount.toFixed(2) } }],
          application_context: { return_url: c.returnUrl, cancel_url: `${c.returnUrl}&cancelled=1`, user_action: "PAY_NOW", brand_name: c.siteName },
        }),
      }),
    );
    const link = (r.links || []).find((l: { rel: string }) => l.rel === "approve" || l.rel === "payer-action");
    if (!link) throw new Error(r.message || "PayPal error");
    return { url: link.href, gatewayRef: r.id };
  },
  async verify(c) {
    if (c.query.cancelled) return { ok: false };
    const token = await ppToken(c);
    const id = c.gatewayRef || c.query.token;
    const cap = await json(
      await fetch(`${ppBase(c.sandbox)}/v2/checkout/orders/${id}/capture`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      }),
    );
    if (cap.status === "COMPLETED") return { ok: true, gatewayRef: cap.purchase_units?.[0]?.payments?.captures?.[0]?.id || id };
    const o = await json(await fetch(`${ppBase(c.sandbox)}/v2/checkout/orders/${id}`, { headers: { Authorization: `Bearer ${token}` } }));
    return { ok: o.status === "COMPLETED", gatewayRef: id };
  },
};

/* --------------------------------- Razorpay -------------------------------- */
const rzpAuth = (c: GatewayCtx) => "Basic " + Buffer.from(`${c.creds.keyId}:${c.creds.keySecret}`).toString("base64");
const razorpay: GatewayDef = {
  id: "razorpay",
  name: "Razorpay",
  regions: "India",
  description: "UPI, NetBanking, Indian cards & wallets",
  currencies: ["INR"],
  online: true,
  fields: [
    { key: "keyId", label: "Key ID", placeholder: "rzp_test_..." },
    { key: "keySecret", label: "Key secret", secret: true },
  ],
  async create(c) {
    const r = await json(
      await fetch("https://api.razorpay.com/v1/payment_links", {
        method: "POST",
        headers: { Authorization: rzpAuth(c), "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: minor(c.amount, c.currency),
          currency: c.currency,
          reference_id: c.trxRef,
          description: `${c.siteName} booking`,
          customer: { name: c.customer.name, email: c.customer.email, contact: c.customer.phone || undefined },
          callback_url: c.returnUrl,
          callback_method: "get",
        }),
      }),
    );
    if (!r.short_url) throw new Error(r.error?.description || "Razorpay error");
    return { url: r.short_url, gatewayRef: r.id };
  },
  async verify(c) {
    const r = await json(await fetch(`https://api.razorpay.com/v1/payment_links/${c.gatewayRef}`, { headers: { Authorization: rzpAuth(c) } }));
    return { ok: r.status === "paid", gatewayRef: r.payments?.[0]?.payment_id || c.gatewayRef || undefined };
  },
};

/* --------------------------------- Paystack -------------------------------- */
const paystack: GatewayDef = {
  id: "paystack",
  name: "Paystack",
  regions: "Nigeria, Ghana, Kenya, South Africa",
  description: "Cards, bank transfer, USSD, mobile money",
  currencies: ["NGN", "GHS", "ZAR", "KES", "USD"],
  online: true,
  fields: [{ key: "secretKey", label: "Secret key", secret: true, placeholder: "sk_test_..." }],
  async create(c) {
    const r = await json(
      await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: `Bearer ${c.creds.secretKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ email: c.customer.email, amount: minor(c.amount, c.currency), currency: c.currency, reference: c.trxRef, callback_url: c.returnUrl }),
      }),
    );
    if (!r.status) throw new Error(r.message || "Paystack error");
    return { url: r.data.authorization_url, gatewayRef: r.data.reference };
  },
  async verify(c) {
    const r = await json(await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(c.trxRef)}`, { headers: { Authorization: `Bearer ${c.creds.secretKey}` } }));
    return { ok: r.status && r.data?.status === "success", gatewayRef: String(r.data?.id || c.trxRef) };
  },
};

/* --------------------------------- Safepay --------------------------------- */
// NOTE: Safepay evolves its API; confirm endpoints against https://docs.getsafepay.com before going live.
const spBase = (sandbox: boolean) => (sandbox ? "https://sandbox.api.getsafepay.com" : "https://api.getsafepay.com");
const safepay: GatewayDef = {
  id: "safepay",
  name: "Safepay",
  regions: "Pakistan",
  description: "Pakistani debit/credit cards & wallets",
  currencies: ["PKR", "USD"],
  online: true,
  fields: [
    { key: "publicKey", label: "Public (client) key" },
    { key: "secretKey", label: "Secret key", secret: true },
  ],
  async create(c) {
    const r = await json(
      await fetch(`${spBase(c.sandbox)}/order/v1/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: c.creds.publicKey, amount: c.amount, currency: c.currency, environment: c.sandbox ? "sandbox" : "production" }),
      }),
    );
    const token = r.data?.token;
    if (!token) throw new Error(r.status?.message || "Safepay error");
    const url = `${spBase(c.sandbox)}/components?${new URLSearchParams({
      env: c.sandbox ? "sandbox" : "production",
      beacon: token,
      order_id: c.trxRef,
      source: "custom",
      redirect_url: c.returnUrl,
      cancel_url: `${c.returnUrl}&cancelled=1`,
    })}`;
    return { url, gatewayRef: token };
  },
  async verify(c) {
    if (c.query.cancelled) return { ok: false };
    const r = await json(
      await fetch(`${spBase(c.sandbox)}/order/payments/v3/${c.gatewayRef}`, { headers: { "X-SFPY-MERCHANT-SECRET": c.creds.secretKey } }),
    );
    const state = r.data?.state || r.data?.tracker?.state;
    return { ok: state === "TRACKER_ENDED" || state === "PAID", gatewayRef: c.gatewayRef || undefined };
  },
};

/* -------------------------------- SSLCommerz ------------------------------- */
const sslBase = (sandbox: boolean) => (sandbox ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com");
const sslcommerz: GatewayDef = {
  id: "sslcommerz",
  name: "SSLCommerz",
  regions: "Bangladesh",
  description: "bKash, Nagad, Rocket, local cards & banking",
  currencies: ["BDT", "USD"],
  online: true,
  fields: [
    { key: "storeId", label: "Store ID" },
    { key: "storePass", label: "Store password", secret: true },
  ],
  async create(c) {
    const r = await json(
      await fetch(`${sslBase(c.sandbox)}/gwprocess/v4/api.php`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form({
          store_id: c.creds.storeId,
          store_passwd: c.creds.storePass,
          total_amount: c.amount.toFixed(2),
          currency: c.currency,
          tran_id: c.trxRef,
          success_url: c.returnUrl,
          fail_url: `${c.returnUrl}&cancelled=1`,
          cancel_url: `${c.returnUrl}&cancelled=1`,
          cus_name: c.customer.name,
          cus_email: c.customer.email,
          cus_add1: "N/A",
          cus_city: "N/A",
          cus_country: "Bangladesh",
          cus_phone: c.customer.phone || "01700000000",
          shipping_method: "NO",
          product_name: `${c.siteName} booking`,
          product_category: "Hotel",
          product_profile: "non-physical-goods",
        }),
      }),
    );
    if (!r.GatewayPageURL) throw new Error(r.failedreason || "SSLCommerz error");
    return { url: r.GatewayPageURL, gatewayRef: r.sessionkey };
  },
  async verify(c) {
    const valId = c.query.val_id;
    if (!valId || c.query.cancelled) return { ok: false };
    const u = `${sslBase(c.sandbox)}/validator/api/validationserverAPI.php?${new URLSearchParams({ val_id: valId, store_id: c.creds.storeId, store_passwd: c.creds.storePass, format: "json" })}`;
    const r = await json(await fetch(u));
    const amtMatch =
      Math.abs(Number(r.amount) - c.amount) < 0.05 ||
      (r.currency_amount != null && Math.abs(Number(r.currency_amount) - c.amount) < 0.05);
    const ok = (r.status === "VALID" || r.status === "VALIDATED") && r.tran_id === c.trxRef && amtMatch;
    return { ok, gatewayRef: r.bank_tran_id || valId };
  },
};

/* ------------------------- Manual (bank / pay at hotel) -------------------- */
const manual: GatewayDef = {
  id: "manual",
  name: "Pay at Hotel / Bank Transfer",
  regions: "Everywhere",
  description: "Offline payment. The booking is reserved and the hotel records your payment manually.",
  currencies: "*",
  online: false,
  fields: [{ key: "instructions", label: "Instructions shown to guest (bank details, etc.)", textarea: true }],
};

export const GATEWAYS: GatewayDef[] = [stripe, paypal, razorpay, paystack, safepay, sslcommerz, manual];
export const getGatewayDef = (id: string) => GATEWAYS.find((g) => g.id === id);
export const supportsCurrency = (g: GatewayDef, currency: string) => g.currencies === "*" || g.currencies.includes(currency);
