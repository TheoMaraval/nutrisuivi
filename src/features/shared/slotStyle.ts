import { Apple, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react';
import type { MealSlot } from '../../domain/slots';

export interface SlotStyle {
  icon: LucideIcon;
  /** Pastille de l'icône, clair et sombre. L'icône est toujours accompagnée du nom du moment. */
  tint: string;
  /** Fin du bouton principal : « Ajouter au petit-déjeuner ». */
  target: string;
  /** Libellé court des pastilles de choix. */
  short: string;
}

export const SLOT_STYLE: Readonly<Record<MealSlot, SlotStyle>> = Object.freeze({
  breakfast: {
    icon: Sunrise,
    tint: 'bg-slot-breakfast-bg text-slot-breakfast-ink',
    target: 'au petit-déjeuner',
    short: 'Petit-déj',
  },
  lunch: {
    icon: Sun,
    tint: 'bg-slot-lunch-bg text-slot-lunch-ink',
    target: 'au déjeuner',
    short: 'Déjeuner',
  },
  snack: {
    icon: Apple,
    tint: 'bg-slot-snack-bg text-slot-snack-ink',
    target: 'à la collation',
    short: 'Collation',
  },
  dinner: {
    icon: Moon,
    tint: 'bg-slot-dinner-bg text-slot-dinner-ink',
    target: 'au dîner',
    short: 'Dîner',
  },
});
