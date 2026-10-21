import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { HideButton } from "@/components/hide-button";
import { isAdmin } from "@/lib/admin";
import { getHiddenGames } from "@/lib/games";

export const metadata: Metadata = { title: "Hidden games" };

async function List() {
  if (!(await isAdmin())) {
    return <p className="text-fg-2">This page is for the site owner.</p>;
  }
  const games = await getHiddenGames();
  if (games.length === 0) return <p className="text-fg-2">Nothing hidden. Hover a game and press Hide to remove it from the site.</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {games.map((g) => (
        <li key={g.id} className="flex items-center gap-3 rounded-xl border border-line bg-bg-2 p-2">
          <Image src={g.thumb} alt="" width={64} height={48} className="rounded object-cover" />
          <Link href={`/game/${g.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">{g.title}</Link>
          <HideButton id={g.id} hidden />
        </li>
      ))}
    </ul>
  );
}

export default function HiddenPage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Hidden games</h1>
      <p className="mb-6 mt-1 text-sm text-fg-2">Games you have removed from the site. Press Unhide to bring one back.</p>
      <Suspense fallback={null}>
        <List />
      </Suspense>
    </>
  );
}
