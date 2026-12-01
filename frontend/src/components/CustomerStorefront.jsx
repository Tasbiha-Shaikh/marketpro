"use client";
import { useEffect, useMemo, useState } from "react";
import { useMarketplace } from "../context/MarketplaceContext";
import { api } from "../lib/api";
import { HERO_SLIDES, fallbackProductImage, getProductId } from "../data/constants";
import ProductCard from "./ProductCard";

export default function CustomerStorefront() {
  const {
    categories,
    vendors,
    products,
    filterState,
    setFilterState,
    filterCategory,
    filterVendor,
    resetFilters,
    setOrdersModalOpen,
    showToast,
  } = useMarketplace();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [countdown, setCountdown] = useState(5 * 3600 + 42 * 60 + 19);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 6 * 3600 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const cdHours = String(Math.floor(countdown / 3600)).padStart(2, "0");
  const cdMins = String(Math.floor((countdown % 3600) / 60)).padStart(2, "0");
  const cdSecs = String(countdown % 60).padStart(2, "0");

  const activeSlide = HERO_SLIDES[currentSlide] || HERO_SLIDES[0];

  const approvedVendors = useMemo(
    () => vendors.filter((v) => v.status === "approved"),
    [vendors]
  );

  const flashDeals = useMemo(
    () => products.filter((p) => p.isFlash).slice(0, 4),
    [products]
  );

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.name === filterState.category),
    [categories, filterState.category]
  );

  const filteredProducts = useMemo(() => {
    const approvedIds = new Set(approvedVendors.map((v) => v.id || v.vendorId));
    let list = products.filter((p) => {
      if (approvedIds.size > 0 && !approvedIds.has(p.vendorId)) return false;
      if (filterState.category !== "All" && p.category !== filterState.category) return false;
      if (filterState.subCategory !== "All") {
        if (p.subCategory) {
          if (p.subCategory !== filterState.subCategory) return false;
        } else {
          const kw = filterState.subCategory.toLowerCase().split(" ")[0].replace(/s$/, "");
          const hay = `${p.name} ${p.desc || p.description || ""} ${p.category}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
      }
      if (filterState.vendor !== "All" && p.vendorId !== filterState.vendor) return false;
      if (Number(p.price) > filterState.maxPrice) return false;
      if (Number(p.rating) < filterState.minRating) return false;
      if (filterState.inStockOnly && Number(p.stock) <= 0) return false;
      if (filterState.flashOnly && !p.isFlash) return false;
      if (filterState.search) {
        const q = filterState.search.toLowerCase();
        const hay = `${p.name} ${p.brand || ""} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filterState.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (filterState.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (filterState.sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    if (filterState.sort === "bestselling")
      list = [...list].sort((a, b) => (b.sold || 0) - (a.sold || 0));

    return list;
  }, [products, approvedVendors, filterState]);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    try {
      await api.subscribeNewsletter(newsletterEmail);
    } catch {
      // still show confirmation toast
    }
    setNewsletterEmail("");
    showToast("Subscribed! Use code WELCOME15 for 15% OFF");
  };

  const scrollToCatalog = () => {
    const el = document.getElementById("catalogSection");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="block">
      {/* Hero Banner Slider */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-brand-900 text-white shadow-xl">
          <div className="p-8 sm:p-12 lg:p-14 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-brand-500/20 border border-brand-500/40 text-amber-400 text-xs font-extrabold tracking-wider">
                {activeSlide.badge}
              </span>
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
                {activeSlide.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activeSlide.sub}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (currentSlide === 1) filterCategory("Electronics", true);
                    else scrollToCatalog();
                  }}
                  className="px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all"
                >
                  {currentSlide === 2 ? "Explore Catalog" : activeSlide.cta}
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersModalOpen(true)}
                  className="px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold uppercase tracking-wider transition-all"
                >
                  Track Orders
                </button>
              </div>
            </div>

            <img
              src={activeSlide.img}
              alt="Hero Banner"
              onError={(e) => {
                e.currentTarget.src = fallbackProductImage("MarketPro");
              }}
              className="w-full md:w-80 lg:w-96 h-52 sm:h-64 object-cover rounded-2xl shadow-2xl border border-white/10"
            />
          </div>

          {/* Slide Indicators */}
          <div className="absolute bottom-4 left-8 flex items-center gap-2">
            {[0, 1, 2].map((i) => (
              <button
                type="button"
                key={i}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setCurrentSlide(i)}
                className={
                  i === currentSlide
                    ? "w-6 h-2 rounded-full bg-brand-500 transition-all"
                    : "w-2 h-2 rounded-full bg-white/40 transition-all"
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* 18-Category Horizontal Icon Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            Shop by Category 
          </h2>
          <button
            type="button"
            onClick={() => filterCategory("All")}
            className="text-xs font-bold text-brand-500 hover:underline"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2.5">
          <button
            type="button"
            onClick={() => filterCategory("All", true)}
            className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
              filterState.category === "All"
                ? "bg-brand-50 dark:bg-brand-950/40 border-brand-500 text-brand-600 shadow-sm"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-500"
            }`}
          >
            <span className="text-xl">🛍️</span>
            <span className="text-[11px] font-bold line-clamp-1">All Items</span>
          </button>

          {categories.map((c) => {
            const active = filterState.category === c.name;
            return (
              <button
                type="button"
                key={c.name}
                onClick={() => filterCategory(c.name, true)}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  active
                    ? "bg-brand-50 dark:bg-brand-950/40 border-brand-500 text-brand-600 shadow-sm"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-500"
                }`}
              >
                <span className="text-xl">{c.icon}</span>
                <span className="text-[11px] font-bold line-clamp-1">{c.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Flash Deals with Live Countdown */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 mt-8">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-xl bg-brand-500 text-white text-xs font-black uppercase tracking-wider">
                ⚡ Flash Deals
              </span>
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                <span className="text-slate-400 font-sans">Ends in:</span>
                <span className="px-2 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white">
                  {cdHours}
                </span>
                :
                <span className="px-2 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white">
                  {cdMins}
                </span>
                :
                <span className="px-2 py-1 rounded-lg bg-brand-500 text-white">{cdSecs}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilterState((prev) => ({ ...prev, flashOnly: true }));
                scrollToCatalog();
              }}
              className="text-xs font-extrabold text-brand-500 hover:underline"
            >
              See All Flash Deals &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
            {flashDeals.map((p) => (
              <ProductCard key={getProductId(p)} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Top Verified Vendors Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            Official &amp; Top-Rated Vendors
          </h2>
          <button
            type="button"
            onClick={() => filterVendor("All")}
            className="text-xs font-bold text-slate-500 hover:text-brand-500"
          >
            Reset Store Filter
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {approvedVendors.map((v) => {
            const vid = v.id || v.vendorId;
            return (
              <button
                type="button"
                key={vid}
                onClick={() => filterVendor(vid)}
                className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border text-left transition-all shadow-sm ${
                  filterState.vendor === vid
                    ? "border-brand-500 ring-2 ring-brand-500/20"
                    : "border-slate-200 dark:border-slate-800 hover:border-brand-500"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-brand-100 dark:bg-brand-950 text-brand-600 text-[10px] font-black uppercase">
                    {v.badge}
                  </span>
                  <span className="text-xs font-bold text-amber-500">★ {v.rating}</span>
                </div>
                <h3 className="text-sm font-black mt-2 truncate">{v.name}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {Number(v.sales || 0).toLocaleString()} orders fulfilled
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Catalog: Sidebar Multi-Facet Filters + Product Grid */}
      <section id="catalogSection" className="max-w-7xl mx-auto px-4 sm:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Multi-Facet Filter Sidebar */}
          <aside className="lg:col-span-3 space-y-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black uppercase tracking-wider">Filters</h3>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-brand-500 hover:underline"
              >
                Clear All
              </button>
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-xs font-extrabold text-slate-500 uppercase mb-2">
                Department
              </label>
              <select
                value={filterState.category}
                onChange={(e) => filterCategory(e.target.value, false)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none"
              >
                <option value="All">All  Categories</option>
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sub-Category Pills */}
            {selectedCategoryObj && (
              <div>
                <label className="block text-xs font-extrabold text-slate-500 uppercase mb-2">
                  Sub-Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {["All", ...selectedCategoryObj.subs].map((sub) => {
                    const isSelected = filterState.subCategory === sub;
                    return (
                      <button
                        type="button"
                        key={sub}
                        onClick={() =>
                          setFilterState((prev) => ({ ...prev, subCategory: sub }))
                        }
                        className={
                          isSelected
                            ? "px-2.5 py-1 rounded-lg bg-brand-500 text-white text-[11px] font-bold"
                            : "px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-brand-50 text-[11px] font-semibold"
                        }
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Vendor Filter */}
            <div>
              <label className="block text-xs font-extrabold text-slate-500 uppercase mb-2">
                Store / Vendor
              </label>
              <select
                value={filterState.vendor}
                onChange={(e) => filterVendor(e.target.value, false)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none"
              >
                <option value="All">All Verified Vendors</option>
                {approvedVendors.map((v) => {
                  const vid = v.id || v.vendorId;
                  return (
                    <option key={vid} value={vid}>
                      {v.name}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Price Range */}
            <div>
              <div className="flex justify-between text-xs font-extrabold text-slate-500 uppercase mb-1.5">
                <span>Max Price</span>
                <span className="text-brand-500">${filterState.maxPrice.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="10"
                max="2500"
                step="10"
                value={filterState.maxPrice}
                onChange={(e) =>
                  setFilterState((prev) => ({ ...prev, maxPrice: Number(e.target.value) }))
                }
                className="w-full accent-brand-500 cursor-pointer"
              />
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="block text-xs font-extrabold text-slate-500 uppercase mb-2">
                Customer Rating
              </label>
              <div className="space-y-1.5 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="ratingFilter"
                    checked={filterState.minRating === 0}
                    onChange={() => setFilterState((prev) => ({ ...prev, minRating: 0 }))}
                    className="accent-brand-500"
                  />
                  <span>All Ratings</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="ratingFilter"
                    checked={filterState.minRating === 4.5}
                    onChange={() => setFilterState((prev) => ({ ...prev, minRating: 4.5 }))}
                    className="accent-brand-500"
                  />
                  <span className="text-amber-500">★★★★★</span> <span>4.5 &amp; Up</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="ratingFilter"
                    checked={filterState.minRating === 4.0}
                    onChange={() => setFilterState((prev) => ({ ...prev, minRating: 4.0 }))}
                    className="accent-brand-500"
                  />
                  <span className="text-amber-500">★★★★☆</span> <span>4.0 &amp; Up</span>
                </label>
              </div>
            </div>

            {/* Availability */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterState.inStockOnly}
                  onChange={(e) =>
                    setFilterState((prev) => ({ ...prev, inStockOnly: e.target.checked }))
                  }
                  className="rounded accent-brand-500"
                />
                <span>In Stock Only</span>
              </label>
            </div>
          </aside>

          {/* Product Results Grid */}
          <div className="lg:col-span-9">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 mb-5">
              <div>
                <h2 className="text-base font-black">
                  {(filterState.category === "All"
                    ? "All Marketplace Products"
                    : filterState.category) +
                    (filterState.subCategory !== "All" ? ` › ${filterState.subCategory}` : "")}
                </h2>
                <p className="text-xs text-slate-500">
                  Showing {filteredProducts.length} product
                  {filteredProducts.length === 1 ? "" : "s"} from verified vendors
                </p>
              </div>
              <select
                value={filterState.sort}
                onChange={(e) =>
                  setFilterState((prev) => ({ ...prev, sort: e.target.value }))
                }
                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="bestselling">Best Selling</option>
              </select>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredProducts.map((p) => (
                  <ProductCard key={getProductId(p)} product={p} />
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800">
                <h3 className="text-lg font-black">No products match your filters</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try adjusting your price slider or clearing category filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Newsletter Signup */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-12">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-500">
              Exclusive Vouchers &amp; Drops
            </span>
            <h3 className="text-2xl font-black mt-1">Subscribe to MarketPro Insider</h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Get instant alerts on 11.11 flash deals and receive a $15 welcome voucher.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="flex w-full md:w-auto gap-2">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address..."
              className="flex-1 md:w-72 px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 font-extrabold text-xs uppercase tracking-wider shrink-0"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
