"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useMarketplace } from "@/context/MarketplaceContext";
import { fallbackProductImage, fmt, getProductId } from "@/data/constants";
import AddToCartButton from "./AddToCartButton";
import ProductCard from "@/components/ProductCard";

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params?.slug;
  const { products, getVendor, wishlist, toggleWishlist, toggleCompare, compareList, showToast, refreshBootstrap } =
    useMarketplace();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [variant, setVariant] = useState("Standard");
  const [reviewForm, setReviewForm] = useState({ userName: "", rating: 5, comment: "" });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getProduct(slug)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setVariant(data.variants?.[0] || "Standard");
      })
      .catch(() => {
        const local = products.find((p) => p.slug === slug);
        if (active && local) {
          setProduct(local);
          setVariant(local.variants?.[0] || "Standard");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, products]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const updated = await api.addReview(product.slug, reviewForm);
      setProduct(updated);
      setReviewForm({ userName: "", rating: 5, comment: "" });
      await refreshBootstrap();
      showToast("Review submitted!");
    } catch (err) {
      showToast(err.message || "Could not submit review", "warn");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 text-center text-sm text-slate-500">
        Loading product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-black mb-2">Product Not Found</h1>
        <p className="text-xs text-slate-500 mb-6">
          This listing may have been removed by the vendor.
        </p>
        <Link
          href="/"
          className="px-6 py-3 rounded-2xl bg-brand-500 text-white text-xs font-extrabold uppercase"
        >
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const vendor = getVendor(product.vendorId);
  const pid = getProductId(product);
  const comparePrice = Number(product.comparePrice || product.compareAtPrice || 0);
  const disc =
    comparePrice > product.price
      ? Math.round(((comparePrice - product.price) / comparePrice) * 100)
      : 0;
  const related = products
    .filter((p) => p.category === product.category && p.slug !== product.slug)
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      <div className="text-xs text-slate-500 flex items-center gap-2">
        <Link href="/" className="hover:text-brand-500 font-bold">
          Home
        </Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span className="text-slate-900 dark:text-white font-bold truncate">{product.name}</span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-2">
        <div className="bg-slate-100 dark:bg-slate-800 overflow-hidden group relative">
          <img
            src={product.image || fallbackProductImage(product.name)}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = fallbackProductImage(product.name);
            }}
            className="w-full h-full max-h-[480px] object-cover group-hover:scale-110 transition-transform duration-500"
          />
          {disc > 0 && (
            <span className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-brand-500 text-white text-xs font-black">
              -{disc}% OFF
            </span>
          )}
        </div>

        <div className="p-6 sm:p-10 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-brand-100 text-brand-600 font-extrabold">
                {product.category}
              </span>
              {product.subCategory && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-slate-500">
                  {product.subCategory}
                </span>
              )}
              <span className="text-slate-400">
                Sold by <strong className="text-slate-900 dark:text-white">{vendor.name}</strong>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black leading-tight">{product.name}</h1>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-amber-500 font-black">★ {product.rating}</span>
              <span className="text-slate-400">
                ({product.reviewsCount || product.numReviews || 0} reviews)
              </span>
              <span className="text-slate-400">&bull;</span>
              <span className="text-slate-500 font-semibold">{product.sold || 0} sold</span>
              <span className="text-slate-400">&bull;</span>
              <span className="text-emerald-600 font-bold">{product.stock} in stock</span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-brand-500">{fmt(product.price)}</span>
              {disc > 0 && (
                <span className="text-base text-slate-400 line-through">{fmt(comparePrice)}</span>
              )}
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {product.desc || product.description}
            </p>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                Select Variant
              </label>
              <select
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none"
              >
                {(product.variants?.length ? product.variants : ["Standard"]).map((vr) => (
                  <option key={vr} value={vr}>
                    {vr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <AddToCartButton product={product} variant={variant} />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => toggleWishlist(pid)}
                className={`py-2.5 rounded-xl border font-bold transition-colors ${
                  wishlist.includes(pid)
                    ? "border-rose-500 text-rose-500 bg-rose-50 dark:bg-rose-950/30"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                {wishlist.includes(pid) ? "♥ In Wishlist" : "♡ Add to Wishlist"}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(pid)}
                className={`py-2.5 rounded-xl border font-bold transition-colors ${
                  compareList.includes(pid)
                    ? "border-indigo-500 text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                {compareList.includes(pid) ? "⇄ In Compare" : "⇄ Compare"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 self-start">
          <h2 className="text-base font-black mb-4">Write a Customer Review</h2>
          <form onSubmit={handleReviewSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Your Name</label>
              <input
                type="text"
                required
                value={reviewForm.userName}
                onChange={(e) => setReviewForm({ ...reviewForm, userName: e.target.value })}
                placeholder="Alex Morgan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Rating</label>
              <select
                value={reviewForm.rating}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-bold"
              >
                <option value={5}>★★★★★ (5 - Excellent)</option>
                <option value={4}>★★★★☆ (4 - Good)</option>
                <option value={3}>★★★☆☆ (3 - Average)</option>
                <option value={2}>★★☆☆☆ (2 - Fair)</option>
                <option value={1}>★☆☆☆☆ (1 - Poor)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Review</label>
              <textarea
                rows={3}
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share your experience with this product..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3 rounded-xl bg-slate-900 dark:bg-brand-500 text-white font-extrabold uppercase tracking-wider"
            >
              {submittingReview ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-black mb-4">
            Verified Customer Reviews ({product.reviews?.length || 0})
          </h2>
          {!product.reviews || product.reviews.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">
              Be the first buyer to leave a written review for this product!
            </p>
          ) : (
            <div className="space-y-3">
              {product.reviews.map((rev, idx) => (
                <div
                  key={rev._id || idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <strong className="font-extrabold">{rev.userName}</strong>
                    <span className="text-amber-500 font-bold">{"★".repeat(rev.rating)}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div>
          <h2 className="text-lg font-black mb-4">More from {product.category}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={getProductId(p)} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
