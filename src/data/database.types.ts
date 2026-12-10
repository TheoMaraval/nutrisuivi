export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      favorite_meals: {
        Row: {
          created_at: string;
          default_slot: string | null;
          id: string;
          items: NonNullable<Json>;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          default_slot?: string | null;
          id?: string;
          items?: NonNullable<Json>;
          name: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          default_slot?: string | null;
          id?: string;
          items?: NonNullable<Json>;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      food_catalog: {
        Row: {
          carbs: number;
          category: string;
          default_portion_g: number | null;
          fat: number;
          fiber: number | null;
          id: string;
          kcal: number;
          name: string;
          protein: number;
          salt: number | null;
          sat_fat: number | null;
          sugars: number | null;
        };
        ComputedFields: never;
        Insert: {
          carbs: number;
          category: string;
          default_portion_g?: number | null;
          fat: number;
          fiber?: number | null;
          id?: string;
          kcal: number;
          name: string;
          protein: number;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
        };
        Update: {
          carbs?: number;
          category?: string;
          default_portion_g?: number | null;
          fat?: number;
          fiber?: number | null;
          id?: string;
          kcal?: number;
          name?: string;
          protein?: number;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
        };
        Relationships: [];
      };
      foods: {
        Row: {
          archived: boolean;
          carbs: number;
          category: string;
          created_at: string;
          default_portion_g: number | null;
          fat: number;
          fiber: number | null;
          id: string;
          kcal: number;
          name: string;
          protein: number;
          salt: number | null;
          sat_fat: number | null;
          sugars: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          carbs: number;
          category: string;
          created_at?: string;
          default_portion_g?: number | null;
          fat: number;
          fiber?: number | null;
          id?: string;
          kcal: number;
          name: string;
          protein: number;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
          user_id?: string;
        };
        Update: {
          archived?: boolean;
          carbs?: number;
          category?: string;
          created_at?: string;
          default_portion_g?: number | null;
          fat?: number;
          fiber?: number | null;
          id?: string;
          kcal?: number;
          name?: string;
          protein?: number;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      goals: {
        Row: {
          carbs: number;
          created_at: string;
          effective_from: string;
          fat: number;
          fiber: number | null;
          id: string;
          kcal: number;
          protein: number;
          salt: number | null;
          sat_fat: number | null;
          sugars: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          carbs: number;
          created_at?: string;
          effective_from: string;
          fat: number;
          fiber?: number | null;
          id?: string;
          kcal: number;
          protein: number;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
          user_id?: string;
        };
        Update: {
          carbs?: number;
          created_at?: string;
          effective_from?: string;
          fat?: number;
          fiber?: number | null;
          id?: string;
          kcal?: number;
          protein?: number;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      meal_items: {
        Row: {
          carbs: number;
          created_at: string;
          fat: number;
          fiber: number | null;
          food_id: string | null;
          id: string;
          kcal: number;
          label: string;
          meal_id: string;
          overridden: string[];
          position: number;
          protein: number;
          quantity_g: number | null;
          salt: number | null;
          sat_fat: number | null;
          sugars: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          carbs: number;
          created_at?: string;
          fat: number;
          fiber?: number | null;
          food_id?: string | null;
          id?: string;
          kcal: number;
          label: string;
          meal_id: string;
          overridden?: string[];
          position?: number;
          protein: number;
          quantity_g?: number | null;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
          user_id?: string;
        };
        Update: {
          carbs?: number;
          created_at?: string;
          fat?: number;
          fiber?: number | null;
          food_id?: string | null;
          id?: string;
          kcal?: number;
          label?: string;
          meal_id?: string;
          overridden?: string[];
          position?: number;
          protein?: number;
          quantity_g?: number | null;
          salt?: number | null;
          sat_fat?: number | null;
          sugars?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meal_items_food_id_user_id_fkey';
            columns: ['food_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'foods';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'meal_items_meal_id_user_id_fkey';
            columns: ['meal_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'meals';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      meals: {
        Row: {
          created_at: string;
          eaten_on: string;
          id: string;
          name: string | null;
          slot: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          eaten_on: string;
          id?: string;
          name?: string | null;
          slot: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          eaten_on?: string;
          id?: string;
          name?: string | null;
          slot?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          consented_at: string;
          created_at: string;
          display_name: string | null;
          extra_nutrients: string[];
          tolerance_kcal_pct: number;
          tolerance_macro_pct: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          consented_at: string;
          created_at?: string;
          display_name?: string | null;
          extra_nutrients?: string[];
          tolerance_kcal_pct?: number;
          tolerance_macro_pct?: number;
          user_id: string;
        };
        Update: {
          consented_at?: string;
          created_at?: string;
          display_name?: string | null;
          extra_nutrients?: string[];
          tolerance_kcal_pct?: number;
          tolerance_macro_pct?: number;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      daily_summaries: {
        Args: { p_from: string; p_to: string };
        Returns: {
          carbs: number;
          day: string;
          entries_count: number;
          fat: number;
          fiber: number;
          kcal: number;
          protein: number;
          salt: number;
          sat_fat: number;
          sugars: number;
        }[];
      };
      delete_food: { Args: { p_id: string }; Returns: string };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      ping: { Args: Record<PropertyKey, never>; Returns: number };
      save_meal: {
        Args: {
          p_eaten_on: string;
          p_id: string;
          p_items: Json;
          p_name?: string;
          p_slot: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
