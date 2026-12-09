import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { addDaysIso, fromIsoDate, type IsoDate } from '../../domain/period';

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sameYear(date: IsoDate, today: IsoDate): boolean {
  return date.slice(0, 4) === today.slice(0, 4);
}

/** « Mercredi 9 décembre », « Mardi 1er décembre » ; l'année quand elle diffère de celle d'aujourd'hui. */
export function longDate(date: IsoDate, today: IsoDate): string {
  const pattern = sameYear(date, today) ? 'EEEE do MMMM' : 'EEEE do MMMM yyyy';
  return capitalize(format(fromIsoDate(date), pattern, { locale: fr }));
}

/** « Semaine du 7 décembre », à partir du lundi de la semaine. */
export function weekLabel(start: IsoDate, today: IsoDate): string {
  const pattern = sameYear(start, today) ? 'do MMMM' : 'do MMMM yyyy';
  return `Semaine du ${format(fromIsoDate(start), pattern, { locale: fr })}`;
}

/** Titre de l'écran Jour. */
export function dayTitle(date: IsoDate, today: IsoDate): string {
  if (date === today) return 'Aujourd’hui';
  if (date === addDaysIso(today, -1)) return 'Hier';
  return longDate(date, today);
}

/** « L », « M », « M », « J »… */
export function weekdayInitial(date: IsoDate): string {
  return format(fromIsoDate(date), 'EEEEE', { locale: fr });
}

export function dayOfMonth(date: IsoDate): string {
  return format(fromIsoDate(date), 'd');
}

/** Adresse de l'écran Jour pour `date` : l'accueil pour aujourd'hui. */
export function dayPath(date: IsoDate, today: IsoDate): string {
  return date === today ? '/' : `/jour/${date}`;
}
