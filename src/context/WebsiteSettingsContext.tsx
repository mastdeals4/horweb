import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

export interface PublicWebsiteSettings {
  id: string;
  website_display_name: string;
  website_tagline: string;
  product_enquiry_phone: string;
  product_whatsapp: string;
  consultation_phone: string;
  consultation_whatsapp: string;
  public_contact_email: string;
  youtube_url: string | null;
  youtube_enabled: boolean;
  facebook_url: string | null;
  facebook_enabled: boolean;
  instagram_url: string | null;
  instagram_enabled: boolean;
  whatsapp_url: string | null;
  whatsapp_enabled: boolean;
  updated_at?: string | null;
}

export const DEFAULT_PUBLIC_WEBSITE_SETTINGS: PublicWebsiteSettings = {
  id: "house-of-remedies",
  website_display_name: "House of Remedies by Prachi Fulfagar",
  website_tagline: "Authentic Vastu Remedies, Healing Crystals & Holistic Wellness",
  product_enquiry_phone: "+91 77700 01302",
  product_whatsapp: "+91 77700 01302",
  consultation_phone: "+91 82752 67680",
  consultation_whatsapp: "+91 82752 67680",
  public_contact_email: "hello@houseofremedies.in",
  youtube_url: null,
  youtube_enabled: false,
  facebook_url: null,
  facebook_enabled: false,
  instagram_url: null,
  instagram_enabled: false,
  whatsapp_url: null,
  whatsapp_enabled: false,
};

export function isValidExternalUrl(url: string | null | undefined): url is string {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

export function formatWaHref(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

interface WebsiteSettingsContextValue {
  settings: PublicWebsiteSettings;
  loading: boolean;
}

const WebsiteSettingsContext = createContext<WebsiteSettingsContextValue>({
  settings: DEFAULT_PUBLIC_WEBSITE_SETTINGS,
  loading: true,
});

export function WebsiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicWebsiteSettings>(
    DEFAULT_PUBLIC_WEBSITE_SETTINGS,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data, error } = await supabase
          .from("public_website_settings")
          .select("*")
          .maybeSingle();

        if (!cancelled && !error && data) {
          const row = data as Partial<PublicWebsiteSettings>;
          setSettings({
            ...DEFAULT_PUBLIC_WEBSITE_SETTINGS,
            ...row,
            website_display_name:
              row.website_display_name?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.website_display_name,
            website_tagline:
              row.website_tagline?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.website_tagline,
            product_enquiry_phone:
              row.product_enquiry_phone?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.product_enquiry_phone,
            product_whatsapp:
              row.product_whatsapp?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.product_whatsapp,
            consultation_phone:
              row.consultation_phone?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.consultation_phone,
            consultation_whatsapp:
              row.consultation_whatsapp?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.consultation_whatsapp,
            public_contact_email:
              row.public_contact_email?.trim() ||
              DEFAULT_PUBLIC_WEBSITE_SETTINGS.public_contact_email,
          });
        }
      } catch {
        // Keep safe defaults when public_website_settings is unavailable.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <WebsiteSettingsContext.Provider value={{ settings, loading }}>
      {children}
    </WebsiteSettingsContext.Provider>
  );
}

export function useWebsiteSettings() {
  return useContext(WebsiteSettingsContext);
}
