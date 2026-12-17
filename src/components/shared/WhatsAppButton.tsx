import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { HeerWhatsAppIcon } from "@/components/shared/HeerIcons";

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
      className="fixed md:!bottom-6 right-4 md:right-6 z-50 flex items-center gap-2 bg-heer-terra text-white border border-heer-gold/55 rounded-full shadow-[0_8px_24px_rgba(81,40,63,0.28)] hover:bg-heer-terra-dark hover:shadow-xl hover:scale-[1.03] transition-all duration-200 px-3.5 py-2.5 md:px-4 md:py-2.5"
      aria-label="Chat on WhatsApp for product enquiries"
    >
      <HeerWhatsAppIcon className="w-4 h-4 text-heer-gold-light shrink-0" />
      <span className="font-accent text-xs md:text-sm font-medium tracking-wide hidden sm:block">WhatsApp Us</span>
    </a>
  );
}
