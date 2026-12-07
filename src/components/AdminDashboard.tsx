import {
  BarChart3,
  CheckCircle2,
  Edit3,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  claimAdminAccount,
  createProductAdmin,
  deleteProductAdmin,
  fetchAdminCustomers,
  fetchAdminOrders,
  fetchAdminReports,
  getAdminAuthStatus,
  loginAdmin,
  logoutAdmin,
  updateAdminOrderStatus,
  updateAdminSettings,
  updateProductAdmin,
  uploadProductImages,
} from '../api.ts';
import {
  MEDICINE_CATEGORIES,
  ORDER_STATUSES,
  type CustomerSummary,
  type MedicineCategory,
  type Order,
  type OrderStatus,
  type Product,
  type SalesReport,
  type SiteSettings,
} from '../types.ts';
import { formatPkr, formatWhatsAppNumber } from './BrandMark.tsx';

interface AdminDashboardProps {
  token: string | null;
  onTokenChange: (token: string | null) => void;
  products: Product[];
  settings: SiteSettings;
  onDataRefresh: () => Promise<void>;
}

type AdminTab = 'products' | 'orders' | 'customers' | 'settings' | 'reports';

interface ProductFormState {
  id: string | null;
  name: string;
  genericName: string;
  description: string;
  manufacturer: string;
  category: MedicineCategory;
  originalPricePkr: string;
  discountPricePkr: string;
  stock: string;
  sku: string;
  dosageForm: string;
  requiresPrescription: boolean;
  safetyInfo: string;
  featured: boolean;
  latest: boolean;
  images: string[];
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  name: '',
  genericName: '',
  description: '',
  manufacturer: '',
  category: 'Tablets',
  originalPricePkr: '',
  discountPricePkr: '',
  stock: '50',
  sku: '',
  dosageForm: '',
  requiresPrescription: false,
  safetyInfo:
    'Store below 25°C in a dry place away from direct sunlight. Keep out of reach of children.',
  featured: false,
  latest: true,
  images: [],
};

