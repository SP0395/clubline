import { notify } from "@/lib/services/audit";
import { mailCredentials } from "@/lib/services/integrations";

export function emailConfigured(): boolean {
  const { provider, apiKey } = mailCredentials();
  return provider !== "none" && Boolean(apiKey);
}

interface EmailInput {
  to: string;
  subject: string;
  html: string;
  tenantId?: string | null;
}

/**
 * Sends transactional email through the configured provider (Resend or Postmark).
 * Without a provider the message is stored as an in-app notification so the flow stays
 * testable and nothing pretends an email was delivered.
 */
export async function sendEmail(input: EmailInput): Promise<{ delivered: boolean; reason: string }> {
  const { provider, apiKey, from } = mailCredentials();
  if (provider === "none" || !apiKey) {
    notify({
      tenantId: input.tenantId ?? null,
      title: `Email queued: ${input.subject}`,
      body: `To ${input.to}. Connect a mail provider in Platform → Integrations to deliver real email.`,
      kind: "email",
    });
    return { delivered: false, reason: "No mail provider configured" };
  }

  try {
    const postmark = provider === "postmark";
    const request = {
      url: postmark ? "https://api.postmarkapp.com/email" : "https://api.resend.com/emails",
      headers: (postmark
        ? { "X-Postmark-Server-Token": apiKey, "Content-Type": "application/json", Accept: "application/json" }
        : { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }) as Record<string, string>,
      body: postmark
        ? { From: from, To: input.to, Subject: input.subject, HtmlBody: input.html, MessageStream: "outbound" }
        : { from, to: [input.to], subject: input.subject, html: input.html },
    };

    const response = await fetch(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(request.body) });
    if (!response.ok) return { delivered: false, reason: `${provider} returned ${response.status}` };
    return { delivered: true, reason: `sent via ${provider}` };
  } catch (error) {
    return { delivered: false, reason: error instanceof Error ? error.message : "network error" };
  }
}
