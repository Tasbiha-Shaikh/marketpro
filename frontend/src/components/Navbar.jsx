"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMarketplace } from "../context/MarketplaceContext";
import { fallbackProductImage, fmt, getProductId } from "../data/constants";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    categories,
    products,
    orders,
    cartCount,
    wishlist,
    compareList,
    roleView,
    switchRoleView,
    filterState,
    setFilterState,
    filterCategory,
    resetFilters,
    getVendor,
    toggleTheme,
    setCartOpen,
    megaMenuOpen,
    setMegaMenuOpen,
    setDetailProduct,
    setOrdersModalOpen,
    setWishlistModalOpen,
    setCompareModalOpen,
    copyCoupon,
    user,
    logout,
  } = useMarketplace();

  const [searchTerm, setSearchTerm] = useState(filterState.search || "");
  const [showDropdown, setShowDropdown] = useState(false);
  const searchWrapRef = useRef(null);

  useEffect(() => {
    setSearchTerm(filterState.search || "");
  }, [filterState.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const autocompleteMatches = (() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.brand || "").toLowerCase().includes(q)
      )
      .slice(0, 5);
  })();

  const handleSearchChange = (val) => {
    setSearchTerm(val);
    const q = val.trim().toLowerCase();
    if (!q) {
      setShowDropdown(false);
      setFilterState((prev) => ({ ...prev, search: "" }));
    } else {
      setShowDropdown(true);
    }
  };

  const applySearch = () => {
    setFilterState((prev) => ({ ...prev, search: searchTerm.trim().toLowerCase() }));
    setShowDropdown(false);
    if (pathname !== "/") {
      router.push("/");
    } else {
      switchRoleView("customer");
      setTimeout(() => {
        const el = document.getElementById("catalogSection");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    }
  };

  const handlePortalClick = (role) => {
    switchRoleView(role);
    if (pathname !== "/") router.push("/");
  };

  const handleLogoClick = () => {
    const ownPortal =
      user?.role === "admin" ? "admin" : user?.role === "vendor" ? "vendor" : "customer";
    switchRoleView(ownPortal);
    if (ownPortal === "customer") resetFilters();
    if (pathname !== "/") router.push("/");
  };

  const handleSelectCategory = (catName, subName = "All") => {
    filterCategory(catName, true, subName);
    setMegaMenuOpen(false);
    if (pathname !== "/") router.push("/");
  };

  return (
    <>
      {/* Top Announcement & Role Switcher Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-2 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-brand-500">⚡ Free Delivery on orders over $50</span>
            <span className="hidden md:inline text-slate-400">|</span>
            <button
              type="button"
              onClick={() => copyCoupon("WELCOME15")}
              className="hidden md:inline hover:text-white transition-colors"
            >
              Promo Code: <strong className="text-amber-400">WELCOME15</strong> (15% OFF)
            </button>
          </div>

          {user && (
            <div className="flex items-center gap-3 flex-wrap">
              {/* Only show the user's own Portal badge after signing in */}
              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 px-2 font-bold">
                  Portal:
                </span>
                {user.role === "customer" && (
                  <button
                    type="button"
                    onClick={() => handlePortalClick("customer")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-500 text-white transition-all"
                  >
                    Customer Store
                  </button>
                )}
                {user.role === "vendor" && (
                  <button
                    type="button"
                    onClick={() => handlePortalClick("vendor")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-500 text-white transition-all"
                  >
                    Vendor Dashboard
                  </button>
                )}
                {user.role === "admin" && (
                  <button
                    type="button"
                    onClick={() => handlePortalClick("admin")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-500 text-white transition-all"
                  >
                    Admin Panel
                  </button>
                )}
              </div>

              {/* Account Auth Links (when signed in) */}
              <div className="flex items-center gap-2 text-[11px]">
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-bold"
                  >
                    /admin
                  </Link>
                )}
                <Link href="/account" className="text-slate-300 hover:text-white font-bold">
                  Hi, {user.name.split(" ")[0]}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Main Header & Mega Menu Trigger */}
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-3 sm:gap-6">
            {/* Logo & Categories Mega Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleLogoClick}
                className="flex items-center gap-2.5 text-left group"
              >
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-500 to-amber-500 flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
                  M
                </div>
                <div>
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-none block">
                    Market<span className="text-brand-500">Pro</span>
                  </span>
                  <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                    Multi-Vendor Mall
                  </span>
                </div>
              </button>

              {/* Mega Menu Button */}
              <div className="relative hidden lg:block ml-2">
                <button
                  type="button"
                  onClick={() => setMegaMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <svg className="w-4 h-4 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  <span>All Categories</span>
                </button>
              </div>
            </div>

            {/* Search Bar with Live Autocomplete */}
            <div ref={searchWrapRef} className="hidden sm:block flex-1 max-w-2xl relative">
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onFocus={() => {
                    if (searchTerm.trim()) setShowDropdown(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applySearch();
                    }
                  }}
                  placeholder="Search across categories, brands, or verified vendors..."
                  className="w-full pl-4 pr-12 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-sm outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={applySearch}
                  aria-label="Search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>

              {/* Autocomplete Dropdown */}
              {showDropdown && autocompleteMatches.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50">
                  {autocompleteMatches.map((p) => (
                    <button
                      type="button"
                      key={getProductId(p)}
                      onClick={() => {
                        setDetailProduct(p);
                        setShowDropdown(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-left border-b last:border-0 border-slate-100 dark:border-slate-800"
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.src = fallbackProductImage(p.name);
                        }}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate">{p.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {p.category} &bull; {getVendor(p.vendorId).name}
                        </p>
                      </div>
                      <span className="text-xs font-black text-brand-500">{fmt(p.price)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Utility Icons: Orders, Compare, Wishlist, Dark Mode, Cart */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMegaMenuOpen((prev) => !prev)}
                title="Browse Categories"
                className="lg:hidden p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
              >
                <svg className="w-5 h-5 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setOrdersModalOpen(true)}
                title="My Orders & Live Tracking"
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 relative transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                {orders.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {orders.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCompareModalOpen(true)}
                title="Compare Products"
                className="hidden md:flex p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 relative transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                {compareList.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {compareList.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setWishlistModalOpen(true)}
                title="Wishlist"
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 relative transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                {wishlist.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                title="Toggle Dark Mode"
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
              >
                <svg className="w-5 h-5 hidden dark:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <svg className="w-5 h-5 block dark:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/20 transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>{cartCount}</span>
              </button>

              {!user && (
                <div className="flex items-center gap-1.5 ml-0.5">
                  <Link
                    href="/login"
                    className="px-3 py-2 rounded-xl text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className="px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-900 dark:bg-slate-800 hover:bg-brand-500 text-white transition-colors whitespace-nowrap"
                  >
                    Join
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Responsive Search Bar */}
          <div className="sm:hidden pb-3">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setFilterState((prev) => ({ ...prev, search: e.target.value.trim().toLowerCase() }));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applySearch();
                }}
                placeholder="Search brands..."
                className="w-full pl-4 pr-10 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none focus:border-brand-500 border border-transparent"
              />
              <button
                type="button"
                onClick={applySearch}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-brand-500 text-white"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mega Menu Drawer (18 Categories + Subcategories) */}
        {megaMenuOpen && (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl max-h-[75vh] overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-6">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-black uppercase tracking-wider text-brand-500">
                  Browse All  Marketplace Categories
                </h3>
                <button
                  type="button"
                  onClick={() => setMegaMenuOpen(false)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Close ✕
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
                {categories.map((c) => (
                  <div
                    key={c.name}
                    className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(c.name, "All")}
                      className="font-extrabold text-slate-900 dark:text-white hover:text-brand-500 flex items-center gap-1.5 text-left"
                    >
                      <span>{c.icon}</span>
                      <span>{c.name}</span>
                    </button>
                    <ul className="mt-1.5 space-y-1 text-[11px] text-slate-500 pl-5">
                      {c.subs.map((sub) => (
                        <li key={sub}>
                          <button
                            type="button"
                            onClick={() => handleSelectCategory(c.name, sub)}
                            className="hover:text-brand-500 text-left"
                          >
                            {sub}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
