import Link from "next/link";
import { getCategories } from "@/lib/games";

export async function CategoryNav({ active, q }: { active?: string; q?: string }) {
  const cats = await getCategories();
  const href = (cat?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (cat) p.set("cat", cat);
    return p.size ? `/?${p}` : "/";
  };
  const cls = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm transition ${
      on ? "border-accent bg-accent text-accent-ink font-medium" : "border-line bg-bg-2 text-fg-2 hover:border-fg-2 hover:text-fg"
    }`;
  return (
    <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Categories">
      <Link href={href()} className={cls(!active)}>All</Link>
      {cats.map((c) => (
        <Link key={c.slug} href={href(c.slug)} className={cls(active === c.slug)}>
          {c.name}
        </Link>
      ))}
    </nav>
  );
}
