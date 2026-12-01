"use client";

import { useActionState, useRef, useState } from "react";
import { signUpAction, type FormState } from "@/app/actions/auth";
import { buttonPrimary, inputClass } from "@/components/ui";
import { formatPrice } from "@/lib/plans";
import type { PlanKey } from "@/lib/types";

const initial: FormState = {};
const SPORTS = ["Soccer", "Basketball", "Football", "Baseball", "Hockey", "Tennis", "Volleyball", "Training", "Multi-sport"];

export interface TemplateOption {
  key: string;
  name: string;
  sport: string;
  tier: "free" | "premium";
  description: string;
  headline: string;
  image: string;
  theme: { bg: string; surface: string; text: string; primary: string; line: string };
}

const caption = "text-[10px] font-bold uppercase tracking-[0.14em] text-moss";
const STEPS = ["Account", "Plan", "Template", "Payment"] as const;

export interface SignupPlan {
  key: PlanKey;
  name: string;
  priceCents: number;
  pageLimit: number;
  pageLabel: string;
  seats: number;
  storageMb: number;
  premiumTemplates: boolean;
}

export function SignupForm({
  templates,
  plans,
  planCatalog,
  initialPlanKey,
  initialTemplateKey,
}: {
  templates: TemplateOption[];
  plans: SignupPlan[];
  planCatalog: Record<PlanKey, { templates: number; sections: number }>;
  initialPlanKey?: PlanKey;
  initialTemplateKey?: string;
}) {
  const [state, action, pending] = useActionState(signUpAction, initial);
  const [step, setStep] = useState(1);
  const [planKey, setPlanKey] = useState<PlanKey>(initialPlanKey ?? "growth");
  const formRef = useRef<HTMLFormElement>(null);
  const plan = plans.find((item) => item.key === planKey) ?? plans[0];
  // Only the designs this plan includes are offered, so nothing on the screen can be picked and then rejected.
  const availableTemplates = templates.filter((template) => template.tier !== "premium" || plan.premiumTemplates);
  const hiddenCount = templates.length - availableTemplates.length;
  // A template chosen on the marketing page is preselected when the plan includes it.
  const preferredTemplate = availableTemplates.find((template) => template.key === initialTemplateKey);
  const selectedTemplate = preferredTemplate ?? availableTemplates[0] ?? templates[0];

  function goTo(nextStep: number) {
    setStep(nextStep);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function validateStep(): boolean {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-step="${step}"]`);
    const fields = section ? Array.from(section.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")) : [];
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  function next() {
    if (validateStep()) goTo(Math.min(STEPS.length, step + 1));
  }

  return (
    <form ref={formRef} action={action} className="space-y-5">
      <ol className="flex items-center gap-1.5">
        {STEPS.map((label, index) => {
          const number = index + 1;
          const done = number < step;
          const active = number === step;
          return (
            <li key={label} className="flex-1">
              <button
                type="button"
                onClick={() => (number < step ? goTo(number) : undefined)}
                disabled={number >= step}
                className={`w-full rounded-md border px-1.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] transition ${
                  active
                    ? "border-volt bg-volt/10 text-volt"
                    : done
                      ? "border-edge text-chalk hover:border-volt/50"
                      : "border-edge/60 text-moss/60"
                }`}
              >
                {number}. {label}
              </button>
            </li>
          );
        })}
      </ol>

      <section data-step="1" hidden={step !== 1} className="space-y-3">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-moss">Your account</h3>
          <p className="mt-1 text-[10.5px] text-moss">Step 1 of 4 · the person and club this website belongs to.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={caption}>Your name</span>
            <input name="name" required className={`${inputClass} mt-1.5`} placeholder="Jordan Alvarez" autoComplete="name" />
          </label>
          <label className="block">
            <span className={caption}>Organization</span>
            <input name="organization" required className={`${inputClass} mt-1.5`} placeholder="Lakeside United SC" />
          </label>
        </div>
        <label className="block">
          <span className={caption}>Work email</span>
          <input name="email" type="email" required className={`${inputClass} mt-1.5`} placeholder="you@club.org" autoComplete="email" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={caption}>Password</span>
            <input name="password" type="password" required minLength={8} className={`${inputClass} mt-1.5`} placeholder="At least 8 characters" autoComplete="new-password" />
          </label>
          <label className="block">
            <span className={caption}>Primary sport</span>
            <select name="sport" className={`${inputClass} mt-1.5`} defaultValue="Soccer">
              {SPORTS.map((sport) => (
                <option key={sport} value={sport}>{sport}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section data-step="2" hidden={step !== 2} className="space-y-3">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-moss">Pricing plan</h3>
          <p className="mt-1 text-[10.5px] leading-relaxed text-moss">
            Step 2 of 4 · every plan starts with a 14-day free trial. You can change plan at any time.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {plans.map((item) => {
            const key = item.key;
            const active = key === planKey;
            return (
              <label key={key} className="cursor-pointer">
                <input
                  type="radio"
                  name="planKey"
                  value={key}
                  checked={active}
                  onChange={() => setPlanKey(key)}
                  className="peer sr-only"
                />
                <div className={`h-full rounded-lg border p-3 transition ${active ? "border-volt bg-volt/[0.06]" : "border-edge bg-ink"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-chalk">{item.name}</span>
                    <span className="font-display text-[13px] text-volt">{formatPrice(item.priceCents)}<span className="text-[9px] font-normal text-moss">/mo</span></span>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-moss">
                    {item.pageLabel} · {item.seats} seat{item.seats === 1 ? "" : "s"} · {Math.round(item.storageMb / 1024 * 10) / 10} GB
                  </p>
                  <p className="mt-1 text-[9.5px] uppercase tracking-[0.08em] text-moss/80">
                    {planCatalog[key].templates} templates · {planCatalog[key].sections} sections
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      <section data-step="3" hidden={step !== 3} className="space-y-3">
                  <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-moss">Template</h3>
            <p className="mt-1 text-[10.5px] text-moss">
              Step 3 of 4 · {availableTemplates.length} template{availableTemplates.length === 1 ? "" : "s"} on {plan.name}, all fully editable
            </p>
          </div>
        </div>
        <p className="text-[10.5px] leading-relaxed text-moss">
          Pick a starting design now — you choose single-page or multi-page on the next screen and can swap templates later.
        </p>
        <div key={planKey} className="grid gap-2 sm:grid-cols-2">
          {availableTemplates.map((template) => (
            <label key={template.key} className="cursor-pointer">
              <input
                type="radio"
                name="templateKey"
                value={template.key}
                defaultChecked={template.key === selectedTemplate?.key}
                className="peer sr-only"
              />
              <div className="h-full overflow-hidden rounded-lg border border-edge transition peer-checked:border-volt peer-checked:ring-1 peer-checked:ring-volt/40">
                <div className="relative h-[86px] overflow-hidden" style={{ background: template.theme.bg }}>
                  <img
                    src={template.image}
                    alt={`${template.name} template`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{ background: `linear-gradient(180deg, ${template.theme.bg}00 20%, ${template.theme.bg}e6 100%)` }}
                  />
                  <span
                    className="absolute left-2 top-2 rounded-sm px-1.5 py-0.5 text-[6.5px] font-bold uppercase tracking-[0.16em]"
                    style={{ background: template.theme.primary, color: template.theme.bg }}
                  >
                    {template.sport}
                  </span>
                  <p
                    className="absolute inset-x-2.5 bottom-2 max-w-[88%] text-[10.5px] font-black uppercase leading-[0.92]"
                    style={{ color: template.theme.text }}
                  >
                    {template.headline}
                  </p>
                </div>
                <div className="p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-semibold text-chalk">{template.name}</p>
                    <a
                      href={`/templates/${template.key}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(event) => event.stopPropagation()}
                      className="shrink-0 rounded border border-edge px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-moss transition hover:border-volt/60 hover:text-volt"
                    >
                      Preview ↗
                    </a>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[9.5px] leading-relaxed text-moss">{template.description}</p>
                </div>
              </div>
            </label>
          ))}
        </div>
        {hiddenCount > 0 ? (
          <p className="text-[10px] leading-relaxed text-amber">
            {hiddenCount} premium design{hiddenCount === 1 ? "" : "s"} unlock on Growth and above — switch plan on step 2 to see
            {hiddenCount === 1 ? " it" : " them"}.
          </p>
        ) : null}
      </section>

      <section data-step="4" hidden={step !== 4} className="space-y-3">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-moss">Payment method</h3>
          <p className="mt-1 text-[10.5px] leading-relaxed text-moss">
            Step 4 of 4 · nothing is charged today. Your card is kept for the ${formatPrice(plan.priceCents)}/mo {plan.name} subscription after the 14-day trial ends.
          </p>
        </div>
        <label className="block">
          <span className={caption}>Name on card</span>
          <input name="cardName" required className={`${inputClass} mt-1.5`} placeholder="Jordan Alvarez" autoComplete="cc-name" />
        </label>
        <label className="block">
          <span className={caption}>Card number</span>
          <input
            name="cardNumber"
            required
            inputMode="numeric"
            minLength={13}
            maxLength={23}
            className={`${inputClass} mt-1.5 font-mono`}
            placeholder="4242 4242 4242 4242"
            autoComplete="cc-number"
          />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className={caption}>Expiry</span>
            <input name="cardExpiry" required pattern="(0[1-9]|1[0-2])/[0-9]{2}" maxLength={5} className={`${inputClass} mt-1.5 font-mono`} placeholder="MM/YY" autoComplete="cc-exp" />
          </label>
          <label className="block">
            <span className={caption}>CVC</span>
            <input name="cardCvc" required inputMode="numeric" pattern="[0-9]{3,4}" maxLength={4} className={`${inputClass} mt-1.5 font-mono`} placeholder="123" autoComplete="cc-csc" />
          </label>
          <label className="block">
            <span className={caption}>ZIP</span>
            <input name="cardZip" required maxLength={10} className={`${inputClass} mt-1.5 font-mono`} placeholder="60601" autoComplete="postal-code" />
          </label>
        </div>
        <p className="text-[10px] leading-relaxed text-moss/70">
          Only the card brand and last four digits are stored. This environment has no payment processor connected, so no real charge is made.
        </p>
      </section>

      {state.error ? (
        <p role="alert" className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">
          {state.error}
        </p>
      ) : null}

      {step === 4 ? (
        <div className="rounded-lg border border-edge bg-ink px-3 py-2.5 text-[11px] text-moss">
          <span className="font-semibold text-chalk">{plan.name}</span> · ${formatPrice(plan.priceCents)}/mo after trial · ${formatPrice(0)} due today
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            className="rounded-md border border-edge px-3.5 py-2 text-[12px] font-semibold text-moss transition hover:text-chalk"
          >
            Back
          </button>
        ) : null}
        {step < STEPS.length ? (
          <button type="button" onClick={next} className={`${buttonPrimary} flex-1 py-2.5`}>
            Continue
          </button>
        ) : (
          <button type="submit" disabled={pending} className={`${buttonPrimary} flex-1 py-2.5`}>
            {pending ? "Creating your workspace…" : `Create my ${plan.name} account`}
          </button>
        )}
      </div>
      <p className="text-[10px] leading-relaxed text-moss/70">
        Next you pick a single-page or multi-page structure, then we build the site from your template. Cancel any time during the trial.
      </p>
    </form>
  );
}
