import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Instagram, Facebook, Youtube, MessageCircle } from "lucide-react";
import {
  formatTelHref,
  formatWaHref,
  isValidExternalUrl,
  useWebsiteSettings,
} from "@/context/WebsiteSettingsContext";
import { HeerLotusLogo } from "@/components/shared/HeerIcons";

export function Footer() {
  const { settings } = useWebsiteSettings();
  const showYoutube = settings.youtube_enabled && isValidExternalUrl(settings.youtube_url);
  const showFacebook = settings.facebook_enabled && isValidExternalUrl(settings.facebook_url);
  const showInstagram = settings.instagram_enabled && isValidExternalUrl(settings.instagram_url);
  const whatsappHref =
    settings.whatsapp_enabled && isValidExternalUrl(settings.whatsapp_url)
      ? settings.whatsapp_url
      : formatWaHref(settings.product_whatsapp);

  return (
    <footer className="bg-heer-text text-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 bg-heer-cream rounded-full flex items-center justify-center shrink-0 border border-heer-gold/40">
                <HeerLotusLogo className="w-7 h-5" />
              </div>
              <div>
                <p className="font-heading font-semibold text-base leading-tight text-white">House of Remedies</p>
                <p className="font-accent text-heer-gold-light text-[10px] uppercase tracking-widest">by Prachi Fulfagar</p>
              </div>
            </div>
            <p className="font-body text-gray-400 text-sm leading-relaxed mb-4">
              {settings.website_tagline}
            </p>
            <div className="flex items-center gap-3" data-testid="footer-social-links">
              {showYoutube && (
                <a
                  href={settings.youtube_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-heer-terra transition-colors"
                  aria-label="YouTube"
                  data-testid="footer-social-youtube"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              {showInstagram && (
                <a
                  href={settings.instagram_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-heer-terra transition-colors"
                  aria-label="Instagram"
                  data-testid="footer-social-instagram"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {showFacebook && (
                <a
                  href={settings.facebook_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-heer-terra transition-colors"
                  aria-label="Facebook"
                  data-testid="footer-social-facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-green-600 transition-colors"
                aria-label="WhatsApp"
                data-testid="footer-social-whatsapp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-heading text-base font-semibold mb-4">Explore</h4>
            <ul className="space-y-2.5">
              {[
                { label: "Home", to: "/" },
                { label: "All Products", to: "/products" },
                { label: "Vastu Guide", to: "/vastu-guide" },
                { label: "Blog", to: "/blog" },
                { label: "About Us", to: "/about" },
                { label: "Contact Us", to: "/contact" },
                { label: "My Account", to: "/account" },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="font-body text-sm text-gray-400 hover:text-heer-gold transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-heading text-base font-semibold mb-4">Policies</h4>
            <ul className="space-y-2.5">
              {[
                { label: "Privacy Policy", to: "/privacy-policy" },
                { label: "Terms & Conditions", to: "/terms" },
                { label: "Refund & Return Policy", to: "/refund-policy" },
                { label: "Shipping Policy", to: "/shipping-policy" },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="font-body text-sm text-gray-400 hover:text-heer-gold transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-base font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5 font-body text-sm text-gray-400">
                <Phone className="w-4 h-4 text-heer-gold shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-gray-500">Product Enquiries</span>
                    <a href={formatTelHref(settings.product_enquiry_phone)} className="hover:text-heer-gold transition-colors">
                      {settings.product_enquiry_phone}
                    </a>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-gray-500">Vastu Consultations</span>
                    <a href={formatTelHref(settings.consultation_phone)} className="hover:text-heer-gold transition-colors">
                      {settings.consultation_phone}
                    </a>
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-2.5 font-body text-sm text-gray-400">
                <Mail className="w-4 h-4 text-heer-gold shrink-0" />
                <a href={`mailto:${settings.public_contact_email}`} className="hover:text-heer-gold transition-colors">
                  {settings.public_contact_email}
                </a>
              </li>
              <li className="flex items-start gap-2.5 font-body text-sm text-gray-400">
                <MapPin className="w-4 h-4 text-heer-gold shrink-0 mt-0.5" />
                <span>Pune, Maharashtra, India</span>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-body text-xs text-gray-500">
            © {new Date().getFullYear()} House of Remedies by HEER. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="font-body text-xs text-gray-500 hover:text-gray-300 transition-colors">Privacy</Link>
            <Link to="/terms" className="font-body text-xs text-gray-500 hover:text-gray-300 transition-colors">Terms</Link>
            <Link to="/refund-policy" className="font-body text-xs text-gray-500 hover:text-gray-300 transition-colors">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
