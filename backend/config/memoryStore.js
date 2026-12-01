import crypto from "crypto";
import bcrypt from "bcryptjs";
import {
  CATEGORIES,
  DEFAULT_COMMISSION_RATE,
  FREE_SHIPPING_THRESHOLD,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_VENDORS,
  STANDARD_SHIPPING_FEE,
} from "../data/seedData.js";

const newId = () => crypto.randomBytes(12).toString("hex");
const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const demoUsers = [
  {
    _id: "user_customer_1",
    name: "Alex Morgan",
    email: "alex@marketpro.com",
    password: bcrypt.hashSync("password123", 8),
    role: "customer",
    vendorId: "",
    phone: "+1 (555) 234-8910",
    savedAddress: {
      fullName: "Alex Morgan",
      phone: "+1 (555) 234-8910",
      street: "742 Evergreen Terrace, Suite 4B",
      city: "San Francisco",
      state: "CA",
      postalCode: "94107",
      country: "United States",
    },
    wishlist: ["101", "107"],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "user_vendor_1",
    name: "NovaTech Seller",
    email: "vendor@marketpro.com",
    password: bcrypt.hashSync("vendor123", 8),
    role: "vendor",
    vendorId: "v1",
    phone: "+1 (555) 444-2200",
    savedAddress: {},
    wishlist: [],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "user_admin_1",
    name: "Super Admin",
    email: "admin@marketpro.com",
    password: bcrypt.hashSync("admin123", 8),
    role: "admin",
    vendorId: "",
    phone: "+1 (555) 900-1111",
    savedAddress: {
      fullName: "Super Admin",
      phone: "+1 (555) 900-1111",
      street: "100 Market Street",
      city: "San Francisco",
      state: "CA",
      postalCode: "94105",
      country: "United States",
    },
    wishlist: [],
    createdAt: new Date().toISOString(),
  },
];

const state = {
  users: demoUsers,
  vendors: SEED_VENDORS.map((v) => ({ ...v, vendorId: v.id, _id: v.id })),
  products: SEED_PRODUCTS.map((p) => ({ ...p, _id: String(p.id) })),
  orders: [],
  coupons: SEED_COUPONS.map((c) => ({ ...c })),
  commissionRate: DEFAULT_COMMISSION_RATE,
  newsletter: [],
  contactMessages: [],
};

