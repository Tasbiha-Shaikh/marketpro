"use client";
import Link from "next/link";
import { useMarketplace } from "../../../context/MarketplaceContext";
import { fallbackProductImage, fmt } from "../../../data/constants";

export default function CartPage() {
  const {
    cart,
    findProductById,
    getVendor,
    updateCartQty,
    clearCart,
    cartTotals,
    setCheckoutOpen,
  } = useMarketplace();

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h1 className="text-2xl font-black">Your Multi-Vendor Cart is Empty</h1>
          <p className="text-xs text-slate-500">
            Browse categories from our verified flagship vendors.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-2xl bg-brand-500 text-white text-xs font-extrabold uppercase tracking-wider"
          >
            Explore Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Multi-Vendor Shopping Cart</h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-bold text-rose-500 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          {cart.map((item, idx) => {
            const p = findProductById(item.productId);
            if (!p) return null;
            return (
              <div
                key={`${item.productId}-${item.variant}`}
                className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800"
              >
                <img
                  src={p.image || fallbackProductImage(p.name)}
                  alt={p.name}
                  onError={(e) => {
                    e.currentTarget.src = fallbackProductImage(p.name);
                  }}
                  className="w-20 h-20 rounded-xl object-cover"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-brand-500">
                    {getVendor(p.vendorId).name}
                  </span>
                  <h3 className="text-sm font-extrabold truncate">{p.name}</h3>
                  <p className="text-xs text-slate-400">Variant: {item.variant}</p>
                </div>
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold">
                  <button type="button" onClick={() => updateCartQty(idx, -1)}>
                    -
                  </button>
                  <span>{item.qty}</span>
                  <button type="button" onClick={() => updateCartQty(idx, 1)}>
                    +
                  </button>
                </div>
                <span className="text-sm font-black w-20 text-right">
                  {fmt(p.price * item.qty)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 self-start space-y-4">
          <h2 className="text-base font-black">Order Summary</h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {fmt(cartTotals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Shipping</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {cartTotals.shipping === 0 ? "FREE" : fmt(cartTotals.shipping)}
              </span>
            </div>
            <div className="flex justify-between text-base font-black pt-3 border-t border-slate-200 dark:border-slate-800">
              <span>Grand Total</span>
              <span className="text-brand-500">{fmt(cartTotals.grandTotal)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg"
          >
            Proceed to Split Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
