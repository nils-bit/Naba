import type { Metadata } from "next";
import { LocalPlayer } from "@/components/local-player";
import { SYSTEMS, formatSize, romsFor } from "@/lib/roms";

export const metadata: Metadata = { title: "Retro consoles", description: "Play classic console games in the browser." };

export default function RetroPage() {
  const systems = SYSTEMS.map((s) => ({ ...s, games: romsFor(s.id) })).filter((s) => s.games.length > 0);
  return (
    <>
      <section className="mb-8 rounded-2xl border border-line bg-gradient-to-br from-bg-2 to-bg-3 p-6 sm:p-10">
        <p className="font-mono text-xs uppercase tracking-widest text-accent">NES · SNES · Game Boy · N64 · PlayStation · PSP</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">Retro consoles</h1>
        <p className="mt-3 max-w-xl text-fg-2">Classic console games running right in the browser. Pick one from the shelf, or play a game file from your own device.</p>
      </section>

      <h2 className="text-lg font-semibold tracking-tight">Play from your device</h2>
      <p className="mb-3 mt-1 text-sm text-fg-2">The file stays in your browser and is never uploaded. Use Save State and Load State in the player&apos;s menu bar; saves are kept in this browser.</p>
      <LocalPlayer />

      <h2 className="mt-10 text-lg font-semibold tracking-tight">On the shelf</h2>
      {systems.length === 0 ? (
        <p className="mt-2 text-sm text-fg-2">
          Nothing on the shelf yet. Add game files to <code className="font-mono text-fg">public/roms/&lt;system&gt;/</code> and restart the site.
        </p>
      ) : (
        systems.map((s) => (
          <section key={s.id} className="mt-5">
            <h3 className="font-mono text-xs uppercase tracking-widest text-accent">{s.name}</h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {s.games.map((g) => (
                <li key={g.file}>
                  <a href={`/retro/${s.id}/${encodeURIComponent(g.file)}`}
                    className="card-glow flex items-center justify-between rounded-xl border border-line bg-bg-2 px-4 py-3 transition">
                    <span className="truncate font-medium">{g.title}</span>
                    <span className="ml-3 shrink-0 text-xs text-fg-2">{formatSize(g.size)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
