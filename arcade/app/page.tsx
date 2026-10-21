import { Suspense } from "react";
import { CategoryNav } from "@/components/category-nav";
import { GameCard } from "@/components/game-card";
import { Pagination } from "@/components/pagination";
import { searchGames, PAGE_SIZE } from "@/lib/games";
import { isAdmin } from "@/lib/admin";

const NEW_COUNT = 24;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

async function Results({ q, cat, page }: { q?: string; cat?: string; page: number }) {
  const [r, admin] = await Promise.all([searchGames({ q, cat, page }), isAdmin()]);
  const filtered = Boolean(q || cat);
  return (
    <>
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          {q ? `Results for “${q}”` : cat ? r.games[0]?.category ?? "Games" : "All games"}
        </h2>
        <span className="text-sm text-fg-2">{r.total.toLocaleString("en")} games</span>
      </div>
      {r.games.length === 0 ? (
        <p className="mt-10 text-center text-fg-2">No games match. Try another word.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {r.games.map((g, i) => (
            <GameCard key={g.id} game={g} admin={admin} isNew={!filtered && r.page === 1 && i < NEW_COUNT} />
          ))}
        </div>
      )}
      <Pagination page={r.page} pages={r.pages} q={q} cat={cat} />
    </>
  );
}

function Skeleton() {
  return (
    <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: PAGE_SIZE / 2 }, (_, i) => (
        <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-bg-2" />
      ))}
    </div>
  );
}

async function Library({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim() || undefined;
  const cat = first(sp.cat) || undefined;
  const page = Math.max(1, Number(first(sp.page)) || 1);
  return (
    <>
      {!q && !cat && page === 1 && <Hero />}
      <CategoryNav active={cat} q={q} />
      <section className="mt-6">
        <Results q={q} cat={cat} page={page} />
      </section>
    </>
  );
}

function Hero() {
  return (
    <section className="mb-8 rounded-2xl border border-line bg-gradient-to-br from-bg-2 to-bg-3 p-6 sm:p-10">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">Free · No sign-up · Play instantly</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">Pick a game. Press play.</h1>
      <p className="mt-3 max-w-xl text-fg-2">
        Thousands of browser games, with new ones arriving every hour. The freshest are marked <span className="rounded bg-hot px-1 text-[10px] font-bold uppercase text-white">New</span>.
      </p>
    </section>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Library searchParams={searchParams} />
    </Suspense>
  );
}
