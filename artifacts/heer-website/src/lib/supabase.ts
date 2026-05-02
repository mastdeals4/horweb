import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.",
  );
}

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      products: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          short_description: string | null;
          selling_price: number | null;
          category: string | null;
          sku: string | null;
          unit: string | null;
          image_url: string | null;
          images: string[] | null;
          specs: Record<string, string | number | boolean> | null;
          tags: string[] | null;
          show_on_website: boolean | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          url: string;
          alt_text: string | null;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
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
      invoices: {
        Row: {
          id: string;
          customer_id: string;
          invoice_number: string;
          total_amount: number;
          paid_amount: number;
          status: string;
          invoice_date: string;
          due_date: string | null;
          created_at: string;
        };
      };
      delivery_challans: {
        Row: {
          id: string;
          customer_id: string;
          challan_number: string;
          tracking_number: string | null;
          status: string;
          created_at: string;
        };
      };
      user_profiles: {
        Row: {
          id: string;
          email: string;
          role: string;
          name: string | null;
          phone: string | null;
          city: string | null;
          customer_type: "B2C" | "B2B" | null;
          pending_b2b: boolean | null;
          gst_number: string | null;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
};
