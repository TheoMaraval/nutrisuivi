import { Link } from 'react-router';
import { LINK_CLASS } from '../../ui/AuthLayout';

const SECTIONS = [
  {
    title: 'Données conservées',
    body: 'Ton email, ton prénom si tu le donnes, tes objectifs, tes aliments, tes repas et tes favoris, ainsi que la date de ton consentement. Ce sont des données de santé.',
  },
  {
    title: 'Pourquoi',
    body: 'Uniquement pour te montrer ta progression et tes bilans. Aucune publicité, aucun traceur, aucun partage avec d’autres personnes.',
  },
  {
    title: 'Où',
    body: 'Dans une base Supabase hébergée dans l’Union européenne (Paris). Chaque compte ne voit que ses propres données, ce que la base impose elle-même.',
  },
  {
    title: 'Combien de temps',
    body: 'Jusqu’à la suppression de ton compte. La suppression efface définitivement toutes tes données.',
  },
  {
    title: 'Tes droits',
    body: 'Tu peux à tout moment retirer ton consentement en supprimant ton compte, exporter toutes tes données ou les supprimer depuis Réglages › Compte, ou en écrivant au propriétaire de l’app.',
  },
] as const;

export function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 pb-10 pt-[max(env(safe-area-inset-top),2rem)]">
      <Link to="/" className={`self-start text-sm ${LINK_CLASS}`}>
        Retour
      </Link>
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Confidentialité</h1>
      {SECTIONS.map(({ title, body }) => (
        <section key={title} className="rounded-card bg-card p-5 shadow-card">
          <h2 className="font-head text-lg font-bold">{title}</h2>
          <p className="mt-1.5 leading-relaxed text-mut">{body}</p>
        </section>
      ))}
    </main>
  );
}
