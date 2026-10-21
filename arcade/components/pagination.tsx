import Link from "next/link";

export function Pagination({ page, pages, q, cat }: { page: number; pages: number; q?: string; cat?: string }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (cat) s.set("cat", cat);
    if (p > 1) s.set("page", String(p));
    return s.size ? `/?${s}` : "/";
  };
  const btn = "rounded-full border border-line bg-bg-2 px-4 py-2 text-sm hover:border-fg-2";
  return (
    <div className="mt-8 flex items-center justify-center gap-3 text-sm">
      {page > 1 ? <Link href={href(page - 1)} className={btn}>← Previous</Link> : <span className={`${btn} opacity-40`}>← Previous</span>}
      <span className="text-fg-2">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className={btn}>Next →</Link> : <span className={`${btn} opacity-40`}>Next →</span>}
    </div>
  );
}
