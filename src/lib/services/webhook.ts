import { nowIso } from "@/lib/db";
import { integrationConfig } from "@/lib/services/integrations";

/**
 * Delivers platform events to the outbound webhook saved in Admin → Settings.
 * Only https endpoints are accepted, delivery is fire-and-forget with a timeout,
 * and a failure is logged rather than breaking the request that produced it.
 */
export function sendWebhook(event: string, payload: Record<string, unknown>): void {
  const url = integrationConfig().other.webhookUrl.trim();
  if (!/^https:\/\/[^\s]+$/i.test(url)) return;

  void fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": "Clubline-Webhook/1.0",
      "x-clubline-event": event,
    },
    body: JSON.stringify({ event, sentAt: nowIso(), data: payload }),
    signal: AbortSignal.timeout(5000),
  }).catch((error: unknown) => {
    console.error("[webhook]", event, error instanceof Error ? error.message : error);
  });
}
