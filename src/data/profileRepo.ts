import type { Tolerances } from '../domain/dayStatus';
import { EXTRA_NUTRIENTS, type ExtraNutrient } from '../domain/nutrients';
import type { Database } from './database.types';
import { unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ProfileRowUpdate = Database['public']['Tables']['profiles']['Update'];

export interface Profile {
  userId: string;
  displayName: string | null;
  tolerances: Tolerances;
  extraNutrients: ExtraNutrient[];
  consentedAt: string;
}

export interface ProfileUpdate {
  tolerances?: Tolerances;
  extraNutrients?: readonly ExtraNutrient[];
}

function isExtraNutrient(value: string): value is ExtraNutrient {
  return (EXTRA_NUTRIENTS as readonly string[]).includes(value);
}

export function toProfile(row: ProfileRow): Profile {
  return {
    userId: row.user_id,
    displayName: row.display_name,
    tolerances: { kcalPct: row.tolerance_kcal_pct, macroPct: row.tolerance_macro_pct },
    extraNutrients: row.extra_nutrients.filter(isExtraNutrient),
    consentedAt: row.consented_at,
  };
}

export function createProfileRepo(client: AppSupabaseClient) {
  return {
    /** La RLS ne laisse voir que le profil de l'utilisateur connecté. */
    async get(): Promise<Profile> {
      return toProfile(unwrap(await client.from('profiles').select('*').single()));
    },

    /**
     * Le filtre `user_id` est obligatoire : Supabase refuse un UPDATE sans WHERE (safeupdate),
     * la RLS restreint ensuite aux lignes de l'utilisateur.
     */
    async update(userId: string, patch: ProfileUpdate): Promise<Profile> {
      const row: ProfileRowUpdate = {};
      if (patch.tolerances) {
        row.tolerance_kcal_pct = patch.tolerances.kcalPct;
        row.tolerance_macro_pct = patch.tolerances.macroPct;
      }
      if (patch.extraNutrients) row.extra_nutrients = [...patch.extraNutrients];
      return toProfile(
        unwrap(await client.from('profiles').update(row).eq('user_id', userId).select().single()),
      );
    },
  };
}

export type ProfileRepo = ReturnType<typeof createProfileRepo>;
