"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useMarketplace } from "@/context/MarketplaceContext";

export default function ContactPage() {
  const { showToast } = useMarketplace();
  const [form, setForm] = useState({ name: "", email: "", subject: "Order Support", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.sendContactMessage(form);
      setSent(true);
      setForm({ name: "", email: "", subject: "Order Support", message: "" });
      showToast("Support ticket submitted!");
    } catch (err) {
      showToast(err.message || "Could not send message", "warn");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="space-y-6 p-2">
        <div>
          <span className="px-3 py-1 rounded-full bg-brand-100 text-brand-600 text-xs font-black uppercase">
            24/7 Support
          </span>
          <h1 className="text-3xl font-black mt-3">Returns, Refunds &amp; Support</h1>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            Have a question about a vendor sub-order, a return request, or becoming a flagship
            seller? Our Marketplace Concierge responds within 4 hours.
          </p>
        </div>

        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h3 className="font-black text-sm mb-1">📍 Marketplace HQ</h3>
            <p className="text-slate-500">100 Market Street, San Francisco, CA 94105</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h3 className="font-black text-sm mb-1">✉️ Support Desk</h3>
            <p className="text-slate-500">support@marketpro-mall.com</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {sent ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl font-black mx-auto">
              ✓
            </div>
            <h2 className="text-xl font-black">Message Received!</h2>
            <p className="text-xs text-slate-500">
              Our Marketplace Support team will reply to your email shortly.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="px-5 py-2.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-xs">
            <h2 className="text-lg font-black mb-2">Send a Message</h2>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Alex Morgan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Topic</label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-bold"
              >
                <option value="Order Support">Order Support &amp; Tracking</option>
                <option value="Returns & Refunds">Returns &amp; Refunds</option>
                <option value="Vendor Onboarding">Become a Verified Vendor</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-500 uppercase mb-1">Message</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help you?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold uppercase tracking-wider shadow-lg"
            >
              {submitting ? "Sending..." : "Send Message"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
