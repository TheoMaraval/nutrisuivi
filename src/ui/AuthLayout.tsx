import type { ReactNode } from 'react';

/** Style des liens texte des écrans de compte. */
export const LINK_CLASS = 'font-semibold text-ink underline decoration-brand-to underline-offset-4';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Mise en page des écrans hors application : marque, titre, carte et pied de page. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 pb-10 pt-[max(env(safe-area-inset-top),2.5rem)]">
      <div>
        <p className="font-head text-lg font-extrabold tracking-tight">
          <span className="text-brand-to">Nutri</span>Suivi
        </p>
        <h1 className="mt-6 font-head text-3xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-mut">{subtitle}</p>}
      </div>
      <div className="rounded-card bg-card p-5 shadow-card">{children}</div>
      {footer && <div className="text-center text-sm text-mut">{footer}</div>}
    </main>
  );
}
