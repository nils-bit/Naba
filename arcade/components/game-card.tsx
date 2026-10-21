import Image from "next/image";
import Link from "next/link";
import type { Game } from "@/lib/games";
import { HideButton } from "@/components/hide-button";

export function GameCard({ game, isNew, admin }: { game: Game; isNew?: boolean; admin?: boolean }) {
  return (
    <Link
      href={`/game/${game.id}`}
      className="card-glow group relative block overflow-hidden rounded-xl border border-line bg-bg-2 transition"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={game.thumb}
          alt=""
          fill
          sizes="(min-width: 1280px) 200px, (min-width: 768px) 25vw, 50vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        {admin && <HideButton id={game.id} compact />}
        {isNew && (
          <span className="absolute left-2 top-2 rounded bg-hot px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">New</span>
        )}
      </div>
      <div className="p-3">
        <h3 className="truncate text-sm font-medium">{game.title}</h3>
        <p className="mt-0.5 text-xs text-fg-2">{game.category}</p>
      </div>
    </Link>
  );
}
