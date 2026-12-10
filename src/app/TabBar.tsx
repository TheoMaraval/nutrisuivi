import { CalendarDays, ChartColumn, History, Plus, Settings, type LucideIcon } from 'lucide-react';
import { Link, matchPath, useLocation } from 'react-router';
import { isIsoDate, type IsoDate } from '../domain/period';
import { useEntry } from '../features/entry/EntryProvider';
import { useToday } from '../features/shared/useToday';

interface Tab {
  to: string;
  label: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

const LEFT_TABS: Tab[] = [
  {
    to: '/',
    label: 'Jour',
    icon: CalendarDays,
    isActive: (p) => p === '/' || p.startsWith('/jour/'),
  },
  { to: '/historique', label: 'Historique', icon: History, isActive: (p) => p === '/historique' },
];
const RIGHT_TABS: Tab[] = [
  { to: '/bilan', label: 'Bilan', icon: ChartColumn, isActive: (p) => p === '/bilan' },
  {
    to: '/reglages',
    label: 'Réglages',
    icon: Settings,
    isActive: (p) => p === '/reglages' || p.startsWith('/reglages/'),
  },
];

/** Jour affiché par l'écran courant (un jour passé de `/jour/:date`), sinon aujourd'hui. */
export function viewedDay(pathname: string, today: IsoDate): IsoDate {
  const date = matchPath('/jour/:date', pathname)?.params.date;
  return date && isIsoDate(date) && date < today ? date : today;
}

function TabLink({ tab, pathname }: { tab: Tab; pathname: string }) {
  const active = tab.isActive(pathname);
  const Icon = tab.icon;
  return (
    <Link
      to={tab.to}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11px] font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to ${active ? 'bg-status-ok-bg text-status-ok-ink' : 'text-mut hover:text-ink'}`}
    >
      <Icon aria-hidden className="size-5" />
      {tab.label}
    </Link>
  );
}

/** Barre d'onglets flottante : Jour · Historique · [+] · Bilan · Réglages (spec §6). */
export function TabBar() {
  const { pathname } = useLocation();
  const today = useToday();
  const { openAdd } = useEntry();

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1 rounded-[28px] bg-card p-1.5 shadow-card ring-1 ring-line">
        {LEFT_TABS.map((tab) => (
          <TabLink key={tab.to} tab={tab} pathname={pathname} />
        ))}
        <button
          type="button"
          aria-label="Ajouter un repas"
          onClick={() => openAdd(viewedDay(pathname, today))}
          className="mx-auto -mt-7 grid size-14 cursor-pointer place-items-center rounded-full bg-linear-to-br from-cta-from to-cta-to text-on-cta shadow-card transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to motion-reduce:transition-none"
        >
          <Plus aria-hidden className="size-7" />
        </button>
        {RIGHT_TABS.map((tab) => (
          <TabLink key={tab.to} tab={tab} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
