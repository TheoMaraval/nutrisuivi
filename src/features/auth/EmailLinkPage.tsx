import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { EmailLinkType } from '../../data/authRepo';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { useAuth } from './AuthProvider';
import { isEmailLinkType } from './emailLink';

export const INCOMPLETE_LINK = 'Ce lien est incomplet. Ouvre-le en entier ou redemande un email.';

interface LinkCopy {
  title: string;
  subtitle: string;
  action: string;
  /** Où aller si le lien a expiré ou déjà servi. */
  again: { to: string; label: string };
}

const COPY: Readonly<Record<EmailLinkType, LinkCopy>> = {
  email: {
    title: 'Confirme ton adresse',
    subtitle: 'Un dernier geste pour activer ton compte NutriSuivi.',
    action: 'Confirmer mon adresse',
    again: { to: '/connexion', label: 'Aller à la connexion' },
  },
  recovery: {
    title: 'Mot de passe oublié',
    subtitle: 'Confirme pour choisir ton nouveau mot de passe.',
    action: 'Choisir un nouveau mot de passe',
    again: { to: '/mot-de-passe-oublie', label: 'Redemander un lien' },
  },
};

/**
 * Lien reçu par email (`#/lien?token_hash=…&type=…`). Rien n'est validé à l'ouverture : un
 * analyseur de liens (Microsoft Safe Links) peut charger la page sans consommer le lien. Le clic
 * appelle `verifyOtp`, qui ouvre la session dans ce navigateur, quel qu'il soit.
 */
export function EmailLinkPage() {
  const { session } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const tokenHash = params.get('token_hash');
  const type = params.get('type');

  if (!tokenHash || !isEmailLinkType(type)) {
    return (
      <AuthLayout
        title="Lien incomplet"
        footer={
          <Link to="/connexion" className={LINK_CLASS}>
            Aller à la connexion
          </Link>
        }
      >
        <FormAlert tone="error">{INCOMPLETE_LINK}</FormAlert>
      </AuthLayout>
    );
  }

  const copy = COPY[type];
  // Copies rétrécies : la fonction ci-dessous ne revoit pas les gardes du `if`.
  const linkHash: string = tokenHash;
  const linkType: EmailLinkType = type;

  const confirm = async () => {
    setError(null);
    setPending(true);
    try {
      await getRepos().auth.verifyEmailLink(linkHash, linkType);
      // Réinitialisation : AuthProvider est déjà en mode récupération (PASSWORD_RECOVERY).
      void navigate(linkType === 'recovery' ? '/nouveau-mot-de-passe' : '/', { replace: true });
    } catch (caught) {
      setError(userMessage(caught));
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title={copy.title}
      subtitle={copy.subtitle}
      footer={
        <Link to={copy.again.to} className={LINK_CLASS}>
          {copy.again.label}
        </Link>
      }
    >
      <div className="flex flex-col gap-4">
        {session?.user.email && (
          <p className="rounded-control bg-track px-3.5 py-3 text-sm">
            Tu es connecté avec {session.user.email}. Si ce lien concerne un autre compte, tu
            basculeras sur celui-ci.
          </p>
        )}
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <Button loading={pending} onClick={() => void confirm()}>
          {copy.action}
        </Button>
      </div>
    </AuthLayout>
  );
}
