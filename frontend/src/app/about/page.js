import Link from "next/link";

export const metadata = {
  title: "Buyer Protection & About — MarketPro",
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12">
      <div className="bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
        <div className="text-center space-y-3">
          <span className="px-3 py-1 rounded-full bg-brand-100 text-brand-600 text-xs font-black uppercase">
            MarketPro Guarantee
          </span>
          <h1 className="text-3xl font-black">Multi-Vendor Buyer Protection</h1>
          <p className="text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed">
            MarketPro connects verified flagship vendors across 18 departments with enterprise-grade
            escrow protection, automated sub-order tracking, and transparent 30-day returns.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
            <h2 className="text-base font-black">Verified Flagship Vendors</h2>
            <p className="text-slate-500 leading-relaxed">
              Every seller in our Mall &amp; Verified tiers undergoes strict identity, authenticity,
              and fulfillment SLA verification before listing products.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
            <h2 className="text-base font-black">Split-Cart Order Protection</h2>
            <p className="text-slate-500 leading-relaxed">
              Checkout across multiple stores in one single transaction while tracking each
              vendor&apos;s shipment status independently in real time.
            </p>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-block px-7 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg"
          >
            Explore Now
          </Link>
        </div>
      </div>
    </div>
  );
}
