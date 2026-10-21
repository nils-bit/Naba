"use client";

import { useState } from "react";
import { Emulator } from "@/components/emulator";
import { BIOS, SYSTEMS, type System } from "@/lib/roms";

/** Play a game file straight from the visitor's device. The file never leaves the browser. */
export function LocalPlayer() {
  const [system, setSystem] = useState<System>("snes");
  const [game, setGame] = useState<{ url: string; name: string } | null>(null);
  const info = SYSTEMS.find((s) => s.id === system)!;

  function onFile(f: File | undefined) {
    if (!f) return;
    if (game) URL.revokeObjectURL(game.url);
    setGame({ url: URL.createObjectURL(f), name: f.name });
  }

  if (game) {
    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="truncate font-medium">{game.name}</span>
          <button onClick={() => location.reload()} className="rounded-full border border-line px-3 py-1 text-fg-2 hover:text-fg">
            Choose another
          </button>
        </div>
        <Emulator core={info.core} gameUrl={game.url} name={game.name} biosUrl={BIOS[system]} />
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-3 rounded-2xl border border-dashed border-line bg-bg-2 p-5 sm:flex-row sm:items-end" onSubmit={(e) => e.preventDefault()}>
      <label className="flex flex-1 flex-col gap-1 text-sm">
        <span className="text-fg-2">System</span>
        <select value={system} onChange={(e) => setSystem(e.target.value as System)} className="rounded-lg border border-line bg-bg px-3 py-2">
          {SYSTEMS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="flex flex-1 flex-col gap-1 text-sm">
        <span className="text-fg-2">Game file ({info.accept})</span>
        <input type="file" accept={info.accept} onChange={(e) => onFile(e.target.files?.[0])}
          className="rounded-lg border border-line bg-bg px-3 py-1.5 file:mr-3 file:rounded-full file:border-0 file:bg-accent file:px-3 file:py-1 file:text-sm file:font-medium file:text-accent-ink" />
      </label>
    </form>
  );
}
