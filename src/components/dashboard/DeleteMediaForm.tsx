"use client";

import { Confirm } from "@/components/Confirm";
import { deleteMediaAction } from "@/app/actions/site";

export function DeleteMediaForm({ id, name }: { id: string; name: string }) {
  return (
    <form action={deleteMediaAction}>
      <input type="hidden" name="id" value={id} />
      <Confirm message={`Delete ${name}? Pages using this file will show a broken image.`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:border-rose/50 hover:text-rose">
        Delete
      </Confirm>
    </form>
  );
}
