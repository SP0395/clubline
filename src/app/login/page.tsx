import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readSession } from "@/lib/auth/session";
import { demoLoginAction } from "@/app/actions/auth";
import { LoginForm } from "./LoginForm";
import { Icon } from "@/components/Icon";
import { TEMPLATE_SEEDS } from "@/lib/templates/catalog";

export const metadata: Metadata = { title: "Sign in — Clubline" };

const DEMO_ACCOUNTS = [
  { label: "Lakeside United SC", email: "owner@lakesideunited.com", password: "Demo1234!", detail: "Pro plan · soccer club · multi-page" },
  { label: "Summit Hoops Academy", email: "director@summithoops.com", password: "Demo1234!", detail: "Growth plan · basketball academy" },
  { label: "Pine Valley Little League", email: "admin@pinevalleylittleleague.org", password: "Demo1234!", detail: "Starter plan · single-page baseball site" },
  { label: "Metro Elite Performance", email: "hello@metroeliteperformance.com", password: "Demo1234!", detail: "Enterprise plan · past-due billing" },
  { label: "Gulf Coast Classic", email: "ops@gulfcoastclassic.com", password: "Demo1234!", detail: "Pro plan · tournament with bracket" },
];

// One-click demo sign-in is a development convenience. Production builds only
// show it when SHOW_DEMO_ACCOUNTS=1 is set explicitly.
function demoAccountsEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_ACCOUNTS === "1";
}

/**
 * A short, copy-ready credentials panel for the deployed demo. The super admin
 * password is only printed when it is still the seeded default; once
 * SUPER_ADMIN_PASSWORD is configured it is masked so the production credential
 * is never exposed on a public page.
 */
function loginHints() {
  if (process.env.HIDE_LOGIN_HINTS === "1") return null;
  return {
    superAdmin: {
      email: (process.env.SUPER_ADMIN_EMAIL ?? "").trim().toLowerCase() || "admin@clubline.app",
      password: process.env.SUPER_ADMIN_PASSWORD ? "••••••••" : "Admin123!",
    },
    client: {
      label: "Lakeside United SC",
      email: "owner@lakesideunited.com",
      password: "Demo1234!",
    },
  };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await readSession();
  if (session) redirect(session.user.role === "super_admin" ? "/admin" : "/dashboard");
  await searchParams;
  const showDemoAccounts = demoAccountsEnabled();
  const hints = loginHints();

  return (
    <div className="grid min-h-screen bg-ink lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-edge p-10 lg:flex">
        <img
          src="/images/hero-stadium.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-ink/85" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/70" />
        <div className="grain absolute inset-0" />
        <div className="relative">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display flex h-9 w-9 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
            <span className="font-display text-lg">Clubline</span>
          </Link>
          <p className="eyebrow mt-16 text-volt">The sports website platform</p>
          <h1 className="font-display mt-4 max-w-[540px] text-[clamp(2.6rem,5vw,4.4rem)] leading-[0.9]">
            Every team.
            <br />
            Every result.
            <br />
            <span className="text-volt">One platform.</span>
          </h1>
          <p className="mt-5 max-w-[440px] text-[14px] leading-relaxed text-moss">
            Drag-and-drop editing, sports data that updates itself, and a separate platform console for every customer you onboard.
          </p>
        </div>

        <div className="relative grid grid-cols-3 gap-2">
          {TEMPLATE_SEEDS.slice(0, 6).map((template) => (
            <div key={template.key} className="overflow-hidden rounded-lg border border-edge/80" style={{ background: template.theme.bg }}>
              <div className="p-2.5" style={{ color: template.theme.text }}>
                <p className="text-[7px] uppercase tracking-[0.18em]" style={{ color: template.theme.primary }}>
                  {template.sport}
                </p>
                <p className="mt-1 text-[10px] font-black uppercase leading-[0.95]">{template.name}</p>
                <div className="mt-2 flex gap-1">
                  <span className="h-3 w-8 rounded-sm" style={{ background: template.theme.primary }} />
                  <span className="h-3 w-5 rounded-sm" style={{ background: template.theme.line }} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="relative text-[11px] text-moss">Multi-tenant by design · Row-scoped data access · Audited admin actions</p>
      </div>

      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[430px]">
          <div className="lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
              <span className="font-display text-lg">Clubline</span>
            </Link>
          </div>
          <h2 className="font-display mt-8 text-2xl leading-none lg:mt-0">Welcome back</h2>
          <p className="mt-2 text-[13px] text-moss">
            New here?{" "}
            <Link href="/signup" className="font-semibold text-volt underline-offset-4 hover:underline">
              Create your club website
            </Link>
          </p>

          <div className="mt-6">
            <LoginForm />
          </div>

          {hints && (
            <div className="mt-7 rounded-xl border border-edge bg-ink-2 p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Demo access</p>
                <span className="rounded-full border border-edge px-2 py-0.5 text-[9px] uppercase tracking-[0.1em] text-moss">Copy &amp; sign in</span>
              </div>
              <div className="mt-3 grid gap-2">
                <div className="rounded-lg border border-edge/70 px-3 py-2">
                  <p className="text-[12px] font-semibold text-chalk">
                    Super admin <span className="ml-1 text-[10px] font-normal text-moss">platform console</span>
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-moss">{hints.superAdmin.email}</p>
                  <p className="font-mono text-[11px] text-chalk">{hints.superAdmin.password}</p>
                </div>
                <div className="rounded-lg border border-edge/70 px-3 py-2">
                  <p className="text-[12px] font-semibold text-chalk">
                    {hints.client.label} <span className="ml-1 text-[10px] font-normal text-moss">client dashboard</span>
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-moss">{hints.client.email}</p>
                  <p className="font-mono text-[11px] text-chalk">{hints.client.password}</p>
                </div>
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-moss/70">
                Demo tenants are recreated on every deployment, so changes made here do not persist.
              </p>
            </div>
          )}

          {showDemoAccounts && (
            <div className="mt-7 border-t border-edge pt-5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Demo accounts</p>
                <span className="rounded-full border border-edge px-2 py-0.5 text-[9px] uppercase tracking-[0.1em] text-moss">One click</span>
              </div>
              <div className="mt-3 grid gap-1.5">
                {DEMO_ACCOUNTS.map((account) => (
                  <form key={account.email} action={demoLoginAction}>
                    <input type="hidden" name="email" value={account.email} />
                    <input type="hidden" name="password" value={account.password} />
                    <button
                      type="submit"
                      className="group flex w-full items-center gap-3 rounded-lg border border-edge bg-ink-2 px-3 py-2 text-left transition hover:border-volt/40 hover:bg-panel/50"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-panel text-moss transition group-hover:text-volt">
                        <Icon name="globe" size={14} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-semibold text-chalk">{account.label}</span>
                        <span className="block truncate text-[10px] text-moss">{account.detail}</span>
                      </span>
                      <Icon name="arrow" size={13} className="text-moss transition group-hover:text-volt" />
                    </button>
                  </form>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-moss/70">
                Demo passwords: Demo1234! for client accounts.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
