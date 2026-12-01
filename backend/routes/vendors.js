import express from "express";
import Vendor from "../models/Vendor.js";
import { adminOnly, optionalAuth, protect, vendorOrAdmin } from "../middleware/auth.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";

const router = express.Router();

const sanitizeVendorPublic = (v) => ({
  id: v.vendorId || v.id,
  vendorId: v.vendorId || v.id,
  name: v.name,
  slug: v.slug,
  rating: v.rating,
  sales: v.sales,
  status: v.status,
  badge: v.badge,
});

router.get("/", optionalAuth, async (req, res) => {
  try {
    const vendors = isDbConnected()
      ? await Vendor.find().lean()
      : memoryStore.vendors.findAll();

    const privileged = req.user?.role === "admin" || req.user?.role === "vendor";
    if (privileged) {
      return res.json(vendors.map((v) => ({ ...v, id: v.vendorId || v.id })));
    }
    res.json(vendors.map(sanitizeVendorPublic));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const id = req.params.id;
    if (isDbConnected()) {
      const v = await Vendor.findOne({ vendorId: id });
      if (!v) return res.status(404).json({ message: "Vendor not found" });
      v.status = v.status === "approved" ? "suspended" : "approved";
      await v.save();
      return res.json({ ...v.toObject(), id: v.vendorId });
    }

    const v = memoryStore.vendors.toggleStatus(id);
    if (!v) return res.status(404).json({ message: "Vendor not found" });
    res.json(v);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/:id/payout", protect, vendorOrAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    if (req.user.role === "vendor" && req.user.vendorId && req.user.vendorId !== id) {
      return res.status(403).json({ message: "Cannot request payout for another vendor" });
    }

    if (isDbConnected()) {
      const v = await Vendor.findOne({ vendorId: id });
      if (!v) return res.status(404).json({ message: "Vendor not found" });
      if (v.wallet <= 0) {
        return res.status(400).json({ message: "No available wallet balance" });
      }
      const amount = Number(v.wallet);
      v.wallet = 0;
      await v.save();
      return res.json({ vendor: { ...v.toObject(), id: v.vendorId }, amount });
    }

    const result = memoryStore.vendors.payout(id);
    if (!result) return res.status(404).json({ message: "Vendor not found" });
    if (result.amount <= 0) {
      return res.status(400).json({ message: "No available wallet balance" });
    }
    res.json(result);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
