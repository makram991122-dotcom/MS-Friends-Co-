import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchProducts, fetchSiteSettings } from './api.ts';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { formatWhatsAppNumber } from './components/BrandMark.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Header, type ActiveView } from './components/Header.tsx';
import { OrderTracker } from './components/OrderTracker.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import {
  MEDICINE_CATEGORIES,
  type CartItem,
  type MedicineCategory,
  type Order,
  type Product,
  type SiteSettings,
} from './types.ts';

const INITIAL_SETTINGS: SiteSettings = {
  banner: {
    eyebrow: 'DRAP-Compliant Licensed Dispensing · msfriendsandco.com',
    headline: 'Verified Pharmaceutical Care Delivered With Clinical Precision',
    subheadline:
      'MS Friends & Co supplies quality-assured tablets, capsules, syrups, sterile injectables, and medical equipment directly from licensed distributors across Pakistan.',
    primaryCtaText: 'Browse Medicines',
    promoNotice:
      'Free delivery on orders above PKR 3,000 · Valid prescription required for Rx-classified medicines',
    freeDeliveryThresholdPkr: 3000,
    deliveryFeePkr: 200,
  },
  contact: {
    phone: '03334773008',
    whatsapp: '03334773008',
    email: 'mussshi4u@gmail.com',
    address: 'MS Friends & Co Central Medical Plaza, Lahore, Pakistan',
    hours: 'Mon – Sun: 8:00 AM – 11:00 PM PKT',
    licenseNumber: 'PHARM-LIC-PK-84920',
  },
};

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('store');
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | MedicineCategory>('All');
  const [rxFilter, setRxFilter] = useState<'all' | 'otc' | 'rx'>('all');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const refreshAllData = useCallback(async () => {
    try {
      const [prods, siteSet] = await Promise.all([fetchProducts(), fetchSiteSettings()]);
      setProducts(prods);
      setSettings(siteSet);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to pharmacy server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAllData();
  }, [refreshAllData]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleNavigate = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'store' && sectionId) {
      window.setTimeout(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectCategory = (category: 'All' | MedicineCategory) => {
    setSelectedCategory(category);
    handleNavigate('store', 'medicines-catalog');
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const nextQty = Math.min(product.stock, prev[idx].quantity + qty);
        const clone = [...prev];
        clone[idx] = { product, quantity: nextQty };
        return clone;
      }
      return [...prev, { product, quantity: Math.min(product.stock, qty) }];
    });
    showToast(`Added ${product.name} to cart.`);
  };

  const handleUpdateQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(i.product.stock, nextQty) }
          : i,
      ),
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleOrderConfirmed = (order: Order) => {
    setCart([]);
    setRecentOrders((prev) => [order, ...prev]);
    void refreshAllData();
  };

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 6),
    [products],
  );

  const latestProducts = useMemo(
    () => products.filter((p) => p.latest).slice(0, 6),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (rxFilter === 'rx' && !p.requiresPrescription) return false;
      if (rxFilter === 'otc' && p.requiresPrescription) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.genericName.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, rxFilter, searchQuery]);

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const { banner, contact } = settings;

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        contact={contact}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0A2540] text-white px-4 py-3 rounded-xl shadow-lg border border-emerald-500/40 flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="text-emerald-300 font-semibold hover:underline ml-1 cursor-pointer"
          >
            View Cart
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'orders' ? (
          <OrderTracker recentLocalOrders={recentOrders} contact={contact} />
        ) : activeView === 'admin' ? (
          <AdminDashboard
            token={adminToken}
            onTokenChange={setAdminToken}
            products={products}
            settings={settings}
            onDataRefresh={refreshAllData}
          />
        ) : (
          <>
            {/* HERO BANNER */}
            <section className="bg-gradient-to-br from-[#0A2540] via-[#0F3256] to-[#0B4A42] text-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-7 flex flex-col justify-center space-y-5"
                >
                  <p className="font-mono text-xs text-emerald-300 font-medium">
                    {banner.eyebrow}
                  </p>
                  <h1
                    className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] text-white max-w-2xl"
                    style={{ textWrap: 'balance' }}
                  >
                    {banner.headline}
                  </h1>
                  <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                    {banner.subheadline}
                  </p>

                  {/* Search Medicine Bar */}
                  <div className="bg-white rounded-xl p-1.5 flex items-center gap-2 max-w-xl shadow-md">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            document
                              .getElementById('medicines-catalog')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }}
                        placeholder="Search medicine name, generic salt, or manufacturer..."
                        aria-label="Search medicines"
                        className="w-full pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('medicines-catalog')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Search
                    </button>
                  </div>

                  {/* Direct Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('medicines-catalog')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#0A2540] hover:bg-slate-100 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <span>{banner.primaryCtaText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <a
                      href={`tel:${contact.phone}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-colors"
                    >
                      <Phone className="w-4 h-4 text-emerald-300" />
                      <span>CALL NOW</span>
                    </a>
                    <a
                      href={`https://wa.me/${formatWhatsAppNumber(contact.whatsapp)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WHATSAPP US</span>
                    </a>
                  </div>
                </motion.div>

                {/* Hero Right Visual Showcase */}
                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  <div className="col-span-2 rounded-2xl overflow-hidden border border-white/15 bg-white/5 aspect-[16/9]">
                    <img
                      src="/images/med_tablets_pack_1796644451563.jpg"
                      alt="Verified pharmaceutical blister tablets at MS Friends & Co"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="rounded-xl overflow-hidden border border-white/15 bg-white/5 aspect-[4/3]">
                    <img
                      src="/images/med_capsules_bottle_1796644451930.jpg"
                      alt="Sealed clinical capsules"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="rounded-xl overflow-hidden border border-white/15 bg-white/5 aspect-[4/3]">
                    <img
                      src="/images/med_injection_vial_1796644452802.jpg"
                      alt="Sterile pharmaceutical injection vials"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Full-width clinical trust strip */}
              <div className="border-t border-white/10 bg-[#081D33]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-200">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>100% Verified Batch Products</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Rx Prescription Verification</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="truncate">{banner.promoNotice}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-mono">WhatsApp Orders: {contact.whatsapp}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* MEDICINE CATEGORIES */}
            <section
              id="categories-section"
              className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-b border-slate-200"
            >
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <p className="font-mono text-xs font-semibold text-emerald-700">
                    msfriendsandco.com · Therapeutic Directory
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0A2540] mt-1">
                    Medicine Categories
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('All')}
                  className="text-sm font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  View All Categories
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {MEDICINE_CATEGORIES.map((category) => {
                  const count = products.filter((p) => p.category === category).length;
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleSelectCategory(category)}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0A2540] border-[#0A2540] text-white'
                          : 'bg-slate-50 border-slate-200 hover:border-emerald-600 text-[#0A2540]'
                      }`}
                    >
                      <p className="font-display text-sm font-semibold leading-snug">
                        {category}
                      </p>
                      <p
                        className={`font-mono text-xs mt-1 tabular-nums ${
                          active ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {count} {count === 1 ? 'item' : 'items'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* MAIN MEDICINE PRODUCTS CATALOG (Searchable & Filterable) */}
            <section id="medicines-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="font-mono text-xs font-semibold text-emerald-700">
                    MS Friends &amp; Co · PKR Catalog
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540] mt-1">
                    {selectedCategory === 'All'
                      ? 'All Pharmaceutical Products'
                      : selectedCategory}
                  </h2>
                </div>

                {/* Filter Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={selectedCategory}
                    onChange={(e) =>
                      setSelectedCategory(e.target.value as 'All' | MedicineCategory)
                    }
                    aria-label="Filter by category"
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white text-[#0A2540] focus:outline-none focus:border-emerald-600"
                  >
                    <option value="All">All Categories</option>
                    {MEDICINE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'otc', label: 'OTC' },
                        { id: 'rx', label: 'Rx Required' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRxFilter(opt.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          rxFilter === opt.id
                            ? 'bg-white text-[#0A2540] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-[#0A2540]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-96 rounded-xl border border-slate-200 bg-slate-50 animate-pulse"
                    />
                  ))}
                </div>
              ) : loadError ? (
                <div className="border border-red-200 bg-red-50 rounded-xl p-8 text-center space-y-2">
                  <p className="font-semibold text-red-900">{loadError}</p>
                  <button
                    type="button"
                    onClick={() => void refreshAllData()}
                    className="px-4 py-2 rounded-lg bg-[#0A2540] text-white text-xs font-semibold cursor-pointer"
                  >
                    Retry Loading Catalog
                  </button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="border border-slate-200 rounded-xl p-12 text-center space-y-3 bg-slate-50">
                  <p className="font-display text-lg font-semibold text-[#0A2540]">
                    No medicines match your current filter
                  </p>
                  <p className="text-sm text-slate-600">
                    Clear your search or category selection to view all available pharmaceutical products.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setRxFilter('all');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#059669] text-white text-sm font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={(p) => handleAddToCart(p, 1)}
                      onViewDetails={(p) => setSelectedProduct(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* FEATURED & LATEST SPOTLIGHT (When viewing All) */}
            {!loading && selectedCategory === 'All' && !searchQuery.trim() && (
              <section className="bg-slate-50 border-y border-slate-200 py-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
                  {featuredProducts.length > 0 && (
                    <div className="space-y-6">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="font-mono text-xs font-semibold text-emerald-700">
                            Clinically Verified Selection
                          </p>
                          <h2 className="font-display text-2xl font-bold text-[#0A2540] mt-1">
                            Featured Medicines
                          </h2>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {featuredProducts.slice(0, 3).map((product) => (
                          <ProductCard
                            key={`feat-${product.id}`}
                            product={product}
                            onAddToCart={(p) => handleAddToCart(p, 1)}
                            onViewDetails={(p) => setSelectedProduct(p)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {latestProducts.length > 0 && (
                    <div className="space-y-6">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="font-mono text-xs font-semibold text-emerald-700">
                            Newly Stocked Batches
                          </p>
                          <h2 className="font-display text-2xl font-bold text-[#0A2540] mt-1">
                            Latest Products
                          </h2>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {latestProducts.slice(0, 3).map((product) => (
                          <ProductCard
                            key={`lat-${product.id}`}
                            product={product}
                            onAddToCart={(p) => handleAddToCart(p, 1)}
                            onViewDetails={(p) => setSelectedProduct(p)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* DIRECT CONTACT & PHARMACY COMPLIANCE BANNER */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-2">
                  <p className="font-mono text-xs font-semibold text-emerald-700">
                    msfriendsandco.com · Direct Pharmacist Assistance
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0A2540]">
                    Need Prescription Guidance or Urgent Medicine Dispatch?
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Reach MS Friends &amp; Co directly by phone, WhatsApp, or email. Operating hours:{' '}
                    {contact.hours}. All prescription orders undergo licensed pharmacist verification.
                  </p>
                </div>
                <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
                  <a
                    href={`tel:${contact.phone}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#133863] text-white text-sm font-semibold transition-colors"
                  >
                    <Phone className="w-4 h-4 text-emerald-400" />
                    <span>CALL NOW</span>
                  </a>
                  <a
                    href={`https://wa.me/${formatWhatsAppNumber(contact.whatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WHATSAPP US</span>
                  </a>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 hover:border-[#0A2540] text-[#0A2540] text-sm font-semibold transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>SEND EMAIL</span>
                  </a>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer
        contact={contact}
        onSelectCategory={(cat) => handleSelectCategory(cat)}
        onNavigate={handleNavigate}
      />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, qty) => handleAddToCart(p, qty)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderConfirmed={handleOrderConfirmed}
        banner={banner}
        contact={contact}
      />

      <OfflineIndicator />
    </div>
  );
}
