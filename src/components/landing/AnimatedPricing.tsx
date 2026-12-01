"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Icon } from "@/components/Icon";

export interface PricingPlanData {
  key: string;
  name: string;
  priceCents: number;
  blurb: string;
  features: string[];
  pageLimit: number;
  pageLabel: string;
  storageMb: number;
  templateCount: number;
  sectionCount: number;
  highlight: boolean;
}

export function AnimatedPricing({ plans }: { plans: PricingPlanData[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".pricing-card", {
        y: 40,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.09,
        immediateRender: false,
        scrollTrigger: { trigger: root.current, start: "top 82%", once: true },
      });
      gsap.from(".pricing-amount", {
        scale: 0.92,
        opacity: 0,
        duration: 0.5,
        ease: "back.out(1.7)",
        stagger: 0.06,
        immediateRender: false,
        scrollTrigger: { trigger: root.current, start: "top 82%", once: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root}>
      <div className="mt-7 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => (
          <div
            key={plan.key}
            className={`pricing-card group relative flex flex-col overflow-hidden rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 ${
              plan.highlight
                ? "border-volt/45 bg-gradient-to-b from-volt/[0.09] to-ink shadow-[0_24px_60px_-30px_rgba(198,255,61,0.35)]"
                : "border-edge bg-ink hover:border-moss/50 hover:shadow-[0_24px_50px_-30px_rgba(0,0,0,0.9)]"
            }`}
          >
            {plan.highlight ? <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-volt/70 to-transparent" /> : null}
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">{plan.key === "enterprise" ? "Custom" : "Plan"}</p>
                <p className="mt-1 text-[14px] font-semibold text-chalk">{plan.name}</p>
              </div>
              {plan.highlight ? (
                <span className="shrink-0 rounded-full bg-volt px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-ink">Popular</span>
              ) : null}
            </div>
            <p className="pricing-amount font-display mt-5 flex items-end gap-1 text-[38px] leading-none text-chalk">
              <span className="text-[16px] text-moss">$</span>{(plan.priceCents / 100).toFixed(0)}
              <span className="pb-1 text-[11px] font-normal tracking-normal text-moss">/mo</span>
            </p>
            <p className="mt-1.5 text-[10px] text-moss">14-day trial · card at signup, nothing charged</p>
            <p className="mt-3 min-h-[52px] text-[11.5px] leading-relaxed text-moss">{plan.blurb}</p>
            <ul className="mt-4 space-y-2 border-t border-edge pt-4">
              {plan.features.slice(0, 4).map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-[11.5px] leading-snug text-moss">
                  <span className="mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-volt/15 text-volt"><Icon name="check" size={8} /></span>
                  {feature}
                </li>
              ))}
              <li className="flex items-start gap-2 text-[11.5px] leading-snug text-moss">
                <span className="mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-volt/15 text-volt"><Icon name="check" size={8} /></span>
                {plan.pageLabel} · {Math.round(plan.storageMb / 1024 * 10) / 10} GB
              </li>
              <li className="flex items-start gap-2 text-[11.5px] leading-snug text-moss">
                <span className="mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-volt/15 text-volt"><Icon name="check" size={8} /></span>
                {plan.templateCount} templates · {plan.sectionCount} sections
              </li>
            </ul>
            <Link
              href={`/signup?plan=${plan.key}`}
              className={`mt-auto flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2.5 text-[12px] font-bold transition ${
                plan.highlight ? "bg-volt text-ink hover:brightness-110" : "border border-edge text-chalk hover:border-moss/70 hover:bg-panel"
              }`}
            >
              {plan.key === "enterprise" ? "Talk to us" : "Sign up"} <span aria-hidden>→</span>
            </Link>
          </div>
        ))}
      </div>
      <p className="mt-5 text-[10.5px] text-moss/70">Prices in USD, billed monthly after the 14-day trial. Feature limits are managed by the platform team.</p>
    </div>
  );
}
