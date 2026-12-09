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
    tint: 'bg-[#ffefc7] text-[#92400e] dark:bg-[#f59e0b]/20 dark:text-[#fcd34d]',
    target: 'au petit-déjeuner',
    short: 'Petit-déj',
  },
  lunch: {
    icon: Sun,
    tint: 'bg-[#dff4fd] text-[#0369a1] dark:bg-[#0ea5e9]/20 dark:text-[#7dd3fc]',
    target: 'au déjeuner',
    short: 'Déjeuner',
  },
  snack: {
    icon: Apple,
    tint: 'bg-[#ffe7da] text-[#c2410c] dark:bg-[#ff8a5b]/20 dark:text-[#fdba74]',
    target: 'à la collation',
    short: 'Collation',
  },
  dinner: {
    icon: Moon,
    tint: 'bg-[#ede5ff] text-[#6d28d9] dark:bg-[#8b5cf6]/20 dark:text-[#c4b5fd]',
    target: 'au dîner',
    short: 'Dîner',
  },
});
