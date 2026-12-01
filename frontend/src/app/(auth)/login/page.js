"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMarketplace } from "@/context/MarketplaceContext";

export default function LoginPage() {
  const router = useRouter();
  const { loginWithCredentials, switchRoleView, showToast } = useMarketplace();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await loginWithCredentials(form);
      showToast(`Welcome back, ${user.name}!`);
      if (user.role === "admin") {
        switchRoleView("admin");
        router.push("/admin");
      } else if (user.role === "vendor") {
        switchRoleView("vendor");
        router.push("/");
      } else {
        switchRoleView("customer");
        router.push("/");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div>
          <span className="px-2.5 py-0.5 rounded-lg bg-brand-100 text-brand-600 text-[10px] font-black uppercase">
            MarketPro Account
          </span>
          <h1 className="text-2xl font-black mt-1">Sign In</h1>
          <p className="text-xs text-slate-500">
            Access your saved shipping addresses, order history, vendor center, or admin portal.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-500 uppercase mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-500 uppercase mb-1">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:border-brand-500"
            />
          </div>
          {error && <p className="text-rose-500 font-bold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold uppercase tracking-wider shadow-lg"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="text-xs text-center text-slate-500">
          New to MarketPro?{" "}
          <Link href="/register" className="text-brand-500 font-bold hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
