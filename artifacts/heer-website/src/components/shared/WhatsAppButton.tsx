import { MessageCircle } from "lucide-react";

export function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/918275267680"
      target="_blank"
      rel="noopener noreferrer"
      data-testid="button-whatsapp-sticky"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#25D366] text-white rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 px-4 py-3"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle className="w-5 h-5 fill-white" />
      <span className="font-accent text-sm font-medium hidden sm:block">WhatsApp Us</span>
    </a>
  );
}
