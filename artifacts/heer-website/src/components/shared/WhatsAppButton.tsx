import { MessageCircle } from "lucide-react";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";

export function WhatsAppButton() {
  const { settings } = useWebsiteSettings();

  return (
    <a
      href={formatWaHref(settings.product_whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="button-whatsapp-sticky"
      style={{
        bottom: "calc(56px + env(safe-area-inset-bottom) + 12px)",
      }}
      className="fixed md:!bottom-6 right-4 md:right-6 z-50 flex items-center gap-2 bg-[#25D366] text-white rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 px-3.5 py-2.5 md:px-4 md:py-3"
      aria-label="Chat on WhatsApp for product enquiries"
    >
      <MessageCircle className="w-5 h-5 fill-white" />
      <span className="font-accent text-sm font-medium hidden sm:block">WhatsApp Us</span>
    </a>
  );
}
