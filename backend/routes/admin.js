import express from "express";
import Product from "../models/Product.js";
import Vendor from "../models/Vendor.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Settings from "../models/Settings.js";
import Newsletter from "../models/Newsletter.js";
import ContactMessage from "../models/ContactMessage.js";
import { adminOnly, protect } from "../middleware/auth.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";
import { DEFAULT_COMMISSION_RATE, SEED_COUPONS } from "../data/seedData.js";

const router = express.Router();

// Every admin route strictly requires authenticated admin JWT
router.use(protect, adminOnly);

router.get("/overview", async (_req, res) => {
  try {
    let products = [];
    let vendors = [];
    let orders = [];
    let users = [];
    let queries = [];
    let newsletter = [];
    let commissionRate = DEFAULT_COMMISSION_RATE;
    let coupons = SEED_COUPONS;

    if (isDbConnected()) {
      const [pDocs, vDocs, oDocs, uDocs, qDocs, nDocs, sDoc] = await Promise.all([
        Product.find().lean(),
        Vendor.find().lean(),
        Order.find().sort({ createdAt: -1 }).lean(),
        User.find().select("-password").sort({ createdAt: -1 }).lean(),
        ContactMessage.find().sort({ createdAt: -1 }).lean(),
        Newsletter.find().sort({ createdAt: -1 }).lean(),
        Settings.findOne({ key: "marketplace" }).lean(),
      ]);
      products = pDocs;
      vendors = vDocs.map((v) => ({ ...v, id: v.vendorId || v.id }));
      orders = oDocs;
      users = uDocs;
      queries = qDocs;
      newsletter = nDocs.map((n) => n.email);
      commissionRate = sDoc?.commissionRate ?? DEFAULT_COMMISSION_RATE;
      coupons = sDoc?.coupons?.length ? sDoc.coupons : SEED_COUPONS;
    } else {
      products = memoryStore.products.findAll();
      vendors = memoryStore.vendors.findAll();
      orders = memoryStore.orders.findAll();
      users = memoryStore.users.findAllSafe();
      queries = memoryStore.contact.findAll();
      newsletter = memoryStore.newsletter.findAll();
      const s = memoryStore.settings.get();
      commissionRate = s.commissionRate;
      coupons = s.coupons;
    }

    const totalRevenue = Number(
      orders.reduce((s, o) => s + Number(o.grandTotal || 0), 0).toFixed(2)
    );
    const totalCommission = Number(
      orders
        .reduce(
          (s, o) =>
            s + (o.subOrders || []).reduce((acc, sub) => acc + Number(sub.commission || 0), 0),
          0
        )
        .toFixed(2)
    );
    const netVendorSales = Number((totalRevenue - totalCommission).toFixed(2));
    const totalStockUnits = products.reduce((s, p) => s + Number(p.stock || 0), 0);
    const lowStockProducts = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= 5);
    const outOfStockProducts = products.filter((p) => Number(p.stock) <= 0);

    // Flatten written reviews + aggregate review counts
    const reviews = [];
    for (const p of products) {
      for (const r of p.reviews || []) {
        reviews.push({
          reviewId: String(r._id || ""),
          productId: String(p.legacyId || p.id || p._id),
          productSlug: p.slug,
          productName: p.name,
          category: p.category,
          userName: r.userName,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt || p.createdAt,
        });
      }
    }

    // Sales breakdown by category (from historical sold units + live orders)
    const categorySalesMap = {};
    for (const p of products) {
      const cat = p.category || "Other";
      if (!categorySalesMap[cat]) {
        categorySalesMap[cat] = { category: cat, unitsSold: 0, revenue: 0, stock: 0, productsCount: 0 };
      }
      categorySalesMap[cat].unitsSold += Number(p.sold || 0);
      categorySalesMap[cat].revenue = Number(
        (categorySalesMap[cat].revenue + Number(p.sold || 0) * Number(p.price || 0)).toFixed(2)
      );
      categorySalesMap[cat].stock += Number(p.stock || 0);
      categorySalesMap[cat].productsCount += 1;
    }

    const salesByCategory = Object.values(categorySalesMap).sort(
      (a, b) => b.revenue - a.revenue
    );

    const topProducts = [...products]
      .sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0))
      .slice(0, 8)
      .map((p) => ({
        id: String(p.legacyId || p.id || p._id),
        slug: p.slug,
        name: p.name,
        category: p.category,
        price: p.price,
        stock: p.stock,
        sold: p.sold || 0,
        revenue: Number(((p.sold || 0) * p.price).toFixed(2)),
      }));

    const totalCatalogReviewCount = products.reduce(
      (s, p) => s + Number(p.reviewsCount || p.numReviews || 0),
      0
    );

    res.json({
      metrics: {
        totalRevenue,
        totalCommission,
        netVendorSales,
        totalOrders: orders.length,
        totalProducts: products.length,
        totalStockUnits,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalWrittenReviews: reviews.length,
        totalCatalogReviews: totalCatalogReviewCount,
        openQueriesCount: queries.filter((q) => q.status === "new").length,
        totalQueriesCount: queries.length,
        totalUsers: users.length,
        newsletterCount: newsletter.length,
      },
      salesByCategory,
      topProducts,
      products,
      vendors,
      orders,
      reviews,
      queries,
      users,
      newsletter,
      coupons,
      commissionRate,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/coupons", async (req, res) => {
  try {
    const code = typeof req.body.code === "string" ? req.body.code.trim().toUpperCase() : "";
    const type = req.body.type === "fixed" ? "fixed" : "percentage";
    const value = Math.max(1, Number(req.body.value) || 10);
    const description =
      typeof req.body.description === "string" && req.body.description.trim()
        ? req.body.description.trim().slice(0, 120)
        : type === "percentage"
        ? `${value}% OFF`
        : `$${value} OFF`;

    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
      return res
        .status(400)
        .json({ message: "Coupon code must be 3-20 alphanumeric characters" });
    }

    if (isDbConnected()) {
      const settings =
        (await Settings.findOne({ key: "marketplace" })) ||
        new Settings({ key: "marketplace", coupons: [...SEED_COUPONS] });
      if (settings.coupons.some((c) => c.code === code)) {
        return res.status(400).json({ message: "Coupon code already exists" });
      }
      settings.coupons.push({ code, type, value, description });
      await settings.save();
      return res.status(201).json({ coupons: settings.coupons });
    }

    const coupons = memoryStore.settings.addCoupon({ code, type, value, description });
    res.status(201).json({ coupons });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete("/coupons/:code", async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    if (isDbConnected()) {
      const settings = await Settings.findOne({ key: "marketplace" });
      if (!settings) return res.json({ coupons: SEED_COUPONS });
      settings.coupons = settings.coupons.filter((c) => c.code !== code);
      await settings.save();
      return res.json({ coupons: settings.coupons });
    }

    const coupons = memoryStore.settings.deleteCoupon(code);
    res.json({ coupons });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/queries/:id", async (req, res) => {
  try {
    const status = req.body.status;
    if (!["new", "replied", "archived"].includes(status)) {
      return res.status(400).json({ message: "Invalid query status" });
    }

    if (isDbConnected()) {
      const updated = await ContactMessage.findByIdAndUpdate(
        req.params.id,
        { status },
        { new: true }
      );
      if (!updated) return res.status(404).json({ message: "Query not found" });
      return res.json(updated);
    }

    const updated = memoryStore.contact.updateStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ message: "Query not found" });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/queries/:id", async (req, res) => {
  try {
    if (isDbConnected()) {
      const removed = await ContactMessage.findByIdAndDelete(req.params.id);
      if (!removed) return res.status(404).json({ message: "Query not found" });
      return res.json({ deleted: true });
    }

    const removed = memoryStore.contact.deleteById(req.params.id);
    if (!removed) return res.status(404).json({ message: "Query not found" });
    res.json({ deleted: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
