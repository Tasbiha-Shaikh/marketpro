"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { useMarketplace } from "../context/MarketplaceContext";
import { fallbackProductImage, fmt, getProductId } from "../data/constants";
import ImageUploader from "./ImageUploader";

const TABS = [
  { id: "overview", label: "Sales & Overview" },
  { id: "products", label: "Products & Stock" },
  { id: "orders", label: "Orders" },
  { id: "reviews", label: "Reviews" },
  { id: "queries", label: "Customer Queries" },
  { id: "vendors", label: "Vendors & Users" },
];

const csvCell = (val) => {
  const s = String(val ?? "");
  // Neutralize CSV formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export default function AdminDashboard() {
  const {
    user,
    categories,
    loginWithCredentials,
    addVendorProduct,
    updateMarketplaceProduct,
    removeVendorProduct,
    updateSubOrderStatus,
    toggleVendorStatus,
    saveCommissionRate,
    refreshBootstrap,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);

  // Admin Login Gate state
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Products & Stock state
  const [prodSearch, setProdSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [editingProduct, setEditingProduct] = useState(null);
  const [newProd, setNewProd] = useState({
    name: "",
    category: categories[0]?.name || "Electronics",
    subCategory: "General",
    brand: "",
    vendorId: "v1",
    price: "",
    comparePrice: "",
    stock: "20",
    variants: "Standard",
    image: "",
    desc: "",
    isFlash: false,
  });

  // Orders search
  const [orderSearch, setOrderSearch] = useState("");

  // Settings & Coupons
  const [rateInput, setRateInput] = useState(10);
  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percentage",
    value: "10",
    description: "",
  });

  const isAdmin = user?.role === "admin";

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, hl] = await Promise.all([api.getAdminOverview(), api.getHealth()]);
      setOverview(ov);
      setHealth(hl);
      setRateInput(ov.commissionRate ?? 10);
    } catch (err) {
      showToast(err.message || "Failed to load admin overview", "warn");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleAdminSignIn = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const logged = await loginWithCredentials(loginForm);
      if (logged.role !== "admin") {
        setLoginError("This account does not have Administrator privileges.");
      } else {
        showToast("Signed in to Admin Portal");
      }
    } catch (err) {
      setLoginError(err.message || "Sign in failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const list = overview?.products || [];
    return list.filter((p) => {
      if (stockFilter === "low" && !(Number(p.stock) > 0 && Number(p.stock) <= 5)) return false;
      if (stockFilter === "out" && Number(p.stock) > 0) return false;
      if (prodSearch.trim()) {
        const q = prodSearch.toLowerCase();
        const hay = `${p.name} ${p.brand} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [overview?.products, stockFilter, prodSearch]);

  const filteredOrders = useMemo(() => {
    const list = overview?.orders || [];
    if (!orderSearch.trim()) return list;
    const q = orderSearch.toLowerCase();
    return list.filter(
      (o) =>
        (o.masterId || "").toLowerCase().includes(q) ||
        (o.customer || "").toLowerCase().includes(q) ||
        (o.address || "").toLowerCase().includes(q)
    );
  }, [overview?.orders, orderSearch]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await addVendorProduct({
        ...newProd,
        price: Number(newProd.price),
        comparePrice: Number(newProd.comparePrice) || 0,
        stock: parseInt(newProd.stock, 10) || 0,
        variants: newProd.variants
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setNewProd({
        name: "",
        category: categories[0]?.name || "Electronics",
        subCategory: "General",
        brand: "",
        vendorId: "v1",
        price: "",
        comparePrice: "",
        stock: "20",
        variants: "Standard",
        image: "",
        desc: "",
        isFlash: false,
      });
      await loadAdminData();
    } catch (err) {
      showToast(err.message || "Failed to create product", "warn");
    }
  };

  const handleSaveEditProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const id = getProductId(editingProduct);
      await updateMarketplaceProduct(id, {
        name: editingProduct.name,
        category: editingProduct.category,
        brand: editingProduct.brand,
        price: Number(editingProduct.price),
        comparePrice: Number(editingProduct.comparePrice) || 0,
        stock: Math.max(0, parseInt(editingProduct.stock, 10) || 0),
        isFlash: Boolean(editingProduct.isFlash),
        image: editingProduct.image,
        desc: editingProduct.desc || editingProduct.description,
      });
      setEditingProduct(null);
      await loadAdminData();
    } catch (err) {
      showToast(err.message || "Failed to update product", "warn");
    }
  };

  const handleQuickStock = async (p, delta) => {
    const nextStock = Math.max(0, Number(p.stock || 0) + delta);
    await updateMarketplaceProduct(getProductId(p), { stock: nextStock });
    await loadAdminData();
  };

  const handleDeleteProduct = async (id) => {
    await removeVendorProduct(id);
    await loadAdminData();
  };

  const handleOrderStatusChange = async (subId, status) => {
    await updateSubOrderStatus(subId, status);
    await loadAdminData();
  };

  const handleDeleteReview = async (slug, reviewId) => {
    try {
      await api.deleteReview(slug, reviewId);
      showToast("Review deleted");
      await Promise.all([loadAdminData(), refreshBootstrap()]);
    } catch (err) {
      showToast(err.message || "Failed to delete review", "warn");
    }
  };

  const handleQueryStatus = async (id, status) => {
    try {
      await api.updateQueryStatus(id, status);
      showToast(`Query marked ${status}`);
      await loadAdminData();
    } catch (err) {
      showToast(err.message || "Failed to update query", "warn");
    }
  };

  const handleDeleteQuery = async (id) => {
    try {
      await api.deleteQuery(id);
      showToast("Query deleted");
      await loadAdminData();
    } catch (err) {
      showToast(err.message || "Failed to delete query", "warn");
    }
  };

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    try {
      await api.createCoupon(couponForm);
      setCouponForm({ code: "", type: "percentage", value: "10", description: "" });
      showToast("Coupon created!");
      await Promise.all([loadAdminData(), refreshBootstrap()]);
    } catch (err) {
      showToast(err.message || "Failed to add coupon", "warn");
    }
  };

  const handleDeleteCoupon = async (code) => {
    try {
      await api.deleteCoupon(code);
      showToast(`Coupon ${code} removed`);
      await Promise.all([loadAdminData(), refreshBootstrap()]);
    } catch (err) {
      showToast(err.message || "Failed to delete coupon", "warn");
    }
  };

  const exportOrdersCSV = () => {
    const orders = overview?.orders || [];
    const rows = [
      ["MasterOrderID", "Customer", "Address", "Payment", "Coupon", "GrandTotal", "Date"],
      ...orders.map((o) => [
        csvCell(o.masterId),
        csvCell(o.customer),
        csvCell(o.address),
        csvCell(o.payment),
        csvCell(o.couponCode || "-"),
        csvCell(o.grandTotal),
        csvCell(new Date(o.createdAt || Date.now()).toLocaleDateString()),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "marketpro-orders-report.csv";
    a.click();
    showToast("Sanitized CSV Report Downloaded!");
  };

  // Protected Admin Gate
  if (!isAdmin) {
    return (
      <section className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div>
            <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase">
              Protected Admin Portal
            </span>
            <h1 className="text-2xl font-black mt-1">Administrator Sign In</h1>
            <p className="text-xs text-slate-500">
              Admin authentication is enforced via JWT to protect store inventory, sales, orders,
              reviews, and customer queries.
            </p>
          </div>

          <form onSubmit={handleAdminSignIn} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="admin@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Password</label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:border-brand-500"
              />
            </div>
            {loginError && <p className="text-rose-500 font-bold">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold uppercase tracking-wider shadow-lg"
            >
              {loggingIn ? "Verifying..." : "Unlock Admin Portal"}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const m = overview?.metrics || {};

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black">
              PLATFORM SUPER ADMIN
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black ${
                health?.dbConnected
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              DB: {health?.dbConnected ? "MongoDB Connected" : "Memory Fallback (Set MONGO_URI)"}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black ${
                health?.supabaseConfigured
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Supabase Bucket: {health?.supabaseConfigured ? "Ready" : "Not Configured"}
            </span>
          </div>
          <h1 className="text-2xl font-black mt-1">
            Complete Store Governance — Products, Stock, Sales, Orders, Reviews &amp; Queries
          </h1>
          <p className="text-xs text-slate-500">
            Signed in as <strong>{user.email}</strong> &bull; Full real-time marketplace control
            center.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={loadAdminData}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold hover:bg-slate-200"
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
          <button
            type="button"
            onClick={exportOrdersCSV}
            className="px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-extrabold uppercase tracking-wider"
          >
            ⬇ Export Orders CSV
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase text-slate-400">Live Order Sales</p>
          <p className="text-xl font-black text-brand-500 mt-1">{fmt(m.totalRevenue)}</p>
          <p className="text-[10px] text-slate-500">Commission: {fmt(m.totalCommission)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase text-slate-400">Master Orders</p>
          <p className="text-xl font-black mt-1">{m.totalOrders || 0}</p>
          <p className="text-[10px] text-slate-500">Net Vendors: {fmt(m.netVendorSales)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase text-slate-400">Catalog SKUs</p>
          <p className="text-xl font-black mt-1">{m.totalProducts || 0}</p>
          <p className="text-[10px] text-slate-500">
            Total Stock: {Number(m.totalStockUnits || 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase text-slate-400">Stock Alerts</p>
          <p className="text-xl font-black text-amber-500 mt-1">
            {(m.lowStockCount || 0) + (m.outOfStockCount || 0)}
          </p>
          <p className="text-[10px] text-slate-500">
            {m.lowStockCount || 0} low &bull; {m.outOfStockCount || 0} out
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase text-slate-400">Reviews</p>
          <p className="text-xl font-black text-amber-500 mt-1">
            {m.totalCatalogReviews || 0}
          </p>
          <p className="text-[10px] text-slate-500">
            {m.totalWrittenReviews || 0} moderated logs
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase text-slate-400">Support Queries</p>
          <p className="text-xl font-black text-indigo-600 mt-1">{m.totalQueriesCount || 0}</p>
          <p className="text-[10px] text-slate-500">{m.openQueriesCount || 0} unread/new</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
              tab === t.id
                ? "bg-brand-500 text-white shadow"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SALES & OVERVIEW */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-black">Sales &amp; Stock by Department</h2>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-400 sticky top-0">
                    <tr>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Products</th>
                      <th className="py-3 px-4">Stock Units</th>
                      <th className="py-3 px-4">Units Sold</th>
                      <th className="py-3 px-4 text-right">Catalog Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(overview?.salesByCategory || []).map((row) => (
                      <tr key={row.category}>
                        <td className="py-2.5 px-4 font-extrabold">{row.category}</td>
                        <td className="py-2.5 px-4">{row.productsCount}</td>
                        <td className="py-2.5 px-4 font-mono">{row.stock}</td>
                        <td className="py-2.5 px-4 font-mono">{row.unitsSold.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right font-black text-brand-500">
                          {fmt(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-black">Top-Selling Products</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4">Sold</th>
                      <th className="py-3 px-4 text-right">Est. Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(overview?.topProducts || []).map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4 font-bold">{p.name}</td>
                        <td className="py-2.5 px-4 text-slate-500">{p.category}</td>
                        <td className="py-2.5 px-4 font-mono">{p.stock}</td>
                        <td className="py-2.5 px-4 font-mono">{p.sold.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right font-black text-emerald-600">
                          {fmt(p.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-black mb-3">Commission Rate Settings</h2>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={rateInput}
                  onChange={(e) => setRateInput(Number(e.target.value))}
                  min="1"
                  max="50"
                  className="w-24 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-black"
                />
                <span className="text-sm font-bold">% per sale</span>
                <button
                  type="button"
                  onClick={() => saveCommissionRate(rateInput)}
                  className="ml-auto px-4 py-2 rounded-xl bg-brand-500 text-white text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-base font-black">Promo Coupons Manager</h2>
              <div className="space-y-2 text-xs">
                {(overview?.coupons || []).map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 font-bold"
                  >
                    <div>
                      <span className="text-brand-500">{c.code}</span>
                      <span className="text-slate-400 ml-2">
                        ({c.type === "percentage" ? `${c.value}% OFF` : `$${c.value} OFF`})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.code)}
                      className="text-rose-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddCoupon} className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <p className="font-bold text-slate-400 uppercase text-[10px]">Add New Coupon</p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="CODE20"
                    value={couponForm.code}
                    onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 uppercase font-bold outline-none"
                  />
                  <select
                    value={couponForm.type}
                    onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}
                    className="px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none"
                  >
                    <option value="percentage">% Off</option>
                    <option value="fixed">$ Off</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    required
                    value={couponForm.value}
                    onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-brand-500 text-white font-extrabold uppercase"
                >
                  Create Coupon
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & STOCK */}
      {tab === "products" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 self-start">
            <h2 className="text-base font-black mb-4">+ Add New Product</h2>
            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-500 uppercase mb-1">Product Name</label>
                <input
                  required
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  placeholder="Pro Wireless Earbuds"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Category</label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Vendor</label>
                  <select
                    value={newProd.vendorId}
                    onChange={(e) => setNewProd({ ...newProd, vendorId: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  >
                    {(overview?.vendors || []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Price ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Compare</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newProd.comparePrice}
                    onChange={(e) => setNewProd({ ...newProd, comparePrice: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Stock</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newProd.stock}
                    onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Brand</label>
                  <input
                    required
                    value={newProd.brand}
                    onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                    placeholder="Sony"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Variants</label>
                  <input
                    value={newProd.variants}
                    onChange={(e) => setNewProd({ ...newProd, variants: e.target.value })}
                    placeholder="Black, White"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>
              <ImageUploader
                value={newProd.image}
                onChange={(url) => setNewProd({ ...newProd, image: url })}
              />
              <div>
                <label className="block font-bold text-slate-500 uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newProd.desc}
                  onChange={(e) => setNewProd({ ...newProd, desc: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={newProd.isFlash}
                  onChange={(e) => setNewProd({ ...newProd, isFlash: e.target.checked })}
                  className="accent-brand-500"
                />
                <span>Feature in ⚡ Flash Deals</span>
              </label>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold uppercase tracking-wider"
              >
                Publish Product
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Search products by name, brand, or category..."
                className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none"
              />
              <div className="flex gap-1.5 text-xs">
                {[
                  { id: "all", label: `All (${overview?.products?.length || 0})` },
                  { id: "low", label: `Low Stock (${m.lowStockCount || 0})` },
                  { id: "out", label: `Out of Stock (${m.outOfStockCount || 0})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStockFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold ${
                      stockFilter === f.id
                        ? "bg-slate-900 dark:bg-brand-500 text-white"
                        : "bg-slate-100 dark:bg-slate-800"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-400 sticky top-0">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock Control</th>
                    <th className="py-3 px-4">Sold</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredProducts.map((p) => {
                    const pid = getProductId(p);
                    return (
                      <tr key={pid}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image || fallbackProductImage(p.name)}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.src = fallbackProductImage(p.name);
                              }}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-extrabold truncate max-w-[220px]">{p.name}</p>
                              <p className="text-[10px] text-slate-400">
                                {p.category} &bull; {p.brand}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-black text-brand-500">{fmt(p.price)}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleQuickStock(p, -1)}
                              className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 font-black"
                            >
                              -
                            </button>
                            <span
                              className={`px-2 py-0.5 rounded font-mono font-bold ${
                                p.stock <= 0
                                  ? "bg-rose-100 text-rose-700"
                                  : p.stock <= 5
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStock(p, 1)}
                              className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 font-black"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono">{p.sold || 0}</td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditingProduct({ ...p })}
                            className="text-indigo-600 font-bold hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(pid)}
                            className="text-rose-500 font-bold hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === "orders" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-black">All Master Orders &amp; Vendor Sub-Orders</h2>
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search by Order ID, customer, or address..."
              className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none"
            />
          </div>
          <div className="p-5 space-y-4">
            {filteredOrders.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">No orders found yet.</p>
            ) : (
              filteredOrders.map((o) => (
                <div
                  key={o.masterId}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                    <div>
                      <span className="font-black text-brand-500">{o.masterId}</span> &bull;{" "}
                      <strong>{o.customer}</strong> ({o.phone || "No phone"}) &bull;{" "}
                      <span className="text-slate-500">{o.address}</span>
                    </div>
                    <div className="font-black">
                      {fmt(o.grandTotal)} ({o.payment})
                      {o.couponCode && (
                        <span className="ml-2 px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">
                          {o.couponCode}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {(o.subOrders || []).map((s) => (
                      <div
                        key={s.subId}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl"
                      >
                        <div>
                          <p className="font-extrabold">
                            {s.vendorName} <span className="text-slate-400">({s.subId})</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {(s.itemSummaries || []).join(", ")}
                          </p>
                          <p className="text-[10px] text-emerald-600 font-bold">
                            Subtotal: {fmt(s.subtotal)} &bull; Commission: {fmt(s.commission)} &bull;
                            Vendor Net: {fmt(s.netEarning)}
                          </p>
                        </div>
                        <select
                          value={s.status}
                          onChange={(e) => handleOrderStatusChange(s.subId, e.target.value)}
                          className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                        >
                          {["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: REVIEWS MODERATION */}
      {tab === "reviews" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-black">
              Customer Written Reviews Moderation ({overview?.reviews?.length || 0})
            </h2>
          </div>
          <div className="p-5 space-y-3">
            {(overview?.reviews || []).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                No written reviews submitted yet. Customers can submit reviews on any product page.
              </p>
            ) : (
              overview.reviews.map((r) => (
                <div
                  key={`${r.productSlug}-${r.reviewId}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-amber-500">{"★".repeat(r.rating)}</span>
                      <strong>{r.userName}</strong>
                      <span className="text-slate-400">on</span>
                      <Link
                        href={`/product/${r.productSlug}`}
                        className="font-bold text-brand-500 hover:underline"
                      >
                        {r.productName}
                      </Link>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(r.productSlug, r.reviewId)}
                    className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-700 font-bold hover:bg-rose-200"
                  >
                    Delete Review
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMER QUERIES */}
      {tab === "queries" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-black">
              Customer Support Queries ({overview?.queries?.length || 0})
            </h2>
          </div>
          <div className="p-5 space-y-3">
            {(overview?.queries || []).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                No customer queries yet. Messages submitted from the Contact Us page appear here.
              </p>
            ) : (
              overview.queries.map((q) => (
                <div
                  key={q._id}
                  className="flex flex-wrap items-start justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                >
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase">
                        {q.subject || "Inquiry"}
                      </span>
                      <strong>{q.name}</strong>
                      <span className="text-slate-400">({q.email})</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{q.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={q.status || "new"}
                      onChange={(e) => handleQueryStatus(q._id, e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      <option value="new">New</option>
                      <option value="replied">Replied</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuery(q._id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-700 font-bold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: VENDORS & USERS */}
      {tab === "vendors" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-black">Vendor Management &amp; Wallets</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Store Name</th>
                    <th className="py-3 px-4">Rating</th>
                    <th className="py-3 px-4">Wallet</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(overview?.vendors || []).map((v) => {
                    const vid = v.id || v.vendorId;
                    return (
                      <tr key={vid}>
                        <td className="py-3 px-4 font-extrabold">{v.name}</td>
                        <td className="py-3 px-4 text-amber-500 font-bold">★ {v.rating}</td>
                        <td className="py-3 px-4 font-mono">{fmt(v.wallet)}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              v.status === "approved"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleVendorStatus(vid);
                              await loadAdminData();
                            }}
                            className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold hover:bg-brand-500 hover:text-white transition-colors"
                          >
                            {v.status === "approved" ? "Suspend" : "Approve"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-black">
                  Registered Users ({overview?.users?.length || 0})
                </h2>
              </div>
              <div className="p-4 space-y-2 text-xs max-h-72 overflow-y-auto">
                {(overview?.users || []).map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                  >
                    <div>
                      <p className="font-extrabold">{u.name}</p>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-black mb-2">
                Newsletter Subscribers ({overview?.newsletter?.length || 0})
              </h2>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {(overview?.newsletter || []).length === 0 ? (
                  <p className="text-slate-400">No subscribers yet.</p>
                ) : (
                  overview.newsletter.map((email) => (
                    <span
                      key={email}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
                    >
                      {email}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div
          onClick={() => setEditingProduct(null)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">Edit Product</h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveEditProduct} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-500 uppercase mb-1">Name</label>
                <input
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Compare</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProduct.comparePrice || 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, comparePrice: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
              </div>
              <ImageUploader
                value={editingProduct.image}
                onChange={(url) => setEditingProduct({ ...editingProduct, image: url })}
              />
              <div>
                <label className="block font-bold text-slate-500 uppercase mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProduct.desc || editingProduct.description || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, desc: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isFlash)}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, isFlash: e.target.checked })
                  }
                  className="accent-brand-500"
                />
                <span>Flash Deal</span>
              </label>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold uppercase"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
