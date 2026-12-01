import { requireSuperAdmin } from "@/lib/auth/guards";
import { platformSettings, tenantsCount, usersCount, pagesCount } from "@/lib/db/repo";
import { integrationsAction, platformSettingsAction, testEmailAction, testStripeAction } from "@/app/actions/admin";
import { billingMode } from "@/lib/services/billing";
import { integrationConfig, integrationStatus, mailCredentials, maskSecret } from "@/lib/services/integrations";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard } from "@/components/ui";

export default async function AdminSettings({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; ok?: string; error?: string }>;
}) {
  await requireSuperAdmin();
  const query = await searchParams;
  const settings = platformSettings();
  const mode = billingMode();
  const signups = settings.signupsEnabled !== false;
  const maintenance = settings.maintenanceMode === true;
  const config = integrationConfig();
  const status = integrationStatus();

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Governance" title="Platform settings" description="Global defaults, integration credentials and service connections for the whole platform." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Settings saved.</p> : null}
      {query.ok ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">{query.ok}</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Customers" value={tenantsCount()} />
        <StatCard label="Users" value={usersCount()} hint="Client accounts" />
        <StatCard label="Pages" value={pagesCount()} />
        <StatCard label="Billing" value={mode === "stripe" ? "Stripe" : "Test mode"} tone={mode === "stripe" ? "live" : "warn"} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card title="General">
          <form action={platformSettingsAction} className="space-y-2.5">
            <Field label="Platform name"><input name="platformName" defaultValue={String(settings.platformName ?? "Clubline")} className={inputClass} /></Field>
            <Field label="Support email" hint="Shown to customers when they open a ticket.">
              <input type="email" name="supportEmail" defaultValue={String(settings.supportEmail ?? "support@clubline.app")} className={inputClass} />
            </Field>
            <Field label="Trial length (days)" hint="Applied to new customers created from the admin dashboard.">
              <input type="number" name="trialDays" min={1} max={60} defaultValue={Number(settings.trialDays ?? 14)} className={inputClass} />
            </Field>
            <div className="space-y-1.5 border-t border-edge pt-2.5">
              <label className="flex items-start gap-2 rounded-md border border-edge bg-panel/30 px-3 py-2 text-[12px] text-moss">
                <input type="checkbox" name="signupsEnabled" defaultChecked={signups} className="mt-0.5 accent-volt" />
                <span>Allow public self-serve signups<span className="block text-[10px] text-moss/70">When off, /signup explains that accounts are created by the platform team.</span></span>
              </label>
              <label className="flex items-start gap-2 rounded-md border border-edge bg-panel/30 px-3 py-2 text-[12px] text-moss">
                <input type="checkbox" name="maintenanceMode" defaultChecked={maintenance} className="mt-0.5 accent-volt" />
                <span>Maintenance mode<span className="block text-[10px] text-moss/70">Published customer sites show the maintenance message instead of content.</span></span>
              </label>
              <Field label="Maintenance message">
                <input name="maintenanceMessage" defaultValue={String(settings.maintenanceMessage ?? "We are performing scheduled maintenance and will be back shortly.")} className={inputClass} />
              </Field>
            </div>
            <button className={`${buttonPrimary} w-full`}>Save platform settings</button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card title="Connection status">
            <ul className="space-y-2 text-[11.5px] text-moss">
              <li className="flex items-center justify-between gap-2 rounded border border-edge bg-panel/25 px-2.5 py-2">
                <span><span className="block text-chalk">Stripe billing</span>Secret key</span>
                <span className={mode === "stripe" ? "text-mint" : "text-amber"}>{mode === "stripe" ? "Connected" : "Not configured"}</span>
              </li>
              <li className="flex items-center justify-between gap-2 rounded border border-edge bg-panel/25 px-2.5 py-2">
                <span><span className="block text-chalk">Transactional email</span>{mailCredentials().provider === "none" ? "No provider" : mailCredentials().provider}</span>
                <span className={status.mail === "connected" ? "text-mint" : "text-amber"}>{status.mail === "connected" ? "Connected" : "Not configured"}</span>
              </li>
              <li className="flex items-center justify-between gap-2 rounded border border-edge bg-panel/25 px-2.5 py-2">
                <span><span className="block text-chalk">AI assistant</span>OpenAI key</span>
                <span className={status.ai === "connected" ? "text-mint" : "text-amber"}>{status.ai === "connected" ? "Connected" : "Not configured"}</span>
              </li>
              <li className="flex items-center justify-between gap-2 rounded border border-edge bg-panel/25 px-2.5 py-2">
                <span><span className="block text-chalk">Google Maps</span>Map sections</span>
                <span className={status.maps === "connected" ? "text-mint" : "text-amber"}>{status.maps === "connected" ? "Connected" : "Not configured"}</span>
              </li>
            </ul>
            <div className="mt-2.5 space-y-2">
              <form action={testStripeAction} className="flex items-center justify-between gap-2 rounded border border-edge bg-panel/25 px-3 py-2">
                <div>
                  <p className="text-[12px] text-chalk">Test Stripe</p>
                  <p className="text-[10.5px] text-moss">Calls /v1/account with the saved secret key.</p>
                </div>
                <button className="rounded border border-edge px-2.5 py-1 text-[10.5px] font-semibold text-moss hover:text-chalk">Test</button>
              </form>
              <form action={testEmailAction} className="space-y-2 rounded border border-edge bg-panel/25 px-3 py-2">
                <div>
                  <p className="text-[12px] text-chalk">Test email</p>
                  <p className="text-[10.5px] text-moss">Sends a test message through the saved mail provider.</p>
                </div>
                <div className="flex gap-1.5">
                  <input name="to" type="email" placeholder="you@clubline.app" className={`${inputClass} py-1.5 text-[11px]`} />
                  <button className="rounded bg-volt px-2.5 py-1.5 text-[10.5px] font-bold text-ink">Send test</button>
                </div>
              </form>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-moss">Credentials are saved server-side and masked here. Environment variables are used as a fallback.</p>
          </Card>

          <Card title="Data and safety">
            <ul className="space-y-1.5 text-[11.5px] text-moss">
              <li>· Tenant isolation is enforced from the session on every query.</li>
              <li>· Support access uses audited impersonation, never shared passwords.</li>
              <li>· Published pages render immutable version snapshots.</li>
              <li>· Uploads are validated by MIME type and stored per tenant.</li>
            </ul>
          </Card>
        </div>
      </div>

      <Card title="Integrations" subtitle="Payments, transactional email and third-party keys. Values are stored server-side and never sent to browsers.">
        <form action={integrationsAction} className="grid gap-4 xl:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-moss">Payments</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Provider">
                <select name="paymentProvider" defaultValue={config.payment.provider} className={inputClass}>
                  <option value="none">None — record invoices locally</option>
                  <option value="stripe">Stripe</option>
                </select>
              </Field>
              <Field label="Mode">
                <select name="paymentMode" defaultValue={config.payment.mode} className={inputClass}>
                  <option value="test">Test</option>
                  <option value="live">Live</option>
                </select>
              </Field>
            </div>
            <Field label="Publishable key" hint={config.payment.publishableKey ? `Saved: ${maskSecret(config.payment.publishableKey)}` : "pk_test_… or pk_live_…"}>
              <input name="publishableKey" placeholder="pk_test_..." className={inputClass} autoComplete="off" />
            </Field>
            <Field label="Secret key" hint={config.payment.secretKey ? `Saved: ${maskSecret(config.payment.secretKey)} — leave blank to keep it` : "sk_test_… or sk_live_…"}>
              <input name="secretKey" type="password" placeholder="sk_test_..." className={inputClass} autoComplete="off" />
            </Field>
            <Field label="Invoice currency"><input name="currency" defaultValue={config.payment.currency} maxLength={3} className={inputClass} /></Field>
            <div className="rounded-md border border-edge bg-panel/30 px-3 py-2 text-[11px] text-moss">
              <p className="flex justify-between"><span>Billing mode</span><Badge tone={mode === "stripe" ? "live" : "warn"}>{mode === "stripe" ? "Stripe" : "Test mode"}</Badge></p>
              <p className="mt-1 text-[10.5px] text-moss/80">Plan changes still record an invoice; with Stripe connected the invoice is marked paid instead of left open.</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-moss">Email and other services</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Mail provider">
                <select name="mailProvider" defaultValue={config.mail.provider} className={inputClass}>
                  <option value="none">None</option>
                  <option value="resend">Resend</option>
                  <option value="postmark">Postmark</option>
                </select>
              </Field>
              <Field label="From name"><input name="mailFromName" defaultValue={config.mail.fromName} className={inputClass} /></Field>
            </div>
            <Field label="From email"><input name="mailFromEmail" type="email" defaultValue={config.mail.fromEmail} className={inputClass} /></Field>
            <Field label="API key" hint={config.mail.apiKey ? `Saved: ${maskSecret(config.mail.apiKey)} — leave blank to keep it` : "Resend re_… or Postmark server token"}>
              <input name="mailApiKey" type="password" placeholder="re_..." className={inputClass} autoComplete="off" />
            </Field>
            <div className="grid gap-2.5 border-t border-edge pt-2.5 sm:grid-cols-2">
              <Field label="OpenAI API key" hint={config.other.openaiKey ? `Saved: ${maskSecret(config.other.openaiKey)}` : "Powers the editor AI assistant"}>
                <input name="openaiKey" type="password" className={inputClass} autoComplete="off" />
              </Field>
              <Field label="Google Maps API key" hint={config.other.mapsKey ? `Saved: ${maskSecret(config.other.mapsKey)}` : "Used by map sections"}>
                <input name="mapsKey" type="password" className={inputClass} autoComplete="off" />
              </Field>
            </div>
            <Field label="Outbound webhook URL" hint="Receives ticket, signup and billing events as JSON.">
              <input name="webhookUrl" defaultValue={config.other.webhookUrl} placeholder="https://hooks.example.com/clubline" className={inputClass} />
            </Field>
            <p className="text-[10.5px] leading-relaxed text-moss">
              Billing reads the saved provider first, then <span className="font-mono text-chalk">STRIPE_SECRET_KEY</span>. Mail falls back to <span className="font-mono text-chalk">RESEND_API_KEY</span> when no provider is saved.
            </p>
          </div>

          <div className="xl:col-span-2">
            <button className={`${buttonPrimary} w-full`}>Save integrations</button>
          </div>
        </form>
      </Card>
    </div>
  );
}
