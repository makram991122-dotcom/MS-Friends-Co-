import { Eye, Pill, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types.ts';
import { formatPkr } from './BrandMark.tsx';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onViewDetails: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart, onViewDetails }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const hasDiscount =
    product.discountPricePkr !== null && product.discountPricePkr < product.originalPricePkr;
  const activePrice = hasDiscount ? product.discountPricePkr! : product.originalPricePkr;
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 15;
  const primaryImage = product.images[0] || '';

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* 4:3 Product Image Container */}
      <button
        type="button"
        onClick={() => onViewDetails(product)}
        className="relative w-full aspect-[4/3] bg-slate-50 overflow-hidden border-b border-slate-100 text-left cursor-pointer"
        aria-label={`View details for ${product.name}`}
      >
        {!imgError && primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-emerald-50/40 to-blue-50/50 p-6 text-center">
            <Pill className="w-10 h-10 text-[#0A2540]/60 mb-2" />
            <span className="text-xs font-medium text-slate-600 line-clamp-2">{product.name}</span>
          </div>
        )}
      </button>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          {/* Unboxed metadata row (no pill clusters) */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-emerald-700">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[180px]">{product.manufacturer}</span>
          </div>

          <h3 className="font-display text-base font-semibold text-[#0A2540] leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="text-left hover:text-emerald-700 transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
            {product.description}
          </p>

          {/* Stock & Prescription Compliance text */}
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <span
              className={`font-medium tabular-nums ${
                outOfStock
                  ? 'text-red-700'
                  : lowStock
                    ? 'text-amber-700'
                    : 'text-emerald-700'
              }`}
            >
              {outOfStock
                ? 'Out of Stock'
                : lowStock
                  ? `Low Stock (${product.stock} left)`
                  : `In Stock (${product.stock} units)`}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className={product.requiresPrescription ? 'text-[#0A2540] font-semibold' : 'text-slate-500'}>
              {product.requiresPrescription ? 'Rx Prescription Required' : 'OTC Available'}
            </span>
          </div>
        </div>

        {/* Pricing + Action Buttons */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-mono tabular-nums text-lg font-bold text-[#0A2540]">
                {formatPkr(activePrice)}
              </span>
              {hasDiscount && (
                <span className="font-mono tabular-nums text-xs text-slate-400 line-through">
                  {formatPkr(product.originalPricePkr)}
                </span>
              )}
            </div>
            {hasDiscount && (
              <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                Save {Math.round(((product.originalPricePkr - activePrice) / product.originalPricePkr) * 100)}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product)}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-10 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                outOfStock
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-[#059669] hover:bg-[#047857] text-white cursor-pointer'
              }`}
            >
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span>{outOfStock ? 'Unavailable' : 'Add to Cart'}</span>
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-10 rounded-lg border border-slate-200 hover:border-[#0A2540] text-[#0A2540] hover:bg-slate-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>View Details</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
