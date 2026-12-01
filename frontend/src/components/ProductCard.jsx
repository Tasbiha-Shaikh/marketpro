"use client";
import Link from "next/link";
import { useMarketplace } from "../context/MarketplaceContext";
import { fallbackProductImage, fmt, getProductId } from "../data/constants";

export default function ProductCard({ product }) {
  const {
    getVendor,
    wishlist,
    compareList,
    toggleWishlist,
    toggleCompare,
    addToCart,
    setDetailProduct,
  } = useMarketplace();

  const pid = getProductId(product);
  const vendor = getVendor(product.vendorId);
  const comparePrice = Number(product.comparePrice || product.compareAtPrice || 0);
  const disc =
    comparePrice > product.price
      ? Math.round(((comparePrice - product.price) / comparePrice) * 100)
      : 0;
  const wished = wishlist.includes(pid);
  const compared = compareList.includes(pid);

  return (
    <div className="group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-0.5 transition-all">
      <div>
        <div
          onClick={() => setDetailProduct(product)}
          className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer"
        >
          <img
            src={product.image || fallbackProductImage(product.name)}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = fallbackProductImage(product.name);
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {disc > 0 && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-brand-500 text-white text-[10px] font-black">
              -{disc}%
            </span>
          )}
          {product.isFlash && (
            <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-lg bg-slate-900/80 text-amber-400 text-[10px] font-extrabold">
              ⚡ FLASH
            </span>
          )}
          <div
            className="absolute top-3 right-3 flex flex-col gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => toggleWishlist(pid)}
              title="Wishlist"
              className={`w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/90 flex items-center justify-center text-xs shadow hover:scale-110 transition-transform ${
                wished ? "text-rose-500" : "text-slate-600 dark:text-slate-300"
              }`}
            >
              ♥
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(pid)}
              title="Compare"
              className={`w-8 h-8 rounded-full bg-white/90 dark:bg-slate-900/90 flex items-center justify-center text-xs font-bold shadow hover:scale-110 transition-transform ${
                compared ? "text-indigo-600" : "text-slate-600 dark:text-slate-300"
              }`}
            >
              ⇄
            </button>
          </div>
        </div>

        <div className="p-4 pb-0">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-bold text-brand-500 truncate">{vendor.name}</span>
            <span>{product.brand}</span>
          </div>
          <h3
            onClick={() => setDetailProduct(product)}
            className="text-sm font-extrabold mt-1 line-clamp-2 cursor-pointer hover:text-brand-500"
          >
            {product.name}
          </h3>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-lg font-black">{fmt(product.price)}</span>
            {disc > 0 && (
              <span className="text-xs text-slate-400 line-through">{fmt(comparePrice)}</span>
            )}
          </div>
          <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-500 mt-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-amber-400 font-bold">★ {product.rating}</span>
              <span>({product.reviewsCount || product.numReviews || 0})</span>
              <span>&bull;</span>
              <span>{product.sold || 0} sold</span>
            </div>
            <Link
              href={`/product/${product.slug}`}
              className="text-[10px] font-bold text-slate-400 hover:text-brand-500"
            >
              Details →
            </Link>
          </div>
        </div>
      </div>

      <div className="p-4 pt-3">
        <button
          type="button"
          onClick={() => addToCart(product)}
          disabled={product.stock <= 0}
          className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-brand-500 hover:bg-brand-500 dark:hover:bg-brand-600 disabled:opacity-40 text-white text-xs font-extrabold uppercase tracking-wider transition-colors"
        >
          {product.stock <= 0 ? "Out of Stock" : "+ Add to Cart"}
        </button>
      </div>
    </div>
  );
}
