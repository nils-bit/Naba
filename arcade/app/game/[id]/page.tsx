import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameCard } from "@/components/game-card";
import { getGame, getRelated, slug } from "@/lib/games";
import { getHidden } from "@/lib/hidden";
import { isAdmin } from "@/lib/admin";
import { HideButton } from "@/components/hide-button";

export async function generateMetadata({ params }: PageProps<"/game/[id]">): Promise<Metadata> {
  const { id } = await params;
  const game = await getGame(id);
  return game
    ? { title: game.title, description: game.description.slice(0, 160), openGraph: { images: [game.thumb] } }
    : { title: "Game not found" };
}

async function Player({ params }: { params: PageProps<"/game/[id]">["params"] }) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();
  const [related, admin, hidden] = await Promise.all([getRelated(game), isAdmin(), getHidden()]);
  const ratio = game.width / game.height;
  return (
    <>
      <nav className="mb-4 text-sm text-fg-2">
        <Link href="/" className="hover:text-fg">Arcade</Link>
        <span className="mx-2">/</span>
        <Link href={`/?cat=${slug(game.category)}`} className="hover:text-fg">{game.category}</Link>
      </nav>
      <div
        className="w-full overflow-hidden rounded-2xl border border-line bg-black"
        style={{ aspectRatio: `${ratio > 2 ? 2 : ratio < 0.5 ? 0.5 : ratio}`, maxHeight: "80vh" }}
      >
        <iframe
          src={game.url}
          title={game.title}
          className="size-full"
          allow="fullscreen; autoplay; gamepad"
          referrerPolicy="origin"
        />
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{game.title}</h1>
            {admin && <HideButton id={game.id} hidden={hidden.includes(game.id)} />}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {game.tags.slice(0, 8).map((t) => (
              <Link key={t} href={`/?q=${encodeURIComponent(t)}`} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-2 hover:text-fg">
                {t}
              </Link>
            ))}
          </div>
          <p className="mt-4 max-w-2xl leading-relaxed text-fg-2">{game.description}</p>
          {game.instructions && (
            <div className="mt-6 rounded-xl border border-line bg-bg-2 p-4">
              <h2 className="font-mono text-xs uppercase tracking-widest text-accent">How to play</h2>
              <p className="mt-2 text-sm leading-relaxed text-fg-2">{game.instructions}</p>
            </div>
          )}
        </div>
        <aside>
          <h2 className="text-sm font-semibold">More {game.category}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {related.map((g) => <GameCard key={g.id} game={g} />)}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function GamePage({ params }: PageProps<"/game/[id]">) {
  return (
    <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-bg-2" />}>
      <Player params={params} />
    </Suspense>
  );
}
