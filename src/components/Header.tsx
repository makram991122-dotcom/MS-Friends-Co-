import { Menu, Phone, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import type { ContactSettings } from '../types.ts';
import { BrandMark, formatWhatsAppNumber } from './BrandMark.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

export type ActiveView = 'store' | 'orders' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  contact: ContactSettings;
}

export function Header({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  contact,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: ActiveView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <div className="sticky top-0 z-40 bg-white border-b border-slate-200">
      {/* Prominent brand & domain bar at the top of every screen */}
      <div className="bg-[#0A2540] text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              MS Friends &amp; Co
            </span>
            <span className="font-mono text-emerald-300 whitespace-nowrap shrink-0">
              · msfriendsandco.com
            </span>
            <span className="hidden md:inline text-slate-300 truncate">
              · License {contact.licenseNumber}
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <PWAInstallButton compact />
            <a
              href={`tel:${contact.phone}`}
              className="hover:text-emerald-300 transition-colors whitespace-nowrap flex items-center gap-1"
            >
              <Phone className="w-3 h-3" />
              <span className="font-mono tabular-nums">{contact.phone}</span>
            </a>
            <a
              href={`https://wa.me/${formatWhatsAppNumber(contact.whatsapp)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline hover:text-emerald-300 transition-colors whitespace-nowrap"
            >
              WhatsApp Support
            </a>
          </div>
        </div>
      </div>

      {/* Main 3-zone header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('store', 'top')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-md cursor-pointer"
          aria-label="MS Friends & Co Home"
        >
          <BrandMark />
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleLinkClick('store', 'top')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeView === 'store'
                ? 'text-[#0A2540] border-emerald-600 font-semibold'
                : 'border-transparent hover:text-[#0A2540]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('store', 'medicines-catalog')}
            className="py-1 border-b-2 border-transparent hover:text-[#0A2540] hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Medicines
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('store', 'categories-section')}
            className="py-1 border-b-2 border-transparent hover:text-[#0A2540] hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('orders')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeView === 'orders'
                ? 'text-[#0A2540] border-emerald-600 font-semibold'
                : 'border-transparent hover:text-[#0A2540]'
            }`}
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeView === 'admin'
                ? 'text-[#0A2540] border-emerald-600 font-semibold'
                : 'border-transparent hover:text-[#0A2540]'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-10 rounded-lg bg-[#0A2540] hover:bg-[#133863] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
            <span>Cart</span>
            <span className="font-mono tabular-nums bg-emerald-600 text-white px-1.5 py-0.5 rounded text-xs font-semibold">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleLinkClick('store', 'top')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('store', 'medicines-catalog')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Medicines Catalog
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('store', 'categories-section')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('orders')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Track Order &amp; History
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#0A2540] bg-slate-50 hover:bg-slate-100 cursor-pointer"
          >
            Admin Dashboard
          </button>
        </div>
      )}
    </div>
  );
}
