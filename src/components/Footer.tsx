import { Mail, MessageCircle, Phone } from 'lucide-react';
import type { ContactSettings, MedicineCategory } from '../types.ts';
import { MEDICINE_CATEGORIES } from '../types.ts';
import { BrandMark, formatWhatsAppNumber } from './BrandMark.tsx';
import type { ActiveView } from './Header.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface FooterProps {
  contact: ContactSettings;
  onSelectCategory: (category: MedicineCategory) => void;
  onNavigate: (view: ActiveView, sectionId?: string) => void;
}

export function Footer({ contact, onSelectCategory, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0A2540] text-white border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Brand & Mandatory Contact Block */}
        <div className="space-y-4">
          <BrandMark light />
          <div className="space-y-1.5 text-sm text-slate-300 pt-1">
            <p className="font-semibold text-white">MS Friends &amp; Co</p>
            <p className="font-mono text-emerald-300">msfriendsandco.com</p>
            <p>Contact: {contact.phone}</p>
            <p>Email: {contact.email}</p>
            <p className="text-xs text-slate-400 pt-1">{contact.address}</p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href={`tel:${contact.phone}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-[#0A2540] hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>CALL NOW</span>
            </a>
            <a
              href={`https://wa.me/${formatWhatsAppNumber(contact.whatsapp)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WHATSAPP US</span>
            </a>
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/25 hover:bg-white/10 text-white text-xs font-semibold transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>SEND EMAIL</span>
            </a>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-white">Medicine Categories</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-300">
            {MEDICINE_CATEGORIES.map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="text-left hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Medical Compliance & Quick Links */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-white">
            Compliance &amp; Customer Care
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            MS Friends &amp; Co lists verified pharmaceutical products only. Prescription-only medicines (Rx) require a valid physician prescription before dispatch. Always review pack safety labeling and consult a licensed physician or pharmacist.
          </p>
          <div className="pt-1">
            <PWAInstallButton />
          </div>
          <div className="flex flex-wrap gap-4 pt-2 text-xs text-emerald-300">
            <button
              type="button"
              onClick={() => onNavigate('store', 'medicines-catalog')}
              className="hover:underline cursor-pointer"
            >
              Browse Catalog
            </button>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="hover:underline cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:underline cursor-pointer"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} MS Friends &amp; Co · msfriendsandco.com · All Rights Reserved
          </span>
          <span className="font-mono">
            Contact: {contact.phone} · Email: {contact.email}
          </span>
        </div>
      </div>
    </footer>
  );
}
