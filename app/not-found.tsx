import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs uppercase tracking-[0.28em] text-muted">404</p>
      <h1 className="font-display mt-4 text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
        Page introuvable
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted sm:text-base">
        Cette page n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        href="/fr"
        className="mt-8 inline-flex min-h-11 items-center justify-center bg-foreground px-8 py-3 text-xs uppercase tracking-[0.2em] text-background transition-opacity hover:opacity-80"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
