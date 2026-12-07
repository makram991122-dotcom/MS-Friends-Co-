import {
  CheckCircle2,
  FileUp,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { submitOrder, uploadPrescriptionImage } from '../api.ts';
import type { CartItem, ContactSettings, Order, SiteBanner } from '../types.ts';
import { formatPkr, formatWhatsAppNumber } from './BrandMark.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onOrderConfirmed: (order: Order) => void;
  banner: SiteBanner;
  contact: ContactSettings;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onOrderConfirmed,
  banner,
  contact,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [prescriptionUrl, setPrescriptionUrl] = useState<string | null>(null);
  const [uploadingRx, setUploadingRx] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const subtotalPkr = items.reduce((sum, item) => {
    const unit =
      item.product.discountPricePkr !== null &&
      item.product.discountPricePkr < item.product.originalPricePkr
        ? item.product.discountPricePkr
        : item.product.originalPricePkr;
    return sum + unit * item.quantity;
  }, 0);

  const deliveryFeePkr =
    items.length === 0 || subtotalPkr >= banner.freeDeliveryThresholdPkr
      ? 0
      : banner.deliveryFeePkr;
  const totalPkr = subtotalPkr + deliveryFeePkr;
  const needsPrescription = items.some((i) => i.product.requiresPrescription);

  const handleRxUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingRx(true);
    try {
      const url = await uploadPrescriptionImage(file);
      setPrescriptionUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prescription upload failed.');
    } finally {
      setUploadingRx(false);
    }
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) return;

    if (needsPrescription && !prescriptionUrl) {
      setError('Please upload a valid physician prescription image for Rx-classified medicines.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await submitOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        notes: notes.trim(),
        prescriptionImageUrl: prescriptionUrl,
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      });
      setConfirmedOrder(order);
      onOrderConfirmed(order);
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setNotes('');
      setPrescriptionUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm order.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsAppOrderLink = (order: Order) => {
    const lines = [
      `*MS Friends & Co (msfriendsandco.com) — Order Confirmation*`,
      `Order No: ${order.orderNumber}`,
      `Customer: ${order.customerName}`,
      `Phone: ${order.customerPhone}`,
      `Address: ${order.deliveryAddress}`,
      ``,
      `*Items:*`,
      ...order.items.map(
        (it) => `- ${it.productName} x${it.quantity} = ${formatPkr(it.lineTotalPkr)}`,
      ),
      ``,
      `Subtotal: ${formatPkr(order.subtotalPkr)}`,
      `Delivery: ${order.deliveryFeePkr === 0 ? 'Free' : formatPkr(order.deliveryFeePkr)}`,
      `*Total Payable: ${formatPkr(order.totalPkr)}*`,
      `Status: ${order.status}`,
    ];
    return `https://wa.me/${formatWhatsAppNumber(contact.whatsapp)}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col border-l border-slate-200 shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#0A2540] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-base font-bold leading-none">
                {confirmedOrder ? 'Order Confirmed' : 'Your Medicine Cart'}
              </h2>
              <p className="font-mono text-[11px] text-emerald-300 mt-1">MS Friends &amp; Co · msfriendsandco.com</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {confirmedOrder ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Order Placed Successfully</span>
                </div>
                <p className="text-sm text-emerald-900">
                  Order Reference:{' '}
                  <span className="font-mono font-bold">{confirmedOrder.orderNumber}</span>
                </p>
                <p className="text-xs text-emerald-800">
                  Current Status: <span className="font-semibold">{confirmedOrder.status}</span> ·
                  You can track this order anytime using your Order Number or Phone Number.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#0A2540]">Order Summary</h3>
                <div className="space-y-2 text-sm">
                  {confirmedOrder.items.map((it) => (
                    <div key={it.productId} className="flex justify-between gap-2">
                      <span className="text-slate-700">
                        {it.productName} <span className="font-mono text-xs">×{it.quantity}</span>
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#0A2540]">
                        {formatPkr(it.lineTotalPkr)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-slate-200 flex justify-between font-semibold text-[#0A2540]">
                  <span>Total Payable</span>
                  <span className="font-mono tabular-nums">
                    {formatPkr(confirmedOrder.totalPkr)}
                  </span>
                </div>
              </div>

              <a
                href={buildWhatsAppOrderLink(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send WhatsApp Order Confirmation</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-[#0A2540] hover:bg-slate-50 cursor-pointer"
              >
                Continue Browsing Medicines
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-display text-base font-semibold text-[#0A2540]">
                Your medicine cart is empty
              </p>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                Add verified tablets, capsules, syrups, or medical equipment from the catalog to start your order.
              </p>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="space-y-3">
                {items.map(({ product, quantity }) => {
                  const unit =
                    product.discountPricePkr !== null &&
                    product.discountPricePkr < product.originalPricePkr
                      ? product.discountPricePkr
                      : product.originalPricePkr;
                  return (
                    <div
                      key={product.id}
                      className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <img
                        src={product.images[0] || '/images/med_tablets_pack_1796644451563.jpg'}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-lg object-cover border border-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#0A2540] truncate">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                            aria-label={`Remove ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500">
                          {product.manufacturer}
                          {product.requiresPrescription ? ' · Rx Required' : ''}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, quantity - 1)}
                              className="w-7 h-7 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono tabular-nums text-xs font-semibold">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(product.id, Math.min(product.stock, quantity + 1))
                              }
                              className="w-7 h-7 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-mono tabular-nums text-sm font-semibold text-[#0A2540]">
                            {formatPkr(unit * quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Automatic Price Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatPkr(subtotalPkr)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges</span>
                  <span className="font-mono tabular-nums">
                    {deliveryFeePkr === 0 ? 'Free' : formatPkr(deliveryFeePkr)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-[#0A2540] text-base">
                  <span>Total Payable</span>
                  <span className="font-mono tabular-nums">{formatPkr(totalPkr)}</span>
                </div>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handleCheckout} className="space-y-4">
                <h3 className="font-display text-sm font-bold text-[#0A2540]">
                  Delivery &amp; Compliance Details
                </h3>

                {needsPrescription && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-amber-950">
                      Valid Prescription Required (Rx Items in Cart)
                    </p>
                    <p className="text-xs text-amber-900">
                      Upload a clear photo of your doctor&apos;s prescription from your phone gallery or camera.
                    </p>
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#0A2540] hover:bg-amber-100/50 cursor-pointer">
                      <FileUp className="w-4 h-4 text-emerald-700" />
                      <span>
                        {uploadingRx
                          ? 'Uploading Prescription...'
                          : prescriptionUrl
                            ? 'Prescription Uploaded (Change)'
                            : 'Upload Prescription Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleRxUpload}
                        className="sr-only"
                      />
                    </label>
                    {prescriptionUrl && (
                      <p className="text-xs font-medium text-emerald-700">
                        Prescription attached and ready for pharmacist verification.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Muhammad Ali"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 03334773008"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Complete Delivery Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House, Street, Sector/Block, City"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Order Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Delivery time preference or landmark"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || uploadingRx}
                  className="w-full px-5 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:bg-slate-300 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Confirming Order...'
                    : `Confirm Order · ${formatPkr(totalPkr)}`}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
