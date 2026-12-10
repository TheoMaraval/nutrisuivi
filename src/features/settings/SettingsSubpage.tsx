import { ChevronLeft } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

/** État à poser sur tout lien vers une sous-page : son lien de retour recule au lieu d'empiler une étape. */
export function backState(to: string) {
  return { backTo: to };
}

/** Mise en page d'une sous-page des Réglages : retour, titre, contenu en cartes. */
export function SettingsSubpage({
  title,
  back = { to: '/reglages', label: 'Réglages' },
  children,
}: {
  title: string;
  /**
   * Lien de retour ; par défaut le sommaire des Réglages. Les liens qui mènent ici posent
   * `state={backState(back.to)}` pour que le retour recule au lieu d'empiler une étape.
   */
  back?: { to: string; label: string };
  children: ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  // Venu de la page de retour (état posé par son lien) : on recule au lieu d'empiler une étape.
  const cameFromBack = (location.state as { backTo?: unknown } | null)?.backTo === back.to;
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Link
        to={back.to}
        replace
        onClick={(event) => {
          if (
            !cameFromBack ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          void navigate(-1);
        }}
        className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-control px-2 text-sm font-semibold text-mut transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <ChevronLeft aria-hidden className="size-5" />
        {back.label}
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
  titleRef,
  children,
}: {
  title: string;
  titleId: string;
  /** Rend le titre focalisable par programme (déplacer le focus après une action). */
  titleRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-card"
    >
      <h2
        id={titleId}
        ref={titleRef}
        tabIndex={titleRef ? -1 : undefined}
        className="font-head text-lg font-bold outline-none"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
