import express from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Vendor from "../models/Vendor.js";
import Settings from "../models/Settings.js";
import { optionalAuth, protect, vendorOrAdmin } from "../middleware/auth.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";
import {
  DEFAULT_COMMISSION_RATE,
  FREE_SHIPPING_THRESHOLD,
  SEED_COUPONS,
  STANDARD_SHIPPING_FEE,
} from "../data/seedData.js";

const router = express.Router();

router.post("/validate-coupon", async (req, res) => {
  try {
    const code = typeof req.body.code === "string" ? req.body.code.trim().toUpperCase() : "";
    if (!code) return res.status(400).json({ message: "Coupon code is required" });

    let coupon = null;
    if (isDbConnected()) {
      const settings = await Settings.findOne({ key: "marketplace" });
      const coupons = settings?.coupons?.length ? settings.coupons : SEED_COUPONS;
      coupon = coupons.find((c) => c.code === code) || null;
    } else {
      coupon = memoryStore.settings.validateCoupon(code);
    }

    if (!coupon) return res.status(404).json({ message: "Invalid coupon code" });
    res.json({ coupon });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/", optionalAuth, async (req, res) => {
  try {
    const customer = typeof req.body.customer === "string" ? req.body.customer.trim() : "";
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
    const address = typeof req.body.address === "string" ? req.body.address.trim() : "";
    const payment =
      req.body.payment === "Cash on Delivery" ? "Cash on Delivery" : "Stripe Card";
    const couponCode =
      typeof req.body.couponCode === "string" ? req.body.couponCode.trim().toUpperCase() : "";
    const items = Array.isArray(req.body.items) ? req.body.items : [];

    if (!items.length || !customer || !address) {
      return res.status(400).json({ message: "Customer, address, and items are required" });
    }

    if (!isDbConnected()) {
      const order = memoryStore.orders.createMultiVendorOrder({
        userId: req.user?.id || null,
        customer: customer.slice(0, 100),
        phone: phone.slice(0, 30),
        address: address.slice(0, 250),
        payment,
        items,
        couponCode,
      });
      return res.status(201).json(order);
    }

    // MongoDB path with server-side validation, stock deduction & vendor sub-order splitting
    const resolvedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const ident = String(item.productId || item._id || item.id || item.slug);
      const orQuery = [{ slug: ident }];
      if (/^[0-9a-fA-F]{24}$/.test(ident)) orQuery.push({ _id: ident });
      if (!Number.isNaN(Number(ident))) orQuery.push({ legacyId: Number(ident) });

      const product = await Product.findOne({ $or: orQuery });
      if (!product) return res.status(404).json({ message: `Product not found: ${ident}` });
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      if (product.stock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}" (${product.stock} available)`,
        });
      }
      const variant = String(item.variant || product.variants?.[0] || "Standard").slice(0, 80);
      resolvedItems.push({ product, qty, variant });
      subtotal += product.price * qty;
    }

    subtotal = Number(subtotal.toFixed(2));
    const settings = await Settings.findOne({ key: "marketplace" });
    const commissionRate = settings?.commissionRate ?? DEFAULT_COMMISSION_RATE;
    const coupons = settings?.coupons?.length ? settings.coupons : SEED_COUPONS;
    const coupon = couponCode ? coupons.find((c) => c.code === couponCode) : null;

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
    const vendorGroups = {};

    for (const { product, qty, variant } of resolvedItems) {
      product.stock = Math.max(0, product.stock - qty);
      product.sold = (product.sold || 0) + qty;
      await product.save();

      const vid = product.vendorId || "v1";
      if (!vendorGroups[vid]) vendorGroups[vid] = { subtotal: 0, items: [], itemSummaries: [] };
      vendorGroups[vid].subtotal += product.price * qty;
      vendorGroups[vid].items.push({
        productId: String(product.legacyId || product._id),
        slug: product.slug,
        name: product.name,
        variant,
        image: product.image,
        price: product.price,
        qty,
      });
      vendorGroups[vid].itemSummaries.push(`${qty}x ${product.name} (${variant})`);
    }

    const subOrders = [];
    let idx = 0;
    for (const [vid, group] of Object.entries(vendorGroups)) {
      idx += 1;
      const subSubtotal = Number(group.subtotal.toFixed(2));
      const commission = Number((subSubtotal * (commissionRate / 100)).toFixed(2));
      const netEarning = Number((subSubtotal - commission).toFixed(2));
      const vendor = await Vendor.findOne({ vendorId: vid });
      if (vendor) {
        vendor.wallet = Number((Number(vendor.wallet || 0) + netEarning).toFixed(2));
        vendor.sales = (vendor.sales || 0) + 1;
        await vendor.save();
      }
      subOrders.push({
        subId: `${masterId}-S${idx}`,
        masterId,
        vendorId: vid,
        vendorName: vendor?.name || "Verified Vendor",
        customer: customer.slice(0, 100),
        address: address.slice(0, 250),
        items: group.items,
        itemSummaries: group.itemSummaries,
        subtotal: subSubtotal,
        commission,
        netEarning,
        status: "Confirmed",
      });
    }

    const order = await Order.create({
      masterId,
      user: req.user?.id || null,
      customer: customer.slice(0, 100),
      phone: phone.slice(0, 30),
      address: address.slice(0, 250),
      payment,
      couponCode: coupon?.code || "",
      subtotal,
      discount,
      shipping,
      grandTotal,
      commissionRate,
      subOrders,
    });

    res.status(201).json(order);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Scoped order listing: Admin sees all; Vendor sees vendor sub-orders; Customer sees only their own
router.get("/", protect, async (req, res) => {
  try {
    const allOrders = isDbConnected()
      ? await Order.find().sort({ createdAt: -1 }).lean()
      : memoryStore.orders.findAll();

    if (req.user.role === "admin") {
      return res.json(allOrders);
    }
    if (req.user.role === "vendor" && req.user.vendorId) {
      const filtered = allOrders.filter((o) =>
        (o.subOrders || []).some((s) => s.vendorId === req.user.vendorId)
      );
      return res.json(filtered);
    }
    const mine = allOrders.filter((o) => String(o.user) === String(req.user.id));
    res.json(mine);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/my", protect, async (req, res) => {
  try {
    const orders = isDbConnected()
      ? await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).lean()
      : memoryStore.orders.findByUser(req.user.id);
    res.json(orders);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/sub/:subId/status", protect, vendorOrAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
    if (!valid.includes(status)) {
      return res.status(400).json({ message: "Invalid sub-order status" });
    }

    if (isDbConnected()) {
      const order = await Order.findOne({ "subOrders.subId": req.params.subId });
      if (!order) return res.status(404).json({ message: "Sub-order not found" });
      const sub = order.subOrders.find((s) => s.subId === req.params.subId);
      if (
        req.user.role === "vendor" &&
        req.user.vendorId &&
        sub.vendorId !== req.user.vendorId
      ) {
        return res.status(403).json({ message: "Cannot update another vendor's sub-order" });
      }
      sub.status = status;
      await order.save();
      return res.json({ order, subOrder: sub });
    }

    const updated = memoryStore.orders.updateSubOrderStatus(req.params.subId, status);
    if (!updated) return res.status(404).json({ message: "Sub-order not found" });
    if (
      req.user.role === "vendor" &&
      req.user.vendorId &&
      updated.subOrder.vendorId !== req.user.vendorId
    ) {
      return res.status(403).json({ message: "Cannot update another vendor's sub-order" });
    }
    res.json(updated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
