import { AlertTriangle, CheckCircle2, Minus, Pill, Plus, ShieldCheck, ShoppingCart, X } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types.ts';
import { formatPkr } from './BrandMark.tsx';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [imgError, setImgError] = useState(false);

  if (!product) return null;

  const images = product.images.length > 0 ? product.images : [];
  const activeImg = images[selectedImgIdx] || images[0] || '';
  const hasDiscount =
    product.discountPricePkr !== null && product.discountPricePkr < product.originalPricePkr;
  const activePrice = hasDiscount ? product.discountPricePkr! : product.originalPricePkr;
  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-product-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full overflow-hidden shadow-xl my-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-mono font-semibold text-[#0A2540]">msfriendsandco.com</span>
            <span aria-hidden="true">/</span>
            <span>{product.category}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close product details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 sm:p-8 max-h-[85vh] overflow-y-auto">
          {/* Left: Multi-Image Gallery */}
          <div className="space-y-3">
            <div className="aspect-[4/3] w-full rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center">
              {!imgError && activeImg ? (
                <img
                  src={activeImg}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center">
                  <Pill className="w-12 h-12 text-[#0A2540]/50 mb-2" />
                  <span className="text-sm text-slate-600">{product.name}</span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedImgIdx(idx);
                      setImgError(false);
                    }}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === selectedImgIdx ? 'border-emerald-600' : 'border-slate-200'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Compliance & Safety Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2540]">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Medicine Safety &amp; Storage Information</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{product.safetyInfo}</p>
              {product.requiresPrescription && (
                <div className="flex items-start gap-2 pt-2 border-t border-slate-200 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Prescription-Only Medicine (Rx): A valid physician prescription image is required at checkout before dispatch.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Contiguous Purchase & Specification Module */}
          <div className="flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-emerald-700">{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.manufacturer}</span>
              </div>

              <div>
                <h2
                  id="modal-product-title"
                  className="font-display text-2xl font-bold text-[#0A2540] leading-tight"
                >
                  {product.name}
                </h2>
                {product.genericName && (
                  <p className="text-sm text-slate-600 mt-1">
                    Active Composition: <span className="font-medium text-slate-800">{product.genericName}</span>
                  </p>
                )}
              </div>

              {/* Price block */}
              <div className="py-3 border-y border-slate-200 flex items-baseline justify-between gap-4 flex-wrap">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono tabular-nums text-2xl font-bold text-[#0A2540]">
                    {formatPkr(activePrice)}
                  </span>
                  {hasDiscount && (
                    <span className="font-mono tabular-nums text-sm text-slate-400 line-through">
                      {formatPkr(product.originalPricePkr)}
                    </span>
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                    outOfStock ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {outOfStock ? 'Currently Out of Stock' : `${product.stock} Packs Available`}
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{product.description}</p>

              <dl className="grid grid-cols-2 gap-3 text-xs border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                <div>
                  <dt className="text-slate-500">Manufacturer</dt>
                  <dd className="font-semibold text-[#0A2540] mt-0.5">{product.manufacturer}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Dosage Form</dt>
                  <dd className="font-semibold text-[#0A2540] mt-0.5">{product.dosageForm}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Classification</dt>
                  <dd className="font-semibold text-[#0A2540] mt-0.5">
                    {product.requiresPrescription ? 'Prescription Required (Rx)' : 'Over-the-Counter (OTC)'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Product Code</dt>
                  <dd className="font-mono font-semibold text-[#0A2540] mt-0.5">{product.sku}</dd>
                </div>
              </dl>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-mono tabular-nums text-sm font-semibold text-[#0A2540]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="w-10 h-10 inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, quantity);
                    onClose();
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-10 rounded-lg text-sm font-semibold transition-colors ${
                    outOfStock
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-[#059669] hover:bg-[#047857] text-white cursor-pointer'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {outOfStock
                      ? 'Out of Stock'
                      : `Add to Cart · ${formatPkr(activePrice * quantity)}`}
                  </span>
                </button>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Medical Compliance Notice: MS Friends &amp; Co dispenses verified pharmaceutical packs only. Consult a registered healthcare practitioner before starting or altering any medication.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
