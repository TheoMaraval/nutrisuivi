import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Mise en page d'une sous-page des Réglages : retour, titre, contenu en cartes. */
export function SettingsSubpage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Link
        to="/reglages"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-control px-2 text-sm font-semibold text-mut transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <ChevronLeft aria-hidden className="size-5" />
        Réglages
      </Link>
      <h1 className="font-head text-3xl font-extrabold tracking-tight">{title}</h1>
      {children}
    </main>
  );
}

/** Carte titrée d'une sous-page. */
export function SettingsCard({
  title,
  titleId,
  children,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-card"
    >
      <h2 id={titleId} className="font-head text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}
