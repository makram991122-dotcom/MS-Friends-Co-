import { CheckCircle2, Clock, MessageCircle, PackageCheck, Search, Truck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { trackOrders } from '../api.ts';
import type { ContactSettings, Order, OrderStatus } from '../types.ts';
import { formatPkr, formatWhatsAppNumber } from './BrandMark.tsx';

interface OrderTrackerProps {
  recentLocalOrders: Order[];
  contact: ContactSettings;
}

const TRACK_STEPS: OrderStatus[] = ['Pending', 'Verified', 'Processing', 'Dispatched', 'Delivered'];

export function OrderTracker({ recentLocalOrders, contact }: OrderTrackerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Order[]>(recentLocalOrders);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const found = await trackOrders(query);
      setResults(found);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate orders.');
    } finally {
      setLoading(false);
    }
  };

  const getStepIndex = (status: OrderStatus) => {
    const idx = TRACK_STEPS.indexOf(status);
    return idx >= 0 ? idx : 0;
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs font-semibold text-emerald-700">
          msfriendsandco.com · Order Tracking &amp; History
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2540]">
          Track Your Pharmaceutical Order
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Enter your MS Friends &amp; Co Order Number (e.g. <span className="font-mono">MP-2026-1001</span>) or the phone number used at checkout to inspect live dispatch status and order history.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="flex flex-col sm:flex-row gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order Number (MP-2026-1001) or Phone (03334773008)"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-lg bg-[#0A2540] hover:bg-[#133863] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {results.length === 0 ? (
        <div className="border border-slate-200 rounded-xl p-10 text-center space-y-2 bg-white">
          <PackageCheck className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="font-display text-base font-semibold text-[#0A2540]">
            {searched ? 'No matching orders found' : 'No recent orders in this session yet'}
          </p>
          <p className="text-sm text-slate-500">
            Search using your Order Number or Phone Number above, or contact MS Friends &amp; Co directly on{' '}
            <a href={`tel:${contact.phone}`} className="font-mono text-emerald-700 underline">
              {contact.phone}
            </a>
            .
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {results.map((order) => {
            const activeStep = getStepIndex(order.status);
            const isCancelled = order.status === 'Cancelled';
            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-[#0A2540]">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded ${
                          isCancelled
                            ? 'bg-red-50 text-red-700'
                            : order.status === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-blue-50 text-[#0A2540]'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Placed on {new Date(order.createdAt).toLocaleString()} · {order.customerName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono tabular-nums text-lg font-bold text-[#0A2540]">
                      {formatPkr(order.totalPkr)}
                    </p>
                    <a
                      href={`https://wa.me/${formatWhatsAppNumber(contact.whatsapp)}?text=${encodeURIComponent(
                        `Hello MS Friends & Co (msfriendsandco.com), checking status for Order ${order.orderNumber}.`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline mt-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Support</span>
                    </a>
                  </div>
                </div>

                {!isCancelled && (
                  <div className="grid grid-cols-5 gap-2">
                    {TRACK_STEPS.map((step, index) => {
                      const completed = index <= activeStep;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              completed ? 'bg-emerald-600' : 'bg-slate-200'
                            }`}
                          />
                          <div className="flex items-center gap-1 text-[11px] font-medium">
                            {index === 0 && <Clock className="w-3 h-3 shrink-0 text-slate-500" />}
                            {index === 3 && <Truck className="w-3 h-3 shrink-0 text-slate-500" />}
                            {index === 4 && (
                              <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" />
                            )}
                            <span
                              className={`truncate ${
                                completed ? 'text-[#0A2540] font-semibold' : 'text-slate-400'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 rounded-lg p-3.5 border border-slate-100">
                  <div>
                    <p className="text-slate-500 font-medium">Delivery Address</p>
                    <p className="text-slate-800 mt-0.5">{order.deliveryAddress}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Items ({order.items.length})</p>
                    <ul className="mt-0.5 space-y-0.5 text-slate-800">
                      {order.items.map((it) => (
                        <li key={it.productId} className="flex justify-between gap-2">
                          <span className="truncate">
                            {it.productName} ×{it.quantity}
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            {formatPkr(it.lineTotalPkr)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
