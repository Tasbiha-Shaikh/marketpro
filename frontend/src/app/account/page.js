"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useMarketplace } from "@/context/MarketplaceContext";
import { fmt } from "@/data/constants";

export default function AccountPage() {
  const { user, orders, getVendor, showToast, logout } = useMarketplace();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setStreet(user.savedAddress?.street || "");
      setCity(user.savedAddress?.city || "");
      setState(user.savedAddress?.state || "");
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        name,
        phone,
        savedAddress: { fullName: name, phone, street, city, state, country: "United States" },
      });
      localStorage.setItem("user", JSON.stringify(res.user));
      window.dispatchEvent(new Event("auth-change"));
      showToast("Profile updated!");
    } catch (err) {
      showToast(err.message || "Update failed", "warn");
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h1 className="text-xl font-black">Sign in to manage your account</h1>
          <Link
            href="/login"
            className="inline-block px-6 py-3 rounded-2xl bg-brand-500 text-white text-xs font-extrabold uppercase"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 self-start space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="px-2 py-0.5 rounded bg-brand-100 text-brand-600 text-[10px] font-black uppercase">
              {user.role || "customer"}
            </span>
            <h1 className="text-xl font-black mt-1">Profile &amp; Saved Address</h1>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-bold text-rose-500 hover:underline"
          >
            Logout
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-500 uppercase mb-1">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-500 uppercase mb-1">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-500 uppercase mb-1">Street Address</label>
            <input
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">State</label>
              <input
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold uppercase tracking-wider"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-lg font-black">Order History &amp; Vendor Tracking</h2>
        {orders.length === 0 ? (
          <p className="text-xs text-slate-500 py-8">No orders placed yet.</p>
        ) : (
          <div className="space-y-4">
            {orders.map((mo) => (
              <div
                key={mo.masterId}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                  <div>
                    <span className="font-black text-brand-500">{mo.masterId}</span> &bull;{" "}
                    <span>{new Date(mo.createdAt || Date.now()).toLocaleDateString()}</span>
                  </div>
                  <span className="font-black">{fmt(mo.grandTotal)}</span>
                </div>
                {(mo.subOrders || []).map((s) => (
                  <div
                    key={s.subId}
                    className="flex items-center justify-between bg-white dark:bg-slate-900 p-2.5 rounded-xl"
                  >
                    <div>
                      <p className="font-extrabold">
                        {s.vendorName || getVendor(s.vendorId).name} ({s.subId})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {(s.itemSummaries || []).join(", ")}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
