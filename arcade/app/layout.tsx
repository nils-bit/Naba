import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { SearchBar } from "@/components/search-bar";
import { isAdmin } from "@/lib/admin";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Arcade", template: "%s · Arcade" },
  description: "Free browser games, new ones added every day.",
};

async function OwnerLink() {
  if (!(await isAdmin())) return null;
  return (
    <Link href="/hidden" className="rounded-full border border-hot/50 px-3 py-1.5 text-sm text-hot hover:bg-hot/10">Hidden</Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid size-8 place-items-center rounded-md bg-accent text-accent-ink font-mono text-sm font-bold">A</span>
              <span className="text-lg">Arcade</span>
            </Link>
            <Link href="/retro" className="rounded-full border border-line px-3 py-1.5 text-sm text-fg-2 hover:border-fg-2 hover:text-fg">Retro</Link>
            <Suspense fallback={null}>
              <OwnerLink />
            </Suspense>
            <div className="ml-auto w-full max-w-md">
              <Suspense fallback={null}>
                <SearchBar />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-fg-2">
          Games are provided by their publishers via GameMonetize and GamePix. New titles are pulled in automatically every hour.
        </footer>
      </body>
    </html>
  );
}
