/** Onglet prévu par la spec mais livré par un plan suivant. */
export function ComingSoonPage({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">{title}</h1>
      <div className="rounded-card bg-card p-5 shadow-card">
        <p className="font-head text-lg font-bold">Bientôt disponible</p>
        <p className="mt-1 text-sm text-mut">{description}</p>
      </div>
    </main>
  );
}
