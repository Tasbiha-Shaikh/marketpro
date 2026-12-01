import express from "express";
import Product from "../models/Product.js";
import Vendor from "../models/Vendor.js";
import Order from "../models/Order.js";
import Settings from "../models/Settings.js";
import Newsletter from "../models/Newsletter.js";
import ContactMessage from "../models/ContactMessage.js";
import { adminOnly, optionalAuth, protect } from "../middleware/auth.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";
import { CATEGORIES, DEFAULT_COMMISSION_RATE, SEED_COUPONS } from "../data/seedData.js";

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get("/bootstrap", optionalAuth, async (req, res) => {
  try {
    const isPrivileged = req.user?.role === "admin" || req.user?.role === "vendor";

    if (isDbConnected()) {
      const [products, vendors, settings] = await Promise.all([
        Product.find().lean(),
        Vendor.find().lean(),
        Settings.findOne({ key: "marketplace" }).lean(),
      ]);

      let orders = [];
      if (req.user?.role === "admin") {
        orders = await Order.find().sort({ createdAt: -1 }).lean();
      } else if (req.user?.role === "vendor" && req.user.vendorId) {
        orders = await Order.find({ "subOrders.vendorId": req.user.vendorId })
          .sort({ createdAt: -1 })
          .lean();
      } else if (req.user?.id) {
        orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).lean();
      }

      const safeVendors = vendors.map((v) => ({
        id: v.vendorId || v.id,
        vendorId: v.vendorId || v.id,
        name: v.name,
        slug: v.slug,
        rating: v.rating,
        sales: v.sales,
        status: v.status,
        badge: v.badge,
        ...(isPrivileged ? { wallet: v.wallet } : {}),
      }));

      return res.json({
        categories: CATEGORIES,
        vendors: safeVendors,
        products,
        orders,
        commissionRate: settings?.commissionRate ?? DEFAULT_COMMISSION_RATE,
        coupons: settings?.coupons?.length ? settings.coupons : SEED_COUPONS,
      });
    }

    const settings = memoryStore.settings.get();
    const allOrders = memoryStore.orders.findAll();
    let orders = [];
    if (req.user?.role === "admin") orders = allOrders;
    else if (req.user?.role === "vendor" && req.user.vendorId) {
      orders = allOrders.filter((o) =>
        (o.subOrders || []).some((s) => s.vendorId === req.user.vendorId)
      );
    } else if (req.user?.id) {
      orders = allOrders.filter((o) => String(o.user) === String(req.user.id));
    }

    const safeVendors = memoryStore.vendors.findAll().map((v) => ({
      id: v.vendorId || v.id,
      vendorId: v.vendorId || v.id,
      name: v.name,
      slug: v.slug,
      rating: v.rating,
      sales: v.sales,
      status: v.status,
      badge: v.badge,
      ...(isPrivileged ? { wallet: v.wallet } : {}),
    }));

    res.json({
      categories: settings.categories,
      vendors: safeVendors,
      products: memoryStore.products.findAll(),
      orders,
      commissionRate: settings.commissionRate,
      coupons: settings.coupons,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/commission", protect, adminOnly, async (req, res) => {
  try {
    const rate = Math.min(50, Math.max(1, Number(req.body.commissionRate) || 10));
    if (isDbConnected()) {
      await Settings.findOneAndUpdate(
        { key: "marketplace" },
        { commissionRate: rate },
        { upsert: true }
      );
      return res.json({ commissionRate: rate });
    }
    const updated = memoryStore.settings.setCommissionRate(rate);
    res.json({ commissionRate: updated });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/newsletter", async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Valid email is required" });
    }

    if (isDbConnected()) {
      await Newsletter.findOneAndUpdate({ email }, { email }, { upsert: true });
      return res.status(201).json({ email, subscribed: true });
    }

    res.status(201).json(memoryStore.newsletter.subscribe(email));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/contact", async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const subject =
      typeof req.body.subject === "string" && req.body.subject.trim()
        ? req.body.subject.trim().slice(0, 120)
        : "General Inquiry";
    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";

    if (!name || !EMAIL_RE.test(email) || message.length < 3 || message.length > 2000) {
      return res.status(400).json({
        message: "Valid name, email, and message (3-2000 chars) are required",
      });
    }

    const msg = isDbConnected()
      ? await ContactMessage.create({
          name: name.slice(0, 80),
          email,
          subject,
          message,
        })
      : memoryStore.contact.create({
          name: name.slice(0, 80),
          email,
          subject,
          message,
        });

    res.status(201).json({ _id: msg._id, status: msg.status, createdAt: msg.createdAt });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/contact", protect, adminOnly, async (_req, res) => {
  try {
    const messages = isDbConnected()
      ? await ContactMessage.find().sort({ createdAt: -1 }).lean()
      : memoryStore.contact.findAll();
    res.json(messages);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
