import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.",
  );
}

export const supabase: SupabaseClient<Database> = createClient<Database>(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      products: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          selling_price: number | null;
          category: string | null;
          sku: string | null;
          unit: string | null;
          image_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          name: string | null;
          sku: string | null;
          selling_price: number | null;
          is_active: boolean;
        };
      };
      product_web_meta: {
        Row: {
          id: string;
          product_id: string;
          slug: string;
          tagline: string | null;
          vastu_direction: string[] | null;
          vastu_benefit: string[] | null;
          placement_note: string | null;
          where_to_use: string | null;
          expected_results: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          product_id: string;
          slug: string;
          tagline?: string | null;
          vastu_direction?: string[] | null;
          vastu_benefit?: string[] | null;
          placement_note?: string | null;
          where_to_use?: string | null;
          expected_results?: string | null;
          is_published?: boolean;
        };
      };
      customers: {
        Row: {
          id: string;
          name: string;
          email: string | null;
          phone: string | null;
          city: string | null;
          created_at: string;
        };
      };
      customer_rate_cards: {
        Row: {
          id: string;
          customer_id: string;
          product_id: string;
          rate: number;
        };
      };
      settings: {
        Row: {
          key: string;
          value: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: string;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: string;
          updated_at?: string;
        };
      };
      inquiry_leads: {
        Row: {
          id: string;
          name: string;
          phone: string;
          email: string | null;
          product_id: string | null;
          product_name: string | null;
          message: string | null;
          status: "new" | "contacted" | "closed";
          source: string;
          created_at: string;
        };
        Insert: {
          name: string;
          phone: string;
          email?: string | null;
          product_id?: string | null;
          product_name?: string | null;
          message?: string | null;
          status?: "new" | "contacted" | "closed";
          source?: string;
        };
      };
      sales_orders: {
        Row: {
          id: string;
          customer_id: string;
          total_amount: number;
          status: string;
          created_at: string;
        };
      };
      user_profiles: {
        Row: {
          id: string;
          email: string;
          role: string;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
};
