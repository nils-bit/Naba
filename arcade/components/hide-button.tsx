"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { hideGame, unhideGame } from "@/lib/actions";

export function HideButton({ id, hidden = false, compact = false }: { id: string; hidden?: boolean; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const label = pending ? "…" : hidden ? "Unhide" : "Hide";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        start(async () => {
          const r = await (hidden ? unhideGame(id) : hideGame(id));
          if (!r.ok) { alert(r.error); return; }
          router.refresh();
        });
      }}
      title={hidden ? "Show this game again" : "Hide this game from the site"}
      className={
        compact
          ? "absolute right-2 top-2 z-10 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white opacity-0 transition hover:bg-hot group-hover:opacity-100 focus:opacity-100"
          : "rounded-full border border-line px-3 py-1 text-sm text-fg-2 hover:border-hot hover:text-hot"
      }
    >
      {label}
    </button>
  );
}
