"use client";

import { Icon } from "@/components/Icon";

export interface PlanDraft {
  name: string;
  price: string;
  details: string;
  description: string;
  points: string[];
  ctaLabel: string;
  ctaHref: string;
}

const field =
  "mt-1 w-full rounded border border-edge bg-ink px-2 py-1 text-[11px] text-chalk outline-none transition focus:border-volt/50";
const labelText = "text-[9px] font-bold uppercase tracking-[0.1em] text-moss";

/** One plan per line: name|price|details|description|points;label;link */
export function parsePlans(value: string): PlanDraft[] {
  return String(value ?? "")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const [name, price, details, description, points, ctaLabel, ctaHref] = line.split("|");
      return {
        name: name ?? "",
        price: price ?? "",
        details: details ?? "",
        description: description ?? "",
        points: (points ?? "").split(";"),
        ctaLabel: ctaLabel ?? "",
        ctaHref: ctaHref ?? "",
      };
    });
}

const cell = (value: string, forbidden: RegExp) => value.replace(forbidden, " ").replace(/[\r\n]+/g, " ");

export function serializePlans(plans: PlanDraft[]): string {
  return plans
    .map((plan) => {
      const cells = [
        cell(plan.name, /[|]/g),
        cell(plan.price, /[|]/g),
        cell(plan.details, /[|]/g),
        cell(plan.description, /[|]/g),
        plan.points.map((point) => cell(point, /[|;]/g)).join(";"),
        cell(plan.ctaLabel, /[|]/g),
        cell(plan.ctaHref, /[|]/g),
      ];
      while (cells.length > 1 && !cells[cells.length - 1]) cells.pop();
      return cells.join("|");
    })
    .join("\n");
}

export function PlansEditor({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const plans = parsePlans(value);

  function update(index: number, patch: Partial<PlanDraft>) {
    onChange(serializePlans(plans.map((plan, item) => (item === index ? { ...plan, ...patch } : plan))));
  }

  function remove(index: number) {
    onChange(serializePlans(plans.filter((_, item) => item !== index)));
  }

  function add() {
    onChange(serializePlans([...plans, { name: "New plan", price: "", details: "", description: "", points: [""], ctaLabel: "", ctaHref: "" }]));
  }

  return (
    <div className="mt-1.5 space-y-2">
      {plans.map((plan, index) => (
        <div key={index} className="rounded-md border border-edge bg-ink p-2">
          <div className="flex items-center justify-between gap-2">
            <p className={labelText}>Plan {index + 1}</p>
            <button
              type="button"
              onClick={() => remove(index)}
              className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-rose hover:underline"
              aria-label={`Remove plan ${index + 1}`}
            >
              <Icon name="trash" size={10} /> Remove
            </button>
          </div>

          <label className="mt-1.5 block">
            <span className={labelText}>Title</span>
            <input className={field} value={plan.name} onChange={(event) => update(index, { name: event.target.value })} placeholder="Junior Academy" />
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className={labelText}>Price</span>
              <input className={field} value={plan.price} onChange={(event) => update(index, { price: event.target.value })} placeholder="$145/mo" />
            </label>
            <label className="block">
              <span className={labelText}>Details</span>
              <input className={field} value={plan.details} onChange={(event) => update(index, { details: event.target.value })} placeholder="U8–U12 · Tue & Thu" />
            </label>
          </div>
          <label className="mt-1.5 block">
            <span className={labelText}>Description</span>
            <textarea
              rows={2}
              className={`${field} resize-y`}
              value={plan.description}
              onChange={(event) => update(index, { description: event.target.value })}
              placeholder="What the plan includes"
            />
          </label>
          <label className="mt-1.5 block">
            <span className={labelText}>Points</span>
            <textarea
              rows={3}
              className={`${field} resize-y`}
              value={plan.points.join("\n")}
              onChange={(event) => update(index, { points: event.target.value.split("\n") })}
              placeholder={"One per line\nLicensed coach every session\nKit included"}
            />
            <span className="mt-0.5 block text-[9px] text-moss/70">One bullet point per line.</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className={labelText}>Button label</span>
              <input className={field} value={plan.ctaLabel} onChange={(event) => update(index, { ctaLabel: event.target.value })} placeholder={`Choose ${plan.name || "plan"}`} />
            </label>
            <label className="block">
              <span className={labelText}>Button link</span>
              <input className={field} value={plan.ctaHref} onChange={(event) => update(index, { ctaHref: event.target.value })} placeholder="#registration" />
            </label>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-edge py-1.5 text-[10px] font-semibold text-moss transition hover:border-volt/40 hover:text-volt"
      >
        <Icon name="plus" size={11} /> Add plan
      </button>
      {plans.length === 0 ? (
        <p className="text-[9.5px] leading-relaxed text-moss/70">Add a plan here and the pricing cards use it. Leave empty to show the Programs from your dashboard.</p>
      ) : null}
    </div>
  );
}
