"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMarketplace } from "../context/MarketplaceContext";

export default function Footer() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, setOrdersModalOpen, switchRoleView } = useMarketplace();

  const goPortal = (role) => {
    switchRoleView(role);
    if (pathname !== "/") router.push("/");
  };

  const isVendor = user?.role === "vendor";
  const isAdmin = user?.role === "admin";

  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-12 mt-8">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
        <div>
          <span className="text-xl font-black text-slate-900 dark:text-white">
            Market<span className="text-brand-500">Pro</span>
          </span>
          <p className="text-slate-500 mt-2 leading-relaxed">
            Enterprise Multi-Vendor E-Commerce Marketplace powered by Next.js, Express, MongoDB &amp; Stripe.
          </p>
        </div>

        <div>
          <h4 className="font-extrabold uppercase text-slate-900 dark:text-white mb-3">
            Customer Service
          </h4>
          <ul className="space-y-2 text-slate-500">
            <li>
              <button
                type="button"
                onClick={() => setOrdersModalOpen(true)}
                className="hover:text-brand-500"
              >
                Track My Order
              </button>
            </li>
            <li>
              <Link href="/about" className="hover:text-brand-500">
                Buyer Protection Guarantee
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-brand-500">
                Returns &amp; Refunds Policy
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-extrabold uppercase text-slate-900 dark:text-white mb-3">
            {isAdmin || isVendor ? "Your Portal" : "Quick Links"}
          </h4>
          <ul className="space-y-2 text-slate-500">
            {isVendor && (
              <li>
                <button
                  type="button"
                  onClick={() => goPortal("vendor")}
                  className="hover:text-brand-500 font-bold"
                >
                  Vendor Dashboard
                </button>
              </li>
            )}
            {isAdmin && (
              <li>
                <Link href="/admin" className="hover:text-brand-500 font-bold">
                  Admin Governance Portal
                </Link>
              </li>
            )}
            {!isVendor && !isAdmin && (
              <>
                <li>
                  <Link href="/account" className="hover:text-brand-500">
                    My Account
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="hover:text-brand-500">
                    Shopping Cart
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-brand-500">
                    Contact Support
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>

        <div>
          <h4 className="font-extrabold uppercase text-slate-900 dark:text-white mb-3">
            Accepted Payments
          </h4>
          <div className="flex flex-wrap gap-2 font-bold">
            <span className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600">
              Stripe Cards
            </span>
            <span className="px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
              Cash on Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