export function AdminDashboard({
  token,
  onTokenChange,
  products,
  settings,
  onDataRefresh,
}: AdminDashboardProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [needsClaim, setNeedsClaim] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@msfriendsandco.com');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [report, setReport] = useState<SalesReport | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Settings form state
  const [bannerForm, setBannerForm] = useState(settings.banner);
  const [contactForm, setContactForm] = useState(settings.contact);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setBannerForm(settings.banner);
    setContactForm(settings.contact);
  }, [settings]);

  const checkStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const status = await getAdminAuthStatus(token);
      setNeedsClaim(status.needsClaim);
      if (status.adminEmail) setAdminEmail(status.adminEmail);
      if (token && !status.authenticated) {
        onTokenChange(null);
      }
    } catch {
      // ignore transient error
    } finally {
      setAuthLoading(false);
    }
  }, [token, onTokenChange]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    try {
      const [ordList, custList, rep] = await Promise.all([
        fetchAdminOrders(token),
        fetchAdminCustomers(token),
        fetchAdminReports(token),
      ]);
      setOrders(ordList);
      setCustomers(custList);
      setReport(rep);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load admin records.',
      });
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadAdminData();
    }
  }, [token, loadAdminData]);

  const handleClaim = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await claimAdminAccount(adminEmail, passwordInput);
      onTokenChange(res.token);
      setPasswordInput('');
      setNeedsClaim(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await loginAdmin(passwordInput);
      onTokenChange(res.token);
      setAdminEmail(res.adminEmail);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleLogout = async () => {
    if (token) {
      await logoutAdmin(token);
    }
    onTokenChange(null);
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!token) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImages(true);
    setFeedback(null);
    try {
      const uploadedUrls = await uploadProductImages(token, files.slice(0, 6));
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls].slice(0, 8),
      }));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not upload medicine images.',
      });
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProduct(true);
    setFeedback(null);

    try {
      const payload = {
        name: form.name.trim(),
        genericName: form.genericName.trim(),
        description: form.description.trim(),
        manufacturer: form.manufacturer.trim(),
        category: form.category,
        originalPricePkr: Number(form.originalPricePkr),
        discountPricePkr: form.discountPricePkr.trim() ? Number(form.discountPricePkr) : null,
        stock: Number(form.stock),
        sku: form.sku.trim() || `MP-${Date.now().toString().slice(-5)}`,
        dosageForm: form.dosageForm.trim() || 'Standard Clinical Pack',
        requiresPrescription: form.requiresPrescription,
        safetyInfo: form.safetyInfo.trim(),
        featured: form.featured,
        latest: form.latest,
        images:
          form.images.length > 0
            ? form.images
            : ['/images/med_tablets_pack_1796644451563.jpg'],
      };

      if (form.id) {
        await updateProductAdmin(token, form.id, payload);
        setFeedback({ type: 'success', text: `Updated "${payload.name}" on MS Friends & Co.` });
      } else {
        await createProductAdmin(token, payload);
        setFeedback({ type: 'success', text: `Added "${payload.name}" to live catalog.` });
      }
      setForm(EMPTY_FORM);
      setFormOpen(false);
      await Promise.all([onDataRefresh(), loadAdminData()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save medicine product.',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      genericName: product.genericName,
      description: product.description,
      manufacturer: product.manufacturer,
      category: product.category,
      originalPricePkr: String(product.originalPricePkr),
      discountPricePkr: product.discountPricePkr !== null ? String(product.discountPricePkr) : '',
      stock: String(product.stock),
      sku: product.sku,
      dosageForm: product.dosageForm,
      requiresPrescription: product.requiresPrescription,
      safetyInfo: product.safetyInfo,
      featured: product.featured,
      latest: product.latest,
      images: product.images,
    });
    setFormOpen(true);
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!token) return;
    try {
      await deleteProductAdmin(token, product.id);
      setFeedback({ type: 'success', text: `Deleted "${product.name}".` });
      await Promise.all([onDataRefresh(), loadAdminData()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete product.',
      });
    }
  };

  const handleQuickStockDelta = async (product: Product, delta: number) => {
    if (!token) return;
    const nextStock = Math.max(0, product.stock + delta);
    try {
      await updateProductAdmin(token, product.id, { stock: nextStock });
      await Promise.all([onDataRefresh(), loadAdminData()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update stock.',
      });
    }
  };

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    if (!token) return;
    try {
      await updateAdminOrderStatus(token, orderId, nextStatus);
      await loadAdminData();
      setFeedback({ type: 'success', text: `Order status updated to ${nextStatus}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update order status.',
      });
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSettings(true);
    setFeedback(null);
    try {
      await updateAdminSettings(token, {
        banner: bannerForm,
        contact: contactForm,
      });
      await onDataRefresh();
      setFeedback({
        type: 'success',
        text: 'Banner and contact details updated live on MS Friends & Co.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-slate-600">
        Verifying MS Friends &amp; Co admin security...
      </div>
    );
  }

  if (!token) {
    return (
      <section className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0A2540] text-emerald-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-emerald-700">msfriendsandco.com</p>
              <h1 className="font-display text-xl font-bold text-[#0A2540]">
                {needsClaim ? 'Initialize Admin Account' : 'MS Friends & Co Admin Login'}
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {needsClaim
              ? 'First-time security setup: create a strong admin password (minimum 8 characters) to lock and manage your pharmacy dashboard.'
              : 'Sign in to add medicines, upload product gallery pictures, adjust PKR prices, manage stock, and process customer orders.'}
          </p>

          <form onSubmit={needsClaim ? handleClaim : handleLogin} className="space-y-4">
            {needsClaim && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {needsClaim ? 'Create Admin Password' : 'Admin Password'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={needsClaim ? 'Minimum 8 characters' : 'Enter admin password'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-[#0A2540] hover:bg-[#133863] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {needsClaim ? 'Set Password & Enter Dashboard' : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Admin Header */}
      <div className="bg-[#0A2540] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-emerald-300 font-mono">
            <LayoutDashboard className="w-4 h-4" />
            <span>msfriendsandco.com · Admin Operations Console</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            MS Friends &amp; Co Control Center
          </h1>
          <p className="text-xs text-slate-300">
            Signed in as {adminEmail} · All catalog, price, stock, and banner edits sync immediately to the live storefront.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FORM);
              setFormOpen(true);
              setActiveTab('products');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Medicine</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/20 hover:bg-white/10 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
        {(
          [
            { id: 'products', label: 'Medicines & Stock', icon: Package },
            { id: 'orders', label: `Customer Orders (${orders.length})`, icon: ShoppingBag },
            { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
            { id: 'settings', label: 'Banner & Contact', icon: Settings },
            { id: 'reports', label: 'Sales & Reports', icon: BarChart3 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#0A2540] shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-[#0A2540]'
              }`}
            >
              <Icon className="w-4 h-4 text-emerald-700" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRODUCTS & INVENTORY */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {formOpen && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-display text-lg font-bold text-[#0A2540]">
                  {form.id ? 'Edit Medicine Product' : 'Add New Medicine Product'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setForm(EMPTY_FORM);
                  }}
                  className="text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Medicine Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Augmentin 625mg Tablets"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Generic / Active Composition
                  </label>
                  <input
                    type="text"
                    value={form.genericName}
                    onChange={(e) => setForm({ ...form, genericName: e.target.value })}
                    placeholder="e.g. Amoxicillin + Clavulanic Acid"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Manufacturer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.manufacturer}
                    onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                    placeholder="e.g. GSK Pakistan"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Medicine Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as MedicineCategory })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-emerald-600"
                  >
                    {MEDICINE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Original Selling Price (PKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.originalPricePkr}
                    onChange={(e) => setForm({ ...form, originalPricePkr: e.target.value })}
                    placeholder="e.g. 760"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Discount Price in PKR (Optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.discountPricePkr}
                    onChange={(e) => setForm({ ...form, discountPricePkr: e.target.value })}
                    placeholder="Leave empty if none"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stock Availability (Units) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dosage / Pack Size
                  </label>
                  <input
                    type="text"
                    value={form.dosageForm}
                    onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}
                    placeholder="e.g. 20 Film-Coated Tablets"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    SKU / Product Code
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Auto-generated if blank"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Description *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Verified clinical description, indication summary, and pack contents"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Medicine Safety &amp; Storage Information *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.safetyInfo}
                    onChange={(e) => setForm({ ...form, safetyInfo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Multi-image Phone Gallery Upload */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#0A2540]">
                      Product Pictures (Upload Multiple Images from Phone Gallery or Computer)
                    </p>
                    <p className="text-xs text-slate-500">
                      JPG, PNG, or WebP · Up to 8 images per medicine.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0A2540] hover:bg-[#133863] text-white text-xs font-semibold cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-emerald-400" />
                    <span>{uploadingImages ? 'Uploading...' : 'Select Pictures'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleGalleryUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative w-24 h-20 rounded-lg overflow-hidden border border-slate-300 bg-white"
                      >
                        <img
                          src={url}
                          alt={`Medicine preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center cursor-pointer"
                          aria-label="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.requiresPrescription}
                    onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Prescription Required (Rx)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Show in Featured Medicines</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.latest}
                    onChange={(e) => setForm({ ...form, latest: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Show in Latest Products</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setForm(EMPTY_FORM);
                  }}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || uploadingImages}
                  className="px-6 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {savingProduct
                    ? 'Saving...'
                    : form.id
                      ? 'Save Changes to Public Site'
                      : 'Publish Medicine to Website'}
                </button>
              </div>
            </form>
          )}

          {/* Inventory Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0A2540]">
                  Live Medicine Catalog ({products.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Adjust stock, update PKR pricing, or edit/delete medicines anytime.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Medicine</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold text-right">Price (PKR)</th>
                    <th className="py-3 px-4 font-semibold text-center">Stock</th>
                    <th className="py-3 px-4 font-semibold">Rx / Flags</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => {
                    const activePrice =
                      p.discountPricePkr !== null && p.discountPricePkr < p.originalPricePkr
                        ? p.discountPricePkr
                        : p.originalPricePkr;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images[0] || '/images/med_tablets_pack_1796644451563.jpg'}
                              alt={p.name}
                              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0A2540] truncate max-w-[240px]">
                                {p.name}
                              </p>
                              <p className="text-xs text-slate-500 truncate max-w-[240px]">
                                {p.manufacturer} · <span className="font-mono">{p.sku}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {p.category}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-[#0A2540]">
                            {formatPkr(activePrice)}
                          </span>
                          {p.discountPricePkr !== null &&
                            p.discountPricePkr < p.originalPricePkr && (
                              <span className="block text-[11px] text-slate-400 line-through">
                                {formatPkr(p.originalPricePkr)}
                              </span>
                            )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleQuickStockDelta(p, -1)}
                              className="w-7 h-7 rounded border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span
                              className={`w-10 text-center font-mono tabular-nums text-xs font-semibold ${
                                p.stock === 0
                                  ? 'text-red-700'
                                  : p.stock <= 15
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockDelta(p, 5)}
                              className="w-7 h-7 rounded border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {p.requiresPrescription ? 'Rx Required' : 'OTC'}
                          {p.featured ? ' · Featured' : ''}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditProduct(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#0A2540] text-xs font-medium text-[#0A2540] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-medium text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-[#0A2540]">
              Customer Orders ({orders.length})
            </h2>
            <p className="text-xs text-slate-500">
              Review prescriptions, update order dispatch stages, and message customers via WhatsApp.
            </p>
          </div>
          {orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No customer orders have been submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {orders.map((ord) => (
                <div key={ord.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-[#0A2540]">
                          {ord.orderNumber}
                        </span>
                        <span className="text-xs text-slate-500">
                          {new Date(ord.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-800 mt-1">
                        {ord.customerName} ·{' '}
                        <span className="font-mono">{ord.customerPhone}</span>
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{ord.deliveryAddress}</p>
                      {ord.prescriptionImageUrl && (
                        <a
                          href={ord.prescriptionImageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-1.5 text-xs font-semibold text-emerald-700 underline"
                        >
                          View Uploaded Physician Prescription
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono tabular-nums text-base font-bold text-[#0A2540]">
                        {formatPkr(ord.totalPkr)}
                      </span>
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          handleOrderStatusChange(ord.id, e.target.value as OrderStatus)
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-[#0A2540]"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <a
                        href={`https://wa.me/${formatWhatsAppNumber(ord.customerPhone)}?text=${encodeURIComponent(
                          `Hello ${ord.customerName}, update from MS Friends & Co (msfriendsandco.com): Your order ${ord.orderNumber} status is now "${ord.status}". Total: ${formatPkr(ord.totalPkr)}.`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                    {ord.items.map((it) => (
                      <div key={it.productId} className="flex justify-between gap-2">
                        <span>
                          {it.productName} ×{it.quantity}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatPkr(it.lineTotalPkr)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-[#0A2540]">
              Customer Directory ({customers.length})
            </h2>
          </div>
          {customers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Customer profiles appear here automatically when orders are placed.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Customer Name</th>
                    <th className="py-3 px-4 font-semibold">Phone</th>
                    <th className="py-3 px-4 font-semibold">Delivery Address</th>
                    <th className="py-3 px-4 font-semibold text-right">Orders</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.customerPhone}>
                      <td className="py-3 px-4 font-semibold text-[#0A2540]">{c.customerName}</td>
                      <td className="py-3 px-4 font-mono text-xs">{c.customerPhone}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{c.deliveryAddress}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {c.orderCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0A2540]">
                        {formatPkr(c.totalSpentPkr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BANNER & CONTACT SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6"
        >
          <div className="space-y-4">
            <h2 className="font-display text-base font-bold text-[#0A2540] border-b border-slate-100 pb-2">
              Homepage Banner Content
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Eyebrow Text
                </label>
                <input
                  type="text"
                  value={bannerForm.eyebrow}
                  onChange={(e) => setBannerForm({ ...bannerForm, eyebrow: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Primary Button Label
                </label>
                <input
                  type="text"
                  value={bannerForm.primaryCtaText}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, primaryCtaText: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Banner Headline
                </label>
                <input
                  type="text"
                  value={bannerForm.headline}
                  onChange={(e) => setBannerForm({ ...bannerForm, headline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Banner Subheadline
                </label>
                <textarea
                  rows={2}
                  value={bannerForm.subheadline}
                  onChange={(e) => setBannerForm({ ...bannerForm, subheadline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Free Delivery Threshold (PKR)
                </label>
                <input
                  type="number"
                  value={bannerForm.freeDeliveryThresholdPkr}
                  onChange={(e) =>
                    setBannerForm({
                      ...bannerForm,
                      freeDeliveryThresholdPkr: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Standard Delivery Fee (PKR)
                </label>
                <input
                  type="number"
                  value={bannerForm.deliveryFeePkr}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, deliveryFeePkr: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-base font-bold text-[#0A2540] border-b border-slate-100 pb-2">
              Pharmacy Contact &amp; Compliance Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  value={contactForm.whatsapp}
                  onChange={(e) => setContactForm({ ...contactForm, whatsapp: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Operating Hours
                </label>
                <input
                  type="text"
                  value={contactForm.hours}
                  onChange={(e) => setContactForm({ ...contactForm, hours: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pharmacy License Number
                </label>
                <input
                  type="text"
                  value={contactForm.licenseNumber}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, licenseNumber: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={contactForm.address}
                  onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {savingSettings ? 'Saving...' : 'Update Website Banner & Contact'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 5: SALES & ORDER REPORTS */}
      {activeTab === 'reports' && report && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-slate-500">Total Revenue</p>
              <p className="font-mono tabular-nums text-xl font-bold text-[#0A2540]">
                {formatPkr(report.totalRevenuePkr)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-slate-500">Total Orders</p>
              <p className="font-mono tabular-nums text-xl font-bold text-[#0A2540]">
                {report.totalOrders}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                {report.pendingOrders} active · {report.deliveredOrders} delivered
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-slate-500">Low Stock Alerts</p>
              <p className="font-mono tabular-nums text-xl font-bold text-amber-700">
                {report.lowStockProducts}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-slate-500">Out of Stock</p>
              <p className="font-mono tabular-nums text-xl font-bold text-red-700">
                {report.outOfStockProducts}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-[#0A2540]">
                Category Inventory &amp; Revenue Breakdown
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold text-right">Listed Products</th>
                    <th className="py-3 px-4 font-semibold text-right">Available Units</th>
                    <th className="py-3 px-4 font-semibold text-right">Sales Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.categoryBreakdown.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-medium text-[#0A2540]">{row.category}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.count}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {row.totalStock}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {formatPkr(row.revenuePkr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