export const memoryStore = {
  users: {
    findByEmail: (email) =>
      state.users.find((u) => u.email === String(email).toLowerCase()) || null,
    findById: (id) => state.users.find((u) => String(u._id) === String(id)) || null,
    findAllSafe: () =>
      state.users.map(({ password: _pw, ...rest }) => rest),
    create: ({ name, email, password, role = "customer" }) => {
      const user = {
        _id: newId(),
        name,
        email: String(email).toLowerCase(),
        password,
        role,
        vendorId: "",
        phone: "",
        savedAddress: {},
        wishlist: [],
        createdAt: new Date().toISOString(),
      };
      state.users.push(user);
      return user;
    },
    updateById: (id, patch) => {
      const user = state.users.find((u) => String(u._id) === String(id));
      if (!user) return null;
      Object.assign(user, patch);
      return user;
    },
  },
  vendors: {
    findAll: () => state.vendors.map((v) => ({ ...v })),
    findById: (id) =>
      state.vendors.find((v) => v.vendorId === id || v.id === id || v._id === id) || null,
    toggleStatus: (id) => {
      const v = state.vendors.find((x) => x.vendorId === id || x.id === id || x._id === id);
      if (!v) return null;
      v.status = v.status === "approved" ? "suspended" : "approved";
      return { ...v };
    },
    payout: (id) => {
      const v = state.vendors.find((x) => x.vendorId === id || x.id === id || x._id === id);
      if (!v) return null;
      const amount = Number(v.wallet || 0);
      v.wallet = 0;
      return { vendor: { ...v }, amount };
    },
    creditWallet: (id, amount) => {
      const v = state.vendors.find((x) => x.vendorId === id || x.id === id || x._id === id);
      if (v) v.wallet = Number((Number(v.wallet || 0) + Number(amount)).toFixed(2));
      return v;
    },
  },
  products: {
    findAll: () => [...state.products],
    findByIdentifier: (identifier) => {
      const str = String(identifier);
      return (
        state.products.find(
          (p) =>
            String(p._id) === str ||
            String(p.id) === str ||
            String(p.legacyId) === str ||
            p.slug === str
        ) || null
      );
    },
    create: (data) => {
      if (!data.name || data.price == null) {
        throw new Error("name and price are required");
      }
      const idNum = Date.now();
      const slug = `${slugify(data.name)}-${idNum}`;
      const vendor = memoryStore.vendors.findById(data.vendorId || "v1");
      const product = {
        _id: String(idNum),
        id: idNum,
        legacyId: idNum,
        slug,
        name: String(data.name).trim(),
        category: data.category || "Electronics",
        subCategory: data.subCategory || "General",
        brand: data.brand || "MarketPro",
        vendorId: data.vendorId || "v1",
        price: Number(data.price),
        comparePrice: Number(data.comparePrice || 0),
        compareAtPrice: data.comparePrice ? Number(data.comparePrice) : null,
        stock: Math.max(0, parseInt(data.stock ?? 10, 10) || 0),
        rating: 5.0,
        reviewsCount: 0,
        numReviews: 0,
        sold: 0,
        isFlash: Boolean(data.isFlash),
        variants: Array.isArray(data.variants) && data.variants.length ? data.variants : ["Standard"],
        image:
          data.image ||
          `https://placehold.co/600x450/f85606/ffffff?text=${encodeURIComponent(data.name)}`,
        desc:
          data.desc ||
          `Brand new ${data.name} by ${data.brand || "MarketPro"}, fulfilled directly by ${vendor?.name || "Verified Vendor"}.`,
        description:
          data.desc ||
          `Brand new ${data.name} by ${data.brand || "MarketPro"}, fulfilled directly by ${vendor?.name || "Verified Vendor"}.`,
        reviews: [],
        createdAt: new Date().toISOString(),
      };
      state.products.unshift(product);
      return product;
    },
    updateById: (id, patch) => {
      const p = memoryStore.products.findByIdentifier(id);
      if (!p) return null;
      if (patch.name !== undefined) p.name = String(patch.name).trim();
      if (patch.category !== undefined) p.category = String(patch.category).trim();
      if (patch.subCategory !== undefined) p.subCategory = String(patch.subCategory).trim();
      if (patch.brand !== undefined) p.brand = String(patch.brand).trim();
      if (patch.vendorId !== undefined) p.vendorId = String(patch.vendorId);
      if (patch.price !== undefined) p.price = Math.max(0, Number(patch.price));
      if (patch.comparePrice !== undefined) {
        p.comparePrice = Math.max(0, Number(patch.comparePrice) || 0);
        p.compareAtPrice = p.comparePrice || null;
      }
      if (patch.stock !== undefined) p.stock = Math.max(0, parseInt(patch.stock, 10) || 0);
      if (patch.isFlash !== undefined) p.isFlash = Boolean(patch.isFlash);
      if (patch.image !== undefined) p.image = String(patch.image);
      if (patch.desc !== undefined) {
        p.desc = String(patch.desc);
        p.description = String(patch.desc);
      }
      if (patch.variants !== undefined) p.variants = patch.variants;
      return p;
    },
    deleteById: (id) => {
      const idx = state.products.findIndex(
        (p) => String(p._id) === String(id) || String(p.id) === String(id) || p.slug === String(id)
      );
      if (idx === -1) return null;
      const [removed] = state.products.splice(idx, 1);
      return removed;
    },
    addReview: (slugOrId, review) => {
      const p = memoryStore.products.findByIdentifier(slugOrId);
      if (!p) return null;
      const newReview = {
        _id: newId(),
        user: review.user || null,
        userName: review.userName || "Verified Buyer",
        rating: Math.min(5, Math.max(1, Number(review.rating) || 5)),
        comment: review.comment,
        createdAt: new Date().toISOString(),
      };
      p.reviews = [newReview, ...(p.reviews || [])];
      const count = (p.reviewsCount || 0) + 1;
      const avg =
        p.reviewsCount > 0
          ? (p.rating * p.reviewsCount + newReview.rating) / count
          : newReview.rating;
      p.reviewsCount = count;
      p.numReviews = count;
      p.rating = Number(avg.toFixed(1));
      return p;
    },
    deleteReview: (slugOrId, reviewId) => {
      const p = memoryStore.products.findByIdentifier(slugOrId);
      if (!p || !Array.isArray(p.reviews)) return null;
      const before = p.reviews.length;
      p.reviews = p.reviews.filter((r) => String(r._id) !== String(reviewId));
      if (p.reviews.length === before) return null;
      p.reviewsCount = Math.max(0, (p.reviewsCount || 1) - 1);
      p.numReviews = p.reviewsCount;
      if (p.reviews.length > 0) {
        const avg = p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length;
        p.rating = Number(avg.toFixed(1));
      }
      return p;
    },
  },
  orders: {
    findAll: () => [...state.orders],
    findByUser: (userId) =>
      state.orders.filter((o) => String(o.user) === String(userId)),
    findByMasterId: (masterId) =>
      state.orders.find((o) => o.masterId === masterId || String(o._id) === String(masterId)) || null,
    createMultiVendorOrder: ({ userId = null, customer, phone, address, payment, items, couponCode }) => {
      if (!items?.length || !customer || !address) {
        throw new Error("Customer name, shipping address, and cart items are required");
      }

      const resolvedItems = [];
      let subtotal = 0;

      for (const item of items) {
        const product = memoryStore.products.findByIdentifier(
          item.productId || item._id || item.id || item.slug
        );
        if (!product) throw new Error(`Product not found: ${item.productId || item.name}`);
        const qty = Math.max(1, parseInt(item.qty, 10) || 1);
        if (product.stock < qty) {
          throw new Error(`Insufficient stock for "${product.name}" (${product.stock} available)`);
        }
        const variant = item.variant || product.variants?.[0] || "Standard";
        resolvedItems.push({ product, qty, variant });
        subtotal += product.price * qty;
      }

      subtotal = Number(subtotal.toFixed(2));
      const coupon = couponCode
        ? state.coupons.find((c) => c.code === String(couponCode).trim().toUpperCase())
        : null;
      let discount = 0;
      if (coupon && subtotal > 0) {
        discount =
          coupon.type === "percentage"
            ? subtotal * (coupon.value / 100)
            : Math.min(subtotal, coupon.value);
      }
      discount = Number(discount.toFixed(2));
      const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
      const grandTotal = Number(Math.max(0, subtotal - discount + shipping).toFixed(2));

      const masterId = "ORD-" + Math.floor(10000 + Math.random() * 90000);
      const commissionRate = state.commissionRate;
      const vendorGroups = {};

      for (const { product, qty, variant } of resolvedItems) {
        product.stock = Math.max(0, product.stock - qty);
        product.sold = (product.sold || 0) + qty;
        const vid = product.vendorId || "v1";
        if (!vendorGroups[vid]) {
          vendorGroups[vid] = { subtotal: 0, items: [], itemSummaries: [] };
        }
        vendorGroups[vid].subtotal += product.price * qty;
        vendorGroups[vid].items.push({
          productId: String(product.id || product._id),
          slug: product.slug,
          name: product.name,
          variant,
          image: product.image,
          price: product.price,
          qty,
        });
        vendorGroups[vid].itemSummaries.push(`${qty}x ${product.name} (${variant})`);
      }

      const subOrders = Object.entries(vendorGroups).map(([vid, group], idx) => {
        const subSubtotal = Number(group.subtotal.toFixed(2));
        const commission = Number((subSubtotal * (commissionRate / 100)).toFixed(2));
        const netEarning = Number((subSubtotal - commission).toFixed(2));
        const vendor = memoryStore.vendors.findById(vid);
        memoryStore.vendors.creditWallet(vid, netEarning);
        if (vendor) vendor.sales = (vendor.sales || 0) + 1;

        return {
          subId: `${masterId}-S${idx + 1}`,
          masterId,
          vendorId: vid,
          vendorName: vendor?.name || "Verified Vendor",
          customer,
          address,
          items: group.items,
          itemSummaries: group.itemSummaries,
          subtotal: subSubtotal,
          commission,
          netEarning,
          status: "Confirmed",
        };
      });

      const order = {
        _id: newId(),
        masterId,
        user: userId,
        customer,
        phone: phone || "",
        address,
        payment: payment || "Stripe Card",
        couponCode: coupon?.code || "",
        subtotal,
        discount,
        shipping,
        grandTotal,
        commissionRate,
        subOrders,
        createdAt: new Date().toISOString(),
      };

      state.orders.unshift(order);
      return order;
    },
    updateSubOrderStatus: (subId, status) => {
      for (const order of state.orders) {
        const sub = order.subOrders.find((s) => s.subId === subId);
        if (sub) {
          sub.status = status;
          return { order, subOrder: sub };
        }
      }
      return null;
    },
  },
  settings: {
    get: () => ({
      categories: CATEGORIES,
      commissionRate: state.commissionRate,
      coupons: [...state.coupons],
    }),
    setCommissionRate: (rate) => {
      const r = Math.min(50, Math.max(1, Number(rate) || 10));
      state.commissionRate = r;
      return r;
    },
    validateCoupon: (code) => {
      const normalized = String(code || "").trim().toUpperCase();
      return state.coupons.find((c) => c.code === normalized) || null;
    },
    addCoupon: ({ code, type, value, description }) => {
      const normalized = String(code || "").trim().toUpperCase();
      if (!normalized) throw new Error("Coupon code is required");
      if (state.coupons.some((c) => c.code === normalized)) {
        throw new Error("Coupon code already exists");
      }
      const coupon = {
        code: normalized,
        type: type === "fixed" ? "fixed" : "percentage",
        value: Math.max(1, Number(value) || 10),
        description: description || `${value} OFF`,
      };
      state.coupons.push(coupon);
      return [...state.coupons];
    },
    deleteCoupon: (code) => {
      const normalized = String(code || "").trim().toUpperCase();
      state.coupons = state.coupons.filter((c) => c.code !== normalized);
      return [...state.coupons];
    },
  },
  newsletter: {
    subscribe: (email) => {
      const clean = String(email || "").trim().toLowerCase();
      if (!state.newsletter.includes(clean)) state.newsletter.push(clean);
      return { email: clean, subscribed: true };
    },
    findAll: () => [...state.newsletter],
  },
  contact: {
    create: (data) => {
      const msg = { _id: newId(), ...data, status: "new", createdAt: new Date().toISOString() };
      state.contactMessages.unshift(msg);
      return msg;
    },
    findAll: () => [...state.contactMessages],
    updateStatus: (id, status) => {
      const msg = state.contactMessages.find((m) => String(m._id) === String(id));
      if (!msg) return null;
      msg.status = status;
      return msg;
    },
    deleteById: (id) => {
      const idx = state.contactMessages.findIndex((m) => String(m._id) === String(id));
      if (idx === -1) return null;
      const [removed] = state.contactMessages.splice(idx, 1);
      return removed;
    },
  },
};
