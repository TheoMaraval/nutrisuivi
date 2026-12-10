import { z } from 'zod';
import type { Tolerances } from '../../domain/dayStatus';
import { EXTRA_NUTRIENTS, type ExtraNutrient } from '../../domain/nutrients';

/** Bornes de la contrainte SQL `profiles.tolerance_*_pct`. */
export const MIN_TOLERANCE = 1;
export const MAX_TOLERANCE = 50;

const tolerance = z
  .string()
  .trim()
  .min(1, 'Saisis une tolérance.')
  .regex(/^\d+$/, 'Nombre entier attendu.')
  .transform(Number)
  .pipe(
    z
      .number()
      .min(MIN_TOLERANCE, `${MIN_TOLERANCE} % minimum.`)
      .max(MAX_TOLERANCE, `${MAX_TOLERANCE} % maximum.`),
  );

/** React Hook Form donne `false` quand aucune case d'un groupe n'est cochée. */
const extras = z
  .union([z.array(z.enum(EXTRA_NUTRIENTS)), z.literal(false)])
  .transform((value): ExtraNutrient[] => (value === false ? [] : [...value]));

export const trackingSchema = z
  .object({ kcalPct: tolerance, macroPct: tolerance, extraNutrients: extras })
  .transform(
    ({
      kcalPct,
      macroPct,
      extraNutrients,
    }): { tolerances: Tolerances; extraNutrients: ExtraNutrient[] } => ({
      tolerances: { kcalPct, macroPct },
      extraNutrients: EXTRA_NUTRIENTS.filter((key) => extraNutrients.includes(key)),
    }),
  );

export type TrackingInput = z.input<typeof trackingSchema>;
export type TrackingOutput = z.output<typeof trackingSchema>;
