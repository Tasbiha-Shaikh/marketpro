"use client";
import { useState } from "react";
import { useMarketplace } from "../../../../context/MarketplaceContext";

export default function AddToCartButton({ product, variant }) {
  const { addToCart } = useMarketplace();
  const [added, setAdded] = useState(false);

  const handle = () => {
    addToCart(product, variant);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <button
      type="button"
      disabled={product.stock <= 0}
      onClick={handle}
      className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg transition-all"
    >
      {product.stock <= 0
        ? "Out of Stock"
        : added
        ? "✓ Added to Cart!"
        : "Add Selected Variant to Cart"}
    </button>
  );
}
