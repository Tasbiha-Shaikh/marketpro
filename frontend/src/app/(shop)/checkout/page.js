"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMarketplace } from "../../../context/MarketplaceContext";

export default function CheckoutPage() {
  const router = useRouter();
  const { setCheckoutOpen } = useMarketplace();

  useEffect(() => {
    setCheckoutOpen(true);
    router.replace("/");
  }, [router, setCheckoutOpen]);

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center text-xs text-slate-500">
      Opening Multi-Vendor Split Checkout...
    </div>
  );
}
