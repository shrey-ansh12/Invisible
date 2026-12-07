import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center">
      <p className="caption-3 uppercase tracking-widest text-teal-400">
        404 Page Not Found
      </p>
      <h1 className="heading-2 mt-3 max-w-[680px] text-[var(--text-primary)]">
        This page stays invisible
      </h1>
      <p className="body-3 mt-4 max-w-[480px] text-[var(--text-secondary)]">
        The route you opened does not exist. Return to the main sanctuary to
        explore private community matching and inclusion maps.
      </p>
      <Link
        href="/"
        className="button-md mt-6 inline-flex items-center rounded-lg bg-teal-500 px-3 py-2 text-black transition-opacity duration-300 hover:opacity-90"
      >
        Return home
      </Link>
    </main>
  );
}
