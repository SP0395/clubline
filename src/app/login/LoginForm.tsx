"use client";

import { useActionState } from "react";
import { signInAction, type FormState } from "@/app/actions/auth";
import { buttonPrimary, inputClass } from "@/components/ui";

const initial: FormState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(signInAction, initial);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-moss">Work email</span>
        <input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1.5`} placeholder="you@club.org" />
      </label>
      <label className="block">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-moss">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={`${inputClass} mt-1.5`} placeholder="••••••••" />
      </label>
      {state.error ? (
        <p role="alert" className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={`${buttonPrimary} w-full py-2.5`}>
        {pending ? "Signing in…" : "Sign in to Clubline"}
      </button>
    </form>
  );
}
