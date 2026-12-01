"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { DEFAULT_CATEGORIES, getProductId } from "../data/constants";

const MarketplaceContext = createContext(null);

const INITIAL_FILTERS = {
  category: "All",
  subCategory: "All",
  vendor: "All",
  maxPrice: 2500,
  minRating: 0,
  inStockOnly: false,
  flashOnly: false,
  search: "",
  sort: "featured",
};

export function MarketplaceProvider({ children }) {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([
    { code: "WELCOME15", type: "percentage", value: 15 },
    { code: "SAVE25", type: "fixed", value: 25 },
  ]);
  const [commissionRate, setCommissionRate] = useState(10);
  const [bootstrapped, setBootstrapped] = useState(false);

  const [roleView, setRoleView] = useState("customer");
  const [darkMode, setDarkMode] = useState(false);
  const [filterState, setFilterState] = useState(INITIAL_FILTERS);

  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState(["101", "107"]);
  const [compareList, setCompareList] = useState(["101", "103"]);
  const [activeCoupon, setActiveCoupon] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((msg, type = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      if (data.categories?.length) setCategories(data.categories);
      if (data.vendors) setVendors(data.vendors);
      if (data.products) setProducts(data.products);
      if (data.orders) setOrders(data.orders);
      if (data.coupons) setCoupons(data.coupons);
      if (data.commissionRate != null) setCommissionRate(data.commissionRate);
    } catch {
      // Fallback if API isn't reachable
    } finally {
      setBootstrapped(true);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  // Hydrate localStorage state & listen to auth changes
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("marketpro_cart");
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedWishlist = localStorage.getItem("marketpro_wishlist");
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist));
      const savedCompare = localStorage.getItem("marketpro_compare");
      if (savedCompare) setCompareList(JSON.parse(savedCompare));
      const savedTheme = localStorage.getItem("marketpro_theme");
      if (savedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }
      const savedUser = localStorage.getItem("user");
      if (savedUser) setUser(JSON.parse(savedUser));
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }

    const onAuthChange = () => {
      try {
        const u = localStorage.getItem("user");
        setUser(u ? JSON.parse(u) : null);
      } catch {
        setUser(null);
      }
      refreshBootstrap();
    };
    window.addEventListener("auth-change", onAuthChange);
    window.addEventListener("storage", onAuthChange);
    return () => {
      window.removeEventListener("auth-change", onAuthChange);
      window.removeEventListener("storage", onAuthChange);
    };
  }, [refreshBootstrap]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("marketpro_cart", JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("marketpro_wishlist", JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("marketpro_compare", JSON.stringify(compareList));
  }, [compareList, hydrated]);

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("marketpro_theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  const getAllowedRoleView = useCallback((u) => {
    if (u?.role === "admin") return "admin";
    if (u?.role === "vendor") return "vendor";
    return "customer";
  }, []);

  const switchRoleView = useCallback(
    (role) => {
      const allowed = getAllowedRoleView(user);
      setRoleView(role === allowed ? role : allowed);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [user, getAllowedRoleView]
  );

  useEffect(() => {
    setRoleView(getAllowedRoleView(user));
  }, [user, getAllowedRoleView]);

  const loginWithCredentials = useCallback(
    async ({ email, password }) => {
      const data = await api.login({ email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      window.dispatchEvent(new Event("auth-change"));
      return data.user;
    },
    []
  );

  const getVendor = useCallback(
    (id) =>
      vendors.find((v) => v.id === id || v.vendorId === id) ||
      vendors[0] || {
        id: "v1",
        name: "NovaTech Official",
        rating: 4.9,
        sales: 4820,
        wallet: 0,
        status: "approved",
        badge: "Mall",
      },
    [vendors]
  );

  const findProductById = useCallback(
    (id) =>
      products.find(
        (p) =>
          getProductId(p) === String(id) ||
          String(p._id) === String(id) ||
          p.slug === String(id)
      ),
    [products]
  );

  // Cart operations
  const addToCart = useCallback(
    (productOrId, variant = null, qtyToAdd = 1) => {
      const p = typeof productOrId === "object" ? productOrId : findProductById(productOrId);
      if (!p || p.stock <= 0) return;
      const pid = getProductId(p);
      const chosenVariant = variant || p.variants?.[0] || "Standard";

      setCart((prev) => {
        const idx = prev.findIndex((c) => c.productId === pid && c.variant === chosenVariant);
        if (idx > -1) {
          const existing = prev[idx];
          if (existing.qty >= p.stock) {
            showToast("Max stock reached", "warn");
            return prev;
          }
          const updated = [...prev];
          updated[idx] = { ...existing, qty: Math.min(p.stock, existing.qty + qtyToAdd) };
          showToast(`Added "${p.name}" to cart`);
          return updated;
        }
        showToast(`Added "${p.name}" to cart`);
        return [
          ...prev,
          { productId: pid, slug: p.slug, variant: chosenVariant, qty: Math.min(p.stock, qtyToAdd) },
        ];
      });
    },
    [findProductById, showToast]
  );

  const updateCartQty = useCallback(
    (idx, delta) => {
      setCart((prev) => {
        const next = [...prev];
        const item = next[idx];
        if (!item) return prev;
        const p = findProductById(item.productId);
        const newQty = item.qty + delta;
        if (newQty <= 0) {
          next.splice(idx, 1);
          if (next.length === 0) setActiveCoupon(null);
          return next;
        }
        next[idx] = { ...item, qty: p ? Math.min(p.stock, newQty) : newQty };
        return next;
      });
    },
    [findProductById]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setActiveCoupon(null);
  }, []);

  const applyCartCoupon = useCallback(
    async (codeRaw) => {
      const code = String(codeRaw || "").trim().toUpperCase();
      if (!code) return false;
      try {
        const res = await api.validateCoupon(code);
        setActiveCoupon(res.coupon);
        showToast(`Coupon ${res.coupon.code} applied!`);
        return true;
      } catch {
        const localFound = coupons.find((c) => c.code === code);
        if (localFound) {
          setActiveCoupon(localFound);
          showToast(`Coupon ${localFound.code} applied!`);
          return true;
        }
        showToast("Invalid coupon code", "warn");
        return false;
      }
    },
    [coupons, showToast]
  );

  const cartTotals = useMemo(() => {
    let subtotal = 0;
    cart.forEach((c) => {
      const p = findProductById(c.productId);
      if (p) subtotal += p.price * c.qty;
    });
    let discount = 0;
    if (activeCoupon && subtotal > 0) {
      discount =
        activeCoupon.type === "percentage"
          ? subtotal * (activeCoupon.value / 100)
          : Math.min(subtotal, activeCoupon.value);
    }
    const shipping = subtotal === 0 ? 0 : subtotal >= 50 ? 0 : 7.99;
    const grandTotal = Math.max(0, subtotal - discount + shipping);
    return { subtotal, discount, shipping, grandTotal };
  }, [cart, activeCoupon, findProductById]);

  const toggleWishlist = useCallback(
    (productOrId) => {
      const pid = typeof productOrId === "object" ? getProductId(productOrId) : String(productOrId);
      setWishlist((prev) =>
        prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
      );
      showToast("Wishlist updated");
    },
    [showToast]
  );

  const toggleCompare = useCallback(
    (productOrId) => {
      const pid = typeof productOrId === "object" ? getProductId(productOrId) : String(productOrId);
      setCompareList((prev) => {
        let next;
        if (prev.includes(pid)) {
          next = prev.filter((x) => x !== pid);
        } else {
          next = prev.length >= 3 ? [...prev.slice(1), pid] : [...prev, pid];
        }
        showToast(`Compare list (${next.length}/3)`);
        return next;
      });
    },
    [showToast]
  );

  const copyCoupon = useCallback(
    (code) => {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      showToast(`Copied coupon "${code}"!`);
    },
    [showToast]
  );

  const scrollToCatalog = () => {
    if (typeof document !== "undefined") {
      const el = document.getElementById("catalogSection");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const filterCategory = useCallback((cat, shouldScroll = true, subCat = "All") => {
    setRoleView("customer");
    setFilterState((prev) => ({
      ...prev,
      category: cat,
      subCategory: subCat,
      flashOnly: false,
    }));
    if (shouldScroll) setTimeout(scrollToCatalog, 50);
  }, []);

  const filterVendor = useCallback((vid, shouldScroll = true) => {
    setRoleView("customer");
    setFilterState((prev) => ({ ...prev, vendor: vid }));
    if (shouldScroll) setTimeout(scrollToCatalog, 50);
  }, []);

  const resetFilters = useCallback(() => {
    setFilterState(INITIAL_FILTERS);
  }, []);

  const placeMultiVendorOrder = useCallback(
    async ({ customer, phone, address, payment }) => {
      const payload = {
        customer,
        phone,
        address,
        payment,
        couponCode: activeCoupon?.code || "",
        items: cart.map((c) => ({
          productId: c.productId,
          variant: c.variant,
          qty: c.qty,
        })),
      };
      const order = await api.placeOrder(payload);
      setOrders((prev) => [order, ...prev]);
      clearCart();
      await refreshBootstrap();
      return order;
    },
    [activeCoupon, cart, clearCart, refreshBootstrap]
  );

  const addVendorProduct = useCallback(
    async (body) => {
      const created = await api.createProduct(body);
      await refreshBootstrap();
      showToast(`Published "${created.name}" to marketplace!`);
      return created;
    },
    [refreshBootstrap, showToast]
  );

  const updateMarketplaceProduct = useCallback(
    async (id, body) => {
      const updated = await api.updateProduct(id, body);
      await refreshBootstrap();
      showToast(`Updated "${updated.name}"`);
      return updated;
    },
    [refreshBootstrap, showToast]
  );

  const removeVendorProduct = useCallback(
    async (id) => {
      await api.deleteProduct(id);
      await refreshBootstrap();
      showToast("Product removed");
    },
    [refreshBootstrap, showToast]
  );

  const updateSubOrderStatus = useCallback(
    async (subId, status) => {
      await api.updateSubOrderStatus(subId, status);
      await refreshBootstrap();
      showToast(`Order ${subId} marked as ${status}`);
    },
    [refreshBootstrap, showToast]
  );

  const requestVendorPayout = useCallback(
    async (vendorId) => {
      try {
        const res = await api.requestVendorPayout(vendorId);
        await refreshBootstrap();
        showToast(
          `Payout of $${Number(res.amount).toFixed(2)} initiated to ${res.vendor.name} bank account!`
        );
      } catch (e) {
        showToast(e.message || "No available wallet balance", "warn");
      }
    },
    [refreshBootstrap, showToast]
  );

  const toggleVendorStatus = useCallback(
    async (vendorId) => {
      const v = await api.toggleVendorStatus(vendorId);
      await refreshBootstrap();
      showToast(`${v.name} is now ${v.status}`);
    },
    [refreshBootstrap, showToast]
  );

  const saveCommissionRate = useCallback(
    async (rate) => {
      const res = await api.updateCommissionRate(rate);
      setCommissionRate(res.commissionRate);
      showToast(`Platform commission updated to ${res.commissionRate}%`);
    },
    [showToast]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    window.dispatchEvent(new Event("auth-change"));
    showToast("Logged out");
  }, [showToast]);

  const value = {
    categories,
    vendors,
    products,
    orders,
    coupons,
    commissionRate,
    bootstrapped,
    refreshBootstrap,
    roleView,
    setRoleView,
    switchRoleView,
    darkMode,
    toggleTheme,
    filterState,
    setFilterState,
    filterCategory,
    filterVendor,
    resetFilters,
    user,
    setUser,
    loginWithCredentials,
    logout,
    cart,
    cartCount: cart.reduce((s, i) => s + i.qty, 0),
    addToCart,
    updateCartQty,
    clearCart,
    activeCoupon,
    applyCartCoupon,
    cartTotals,
    cartOpen,
    setCartOpen,
    megaMenuOpen,
    setMegaMenuOpen,
    wishlist,
    toggleWishlist,
    compareList,
    toggleCompare,
    detailProduct,
    setDetailProduct,
    checkoutOpen,
    setCheckoutOpen,
    ordersModalOpen,
    setOrdersModalOpen,
    wishlistModalOpen,
    setWishlistModalOpen,
    compareModalOpen,
    setCompareModalOpen,
    getVendor,
    findProductById,
    placeMultiVendorOrder,
    addVendorProduct,
    updateMarketplaceProduct,
    removeVendorProduct,
    updateSubOrderStatus,
    requestVendorPayout,
    toggleVendorStatus,
    saveCommissionRate,
    copyCoupon,
    showToast,
    toasts,
  };

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export const useMarketplace = () => useContext(MarketplaceContext);
