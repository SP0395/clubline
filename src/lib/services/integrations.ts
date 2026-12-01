import { platformSettings } from "@/lib/db/repo";

export type MailProvider = "none" | "resend" | "postmark";
export type PaymentProvider = "none" | "stripe";

export interface PaymentIntegration {
  provider: PaymentProvider;
  mode: "test" | "live";
  publishableKey: string;
  secretKey: string;
  currency: string;
}

export interface MailIntegration {
  provider: MailProvider;
  fromName: string;
  fromEmail: string;
  apiKey: string;
}

export interface OtherIntegrations {
  openaiKey: string;
  mapsKey: string;
  webhookUrl: string;
}

export interface IntegrationConfig {
  payment: PaymentIntegration;
  mail: MailIntegration;
  other: OtherIntegrations;
}

const DEFAULTS: IntegrationConfig = {
  payment: { provider: "none", mode: "test", publishableKey: "", secretKey: "", currency: "USD" },
  mail: { provider: "none", fromName: "Clubline", fromEmail: "notifications@clubline.app", apiKey: "" },
  other: { openaiKey: "", mapsKey: "", webhookUrl: "" },
};

/** Integration settings live in platform_settings.integrations and fall back to env vars. */
export function integrationConfig(): IntegrationConfig {
  const stored = (platformSettings().integrations ?? {}) as Partial<IntegrationConfig>;
  return {
    payment: { ...DEFAULTS.payment, ...(stored.payment ?? {}) },
    mail: { ...DEFAULTS.mail, ...(stored.mail ?? {}) },
    other: { ...DEFAULTS.other, ...(stored.other ?? {}) },
  };
}

export function stripeSecret(): string {
  const payment = integrationConfig().payment;
  if (payment.provider === "stripe" && payment.secretKey) return payment.secretKey;
  return process.env.STRIPE_SECRET_KEY ?? "";
}

export function stripePublishable(): string {
  const payment = integrationConfig().payment;
  if (payment.provider === "stripe" && payment.publishableKey) return payment.publishableKey;
  return process.env.STRIPE_PUBLISHABLE_KEY ?? "";
}

export function mailCredentials(): { provider: MailProvider; apiKey: string; from: string } {
  const mail = integrationConfig().mail;
  const apiKey = mail.provider !== "none" && mail.apiKey ? mail.apiKey : process.env.RESEND_API_KEY ?? "";
  const provider: MailProvider = mail.provider !== "none" && mail.apiKey ? mail.provider : process.env.RESEND_API_KEY ? "resend" : "none";
  const from = `${mail.fromName || "Clubline"} <${mail.fromEmail || process.env.RESEND_FROM || "notifications@clubline.app"}>`;
  return { provider, apiKey, from };
}

export function aiKey(): string {
  return integrationConfig().other.openaiKey || process.env.OPENAI_API_KEY || "";
}

export function mapsKey(): string {
  return integrationConfig().other.mapsKey || process.env.GOOGLE_MAPS_API_KEY || "";
}

export function integrationStatus() {
  const config = integrationConfig();
  const mail = mailCredentials();
  return {
    payment: stripeSecret() ? "connected" : "missing",
    mail: mail.provider !== "none" && mail.apiKey ? "connected" : "missing",
    ai: aiKey() ? "connected" : "missing",
    maps: mapsKey() ? "connected" : "missing",
    webhook: config.other.webhookUrl ? "connected" : "missing",
  } as const;
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

/** Verifies a Stripe secret key against the Stripe API. Returns a human-readable result. */
export async function verifyStripeKey(secret: string): Promise<{ ok: boolean; detail: string }> {
  if (!secret) return { ok: false, detail: "No secret key set." };
  if (!/^sk_(test|live)_/.test(secret)) return { ok: false, detail: "Stripe secret keys start with sk_test_ or sk_live_." };
  try {
    const response = await fetch("https://api.stripe.com/v1/account", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (!response.ok) return { ok: false, detail: `Stripe rejected the key (HTTP ${response.status}).` };
    const account = (await response.json()) as { id?: string; country?: string };
    return { ok: true, detail: `Connected to Stripe account ${account.id ?? "unknown"}${account.country ? ` (${account.country})` : ""}.` };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : "Could not reach Stripe." };
  }
}
