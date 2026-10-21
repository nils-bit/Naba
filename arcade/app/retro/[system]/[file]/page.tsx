import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Emulator } from "@/components/emulator";
import { BIOS, findRom, formatSize, systemInfo } from "@/lib/roms";

export async function generateMetadata({ params }: PageProps<"/retro/[system]/[file]">): Promise<Metadata> {
  const { system, file } = await params;
  const rom = findRom(system, decodeURIComponent(file));
  return { title: rom ? rom.title : "Game not found" };
}

async function Player({ params }: { params: PageProps<"/retro/[system]/[file]">["params"] }) {
  const { system, file } = await params;
  const rom = findRom(system, decodeURIComponent(file));
  const info = systemInfo(system);
  if (!rom || !info) notFound();
  return (
    <>
      <nav className="mb-4 text-sm text-fg-2">
        <Link href="/retro" className="hover:text-fg">Retro</Link>
        <span className="mx-2">/</span>
        <span>{info.name}</span>
      </nav>
      <Emulator core={info.core} gameUrl={`/roms/${rom.system}/${encodeURIComponent(rom.file)}`} name={rom.title} biosUrl={BIOS[rom.system]} />
      <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">{rom.title}</h1>
      <p className="mt-1 text-sm text-fg-2">{info.name} · {formatSize(rom.size)}</p>
    </>
  );
}

export default function RetroGamePage({ params }: PageProps<"/retro/[system]/[file]">) {
  return (
    <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-bg-2" />}>
      <Player params={params} />
    </Suspense>
  );
}
