"use client";
import { useState } from "react";
import { useMarketplace } from "../context/MarketplaceContext";
import { fallbackProductImage, fmt } from "../data/constants";

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartOpen,
    setCartOpen,
    findProductById,
    getVendor,
    updateCartQty,
    applyCartCoupon,
    cartTotals,
    setCheckoutOpen,
  } = useMarketplace();

  const [couponCode, setCouponCode] = useState("");
  const { subtotal, discount, shipping, grandTotal } = cartTotals;

  const handleApplyCoupon = async () => {
    await applyCartCoupon(couponCode);
  };

  const openCheckout = () => {
    if (cart.length === 0) return;
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  return (
    <>
      {cartOpen && (
        <div
          onClick={() => setCartOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50"
        />
      )}
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl z-50 transform transition-transform duration-300 flex flex-col border-l border-slate-200 dark:border-slate-800 ${
          cartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h2 className="text-base font-black">Multi-Vendor Cart ({cartCount})</h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-1.5 rounded-xl hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 text-xs text-slate-400">
              Your multi-vendor cart is empty.
            </div>
          ) : (
            cart.map((item, idx) => {
              const p = findProductById(item.productId);
              if (!p) return null;
              const v = getVendor(p.vendorId);
              return (
                <div
                  key={`${item.productId}-${item.variant}`}
                  className="flex gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                >
                  <img
                    src={p.image || fallbackProductImage(p.name)}
                    alt={p.name}
                    onError={(e) => {
                      e.currentTarget.src = fallbackProductImage(p.name);
                    }}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-brand-500">
                      Vendor: {v.name}
                    </span>
                    <h4 className="text-xs font-extrabold truncate">{p.name}</h4>
                    <p className="text-[11px] text-slate-400">Variant: {item.variant}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs font-black">{fmt(p.price * item.qty)}</span>
                      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 rounded-lg px-2 py-0.5 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                        <button type="button" onClick={() => updateCartQty(idx, -1)}>
                          -
                        </button>
                        <span>{item.qty}</span>
                        <button type="button" onClick={() => updateCartQty(idx, 1)}>
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon (WELCOME15)"
              className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold uppercase outline-none"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold"
            >
              Apply
            </button>
          </div>

          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Items Subtotal</span>
              <span className="font-bold text-slate-900 dark:text-white">{fmt(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Coupon Discount</span>
                <span>-{fmt(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500">
              <span>Shipping</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {shipping === 0 ? "FREE" : fmt(shipping)}
              </span>
            </div>
            <div className="flex justify-between text-base font-black pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>Grand Total</span>
              <span className="text-brand-500">{fmt(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={openCheckout}
            disabled={cart.length === 0}
            className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg"
          >
            Proceed to Multi-Vendor Checkout
          </button>
        </div>
      </aside>
    </>
  );
}
