import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">404</p>
      <h1 className="mt-2 text-2xl font-bold">That game isn&apos;t here</h1>
      <p className="mt-2 text-fg-2">It may have been removed from the feed.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-ink">Back to the arcade</Link>
    </div>
  );
}
