import { Link, useLocation, useNavigate } from 'react-router';
import { LINK_CLASS } from '../../ui/AuthLayout';

const SECTIONS = [
  {
    title: 'Données conservées',
    body: 'Ton email (vérifié à l’inscription par un lien de confirmation) et ton profil (prénom si tu le donnes, tolérances, nutriments suivis en plus, date de ton consentement), tes objectifs, tes aliments personnels, tes repas et leurs aliments, et tes repas favoris. Ce sont des données de santé. Supabase Auth garde aussi des journaux techniques de connexion (adresse IP, dates de connexion).',
  },
  {
    title: 'Pourquoi',
    body: 'Uniquement pour te montrer ta progression et tes bilans. Aucune publicité, aucun traceur, aucun partage avec d’autres personnes.',
  },
  {
    title: 'Où',
    body: 'Tes données sont dans une base Supabase hébergée dans l’Union européenne (Paris). Chaque compte ne voit que ses propres données, ce que la base impose elle-même. L’app est une page servie par GitHub Pages (GitHub, États-Unis) : comme tout hébergeur web, GitHub reçoit l’adresse IP des visiteurs, mais aucune de tes données nutritionnelles. Les emails de confirmation et de réinitialisation partent par Brevo (France), qui reçoit ton adresse email.',
  },
  {
    title: 'Combien de temps',
    body: 'Jusqu’à la suppression de ton compte. La suppression efface définitivement toutes tes données. Les journaux techniques de Supabase et de Brevo (connexions, envois d’emails) sont conservés un temps limité par ces services.',
  },
  {
    title: 'Tes droits',
    body: 'Dans Réglages › Compte, tu peux exporter toutes tes données (JSON ou CSV) et supprimer ton compte. La suppression efface définitivement toutes tes données et retire ton consentement. Pour toute question, écris au propriétaire de l’app.',
  },
] as const;

export function PrivacyPage() {
  const navigate = useNavigate();
  // `default` : page ouverte directement (nouvel onglet, lien externe) — rien à quoi revenir dans l'app.
  const hasHistory = useLocation().key !== 'default';
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 pb-10 pt-[max(env(safe-area-inset-top),2rem)]">
      <Link
        to="/"
        className={`self-start text-sm ${LINK_CLASS}`}
        onClick={(event) => {
          if (
            !hasHistory ||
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
      >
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
