"use client";
import { useMarketplace } from "../context/MarketplaceContext";
import CustomerStorefront from "../components/CustomerStorefront";
import VendorDashboard from "../components/VendorDashboard";
import AdminDashboard from "../components/AdminDashboard";

export default function HomePage() {
  const { roleView } = useMarketplace();

  if (roleView === "vendor") return <VendorDashboard />;
  if (roleView === "admin") return <AdminDashboard />;
  return <CustomerStorefront />;
}
