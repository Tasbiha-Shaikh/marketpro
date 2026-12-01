"use client";
import { useMarketplace } from "./MarketplaceContext";

export const useCart = () => {
  const ctx = useMarketplace();
  return {
    cart: ctx.cart,
    addToCart: ctx.addToCart,
    removeFromCart: (id) => {
      const idx = ctx.cart.findIndex((c) => c.productId === String(id));
      if (idx > -1) ctx.updateCartQty(idx, -ctx.cart[idx].qty);
    },
    updateQty: (id, qty) => {
      const idx = ctx.cart.findIndex((c) => c.productId === String(id));
      if (idx > -1) ctx.updateCartQty(idx, qty - ctx.cart[idx].qty);
    },
    clearCart: ctx.clearCart,
    total: ctx.cartTotals.grandTotal,
  };
};
