"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

export function SearchBar() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function onChange(value: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (value.trim()) next.set("q", value.trim()); else next.delete("q");
      next.delete("page");
      router.replace(next.size ? `/?${next}` : "/");
    }, 250);
  }

  return (
    <label className="flex items-center gap-2 rounded-full border border-line bg-bg-2 px-4 py-2 focus-within:border-accent">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-fg-2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input
        key={initial}
        type="search"
        defaultValue={initial}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search games"
        className="w-full bg-transparent text-sm outline-none placeholder:text-fg-2"
        aria-label="Search games"
      />
    </label>
  );
}
