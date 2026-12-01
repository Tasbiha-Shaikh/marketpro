import "./globals.css";
import { MarketplaceProvider } from "../context/MarketplaceContext";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CartDrawer from "../components/CartDrawer";
import MarketplaceModals from "../components/MarketplaceModals";

export const metadata = {
  title: "MarketPro | Multi-Vendor E-Commerce Marketplace",
  description:
    "Enterprise Multi-Vendor E-Commerce Marketplace powered by Next.js, Express, MongoDB & Stripe.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-200 selection:bg-brand-500 selection:text-white min-h-screen flex flex-col">
        <MarketplaceProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
          <CartDrawer />
          <MarketplaceModals />
        </MarketplaceProvider>
      </body>
    </html>
  );
}
