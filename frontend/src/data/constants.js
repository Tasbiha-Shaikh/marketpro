export const DEFAULT_CATEGORIES = [
  { name: "Electronics", icon: "🎧", subs: ["Audio & Headphones", "Cameras", "Smart Home"] },
  { name: "Mobiles & Accessories", icon: "📱", subs: ["Smartphones", "Cases", "Chargers & Cables"] },
  { name: "Computers & Laptops", icon: "💻", subs: ["Ultrabooks", "Mechanical Keyboards", "Monitors"] },
  { name: "Men's Fashion", icon: "👟", subs: ["Sneakers", "Jackets", "Casual Shirts"] },
  { name: "Women's Fashion", icon: "👜", subs: ["Handbags", "Dresses", "Activewear"] },
  { name: "Kids & Baby", icon: "🧸", subs: ["Learning", "Strollers", "Baby Apparel"] },
  { name: "Home & Kitchen", icon: "☕", subs: ["Coffee Makers", "Air Fryers", "Cookware"] },
  { name: "Furniture", icon: "🪑", subs: ["Ergonomic Chairs", "Standing Desks", "Sofas"] },
  { name: "Beauty & Personal Care", icon: "✨", subs: ["Skincare Serums", "Hair Styling", "Fragrances"] },
  { name: "Health & Wellness", icon: "💪", subs: ["Massage Guns", "Fitness Trackers", "Vitamins"] },
  { name: "Groceries", icon: "🥑", subs: ["Organic Coffee", "Olive Oil", "Healthy Snacks"] },
  { name: "Sports & Outdoors", icon: "⛺", subs: ["Camping Tents", "Dumbbells", "Cycling"] },
  { name: "Toys & Games", icon: "🚁", subs: ["RC Drones", "STEM Kits", "Board Games"] },
  { name: "Books & Stationery", icon: "📚", subs: ["Tech & Business", "Fountain Pens", "Notebooks"] },
  { name: "Automotive", icon: "🚗", subs: ["Dash Cams", "Tire Inflators", "Car Care"] },
  { name: "Jewelry & Watches", icon: "⌚", subs: ["Chronographs", "Smartwatches", "Sterling Silver"] },
  { name: "Pet Supplies", icon: "🐾", subs: ["Automatic Feeders", "Orthopedic Beds", "Toys"] },
  { name: "Tools & Hardware", icon: "🛠️", subs: ["Cordless Drills", "Laser Levels", "Toolkits"] },
];

export const HERO_SLIDES = [
  {
    badge: "11.11 GLOBAL MARKETPLACE",
    title: "Shop  From Verified Flagship Vendors.",
    sub: "Split-cart multi-vendor checkout, instant Stripe & COD payments, and live sub-order tracking.",
    cta: "Explore Catalog",
    img: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=700&q=80",
  },
  {
    badge: "TECH & COMPUTING EXPO",
    title: "Up to 35% Off Laptops, Audio & Smart Gear.",
    sub: "Direct from NovaTech Official with 2-year warranty and free express delivery.",
    cta: "Shop Electronics",
    img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80",
  },
  {
    badge: "BECOME A SELLER",
    title: "Launch Your Storefront on MarketPro Today.",
    sub: "Real-time inventory management, automated order splitting, and instant wallet payouts.",
    cta: "Open Vendor Dashboard",
    img: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80",
  },
];

export const fmt = (n) => "$" + Number(n || 0).toFixed(2);

export const getProductId = (p) => String(p?.legacyId || p?.id || p?._id || "");

export const fallbackProductImage = (name = "MarketPro") =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#f85606"/></linearGradient></defs><rect width="600" height="450" fill="url(#g)"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Inter, sans-serif" font-weight="800" font-size="22">${name.slice(0, 28)}</text></svg>`
  )}`;
