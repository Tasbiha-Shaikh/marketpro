import express from "express";
import Product from "../models/Product.js";
import Vendor from "../models/Vendor.js";
import { adminOnly, optionalAuth, protect, vendorOrAdmin } from "../middleware/auth.js";
import { isSafeUrl } from "../middleware/security.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";

const router = express.Router();

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const filterAndSortProducts = (list, query) => {
  const {
    category,
    subCategory,
    vendor,
    maxPrice,
    minRating,
    inStock,
    flash,
    q,
    sort,
  } = query;

  let result = list.filter((p) => {
    if (category && category !== "All" && p.category !== category) return false;
    if (subCategory && subCategory !== "All" && p.subCategory !== subCategory) return false;
    if (vendor && vendor !== "All" && p.vendorId !== vendor) return false;
    if (maxPrice != null && Number(p.price) > Number(maxPrice)) return false;
    if (minRating != null && Number(p.rating) < Number(minRating)) return false;
    if (inStock === "true" && Number(p.stock) <= 0) return false;
    if (flash === "true" && !p.isFlash) return false;
    if (q) {
      const term = String(q).toLowerCase().trim();
      const hay = `${p.name} ${p.brand} ${p.category} ${p.subCategory}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  else if (sort === "rating") result.sort((a, b) => b.rating - a.rating);
  else if (sort === "bestselling") result.sort((a, b) => (b.sold || 0) - (a.sold || 0));

  return result;
};

router.get("/", async (req, res) => {
  try {
    const rawProducts = isDbConnected()
      ? await Product.find().lean()
      : memoryStore.products.findAll();

    const filtered = filterAndSortProducts(rawProducts, req.query);
    res.json(filtered);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/:slug", async (req, res) => {
  try {
    const param = req.params.slug;
    let product = null;
    if (isDbConnected()) {
      const orQuery = [{ slug: param }];
      if (/^[0-9a-fA-F]{24}$/.test(param)) orQuery.push({ _id: param });
      if (!Number.isNaN(Number(param))) orQuery.push({ legacyId: Number(param) });
      product = await Product.findOne({ $or: orQuery }).lean();
    } else {
      product = memoryStore.products.findByIdentifier(param);
    }

    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/", protect, vendorOrAdmin, async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const price = Number(req.body.price);
    if (!name || Number.isNaN(price) || price < 0) {
      return res.status(400).json({ message: "Valid product name and non-negative price are required" });
    }

    const comparePrice = Math.max(0, Number(req.body.comparePrice) || 0);
    const stock = Math.max(0, parseInt(req.body.stock ?? 10, 10) || 0);
    const category = typeof req.body.category === "string" ? req.body.category.trim() : "Electronics";
    const subCategory = typeof req.body.subCategory === "string" ? req.body.subCategory.trim() : "General";
    const brand = typeof req.body.brand === "string" ? req.body.brand.trim() : "MarketPro";
    const isFlash = Boolean(req.body.isFlash);
    const desc = typeof req.body.desc === "string" ? req.body.desc.trim() : "";

    let vendorId = typeof req.body.vendorId === "string" ? req.body.vendorId : "v1";
    if (req.user.role === "vendor" && req.user.vendorId) {
      vendorId = req.user.vendorId;
    }

    let image = typeof req.body.image === "string" ? req.body.image.trim() : "";
    if (image && !isSafeUrl(image)) {
      return res.status(400).json({ message: "Invalid image URL protocol" });
    }

    const parsedVariants = Array.isArray(req.body.variants)
      ? req.body.variants.map((v) => String(v).trim()).filter(Boolean)
      : String(req.body.variants || "Standard")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const legacyId = Date.now();
    const slug = `${slugify(name)}-${legacyId}`;

    if (isDbConnected()) {
      const vendor = await Vendor.findOne({ vendorId });
      const descriptionText =
        desc ||
        `Brand new ${name} by ${brand}, fulfilled directly by ${vendor?.name || "Verified Vendor"}.`;
      const product = await Product.create({
        legacyId,
        name,
        slug,
        category,
        subCategory,
        brand,
        vendorId,
        price,
        comparePrice,
        compareAtPrice: comparePrice || null,
        stock,
        rating: 5.0,
        reviewsCount: 0,
        numReviews: 0,
        sold: 0,
        isFlash,
        variants: parsedVariants.length ? parsedVariants : ["Standard"],
        image:
          image ||
          `https://placehold.co/600x450/f85606/ffffff?text=${encodeURIComponent(name)}`,
        desc: descriptionText,
        description: descriptionText,
      });
      return res.status(201).json(product);
    }

    const product = memoryStore.products.create({
      name,
      category,
      subCategory,
      brand,
      vendorId,
      price,
      comparePrice,
      stock,
      isFlash,
      image,
      desc,
      variants: parsedVariants.length ? parsedVariants : ["Standard"],
    });
    res.status(201).json(product);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.put("/:id", protect, vendorOrAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const patch = {};

    if (typeof req.body.name === "string" && req.body.name.trim()) patch.name = req.body.name.trim();
    if (typeof req.body.category === "string") patch.category = req.body.category.trim();
    if (typeof req.body.subCategory === "string") patch.subCategory = req.body.subCategory.trim();
    if (typeof req.body.brand === "string") patch.brand = req.body.brand.trim();
    if (req.body.price != null && !Number.isNaN(Number(req.body.price))) {
      patch.price = Math.max(0, Number(req.body.price));
    }
    if (req.body.comparePrice != null && !Number.isNaN(Number(req.body.comparePrice))) {
      patch.comparePrice = Math.max(0, Number(req.body.comparePrice));
      patch.compareAtPrice = patch.comparePrice || null;
    }
    if (req.body.stock != null && !Number.isNaN(Number(req.body.stock))) {
      patch.stock = Math.max(0, parseInt(req.body.stock, 10) || 0);
    }
    if (req.body.isFlash !== undefined) patch.isFlash = Boolean(req.body.isFlash);
    if (typeof req.body.desc === "string") {
      patch.desc = req.body.desc.trim();
      patch.description = patch.desc;
    }
    if (typeof req.body.image === "string" && req.body.image.trim()) {
      if (!isSafeUrl(req.body.image)) {
        return res.status(400).json({ message: "Invalid image URL protocol" });
      }
      patch.image = req.body.image.trim();
    }
    if (req.body.variants !== undefined) {
      patch.variants = Array.isArray(req.body.variants)
        ? req.body.variants.map((v) => String(v).trim()).filter(Boolean)
        : String(req.body.variants)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (isDbConnected()) {
      const orQuery = [{ slug: id }];
      if (/^[0-9a-fA-F]{24}$/.test(id)) orQuery.push({ _id: id });
      if (!Number.isNaN(Number(id))) orQuery.push({ legacyId: Number(id) });
      const existing = await Product.findOne({ $or: orQuery });
      if (!existing) return res.status(404).json({ message: "Product not found" });
      if (
        req.user.role === "vendor" &&
        req.user.vendorId &&
        existing.vendorId !== req.user.vendorId
      ) {
        return res.status(403).json({ message: "Cannot edit another vendor's product" });
      }
      Object.assign(existing, patch);
      await existing.save();
      return res.json(existing);
    }

    const existingMem = memoryStore.products.findByIdentifier(id);
    if (!existingMem) return res.status(404).json({ message: "Product not found" });
    if (
      req.user.role === "vendor" &&
      req.user.vendorId &&
      existingMem.vendorId !== req.user.vendorId
    ) {
      return res.status(403).json({ message: "Cannot edit another vendor's product" });
    }
    const updated = memoryStore.products.updateById(id, patch);
    res.json(updated);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete("/:id", protect, vendorOrAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    if (isDbConnected()) {
      const orQuery = [{ slug: id }];
      if (/^[0-9a-fA-F]{24}$/.test(id)) orQuery.push({ _id: id });
      if (!Number.isNaN(Number(id))) orQuery.push({ legacyId: Number(id) });
      const existing = await Product.findOne({ $or: orQuery });
      if (!existing) return res.status(404).json({ message: "Product not found" });
      if (
        req.user.role === "vendor" &&
        req.user.vendorId &&
        existing.vendorId !== req.user.vendorId
      ) {
        return res.status(403).json({ message: "Cannot delete another vendor's product" });
      }
      await existing.deleteOne();
      return res.json({ deleted: true, product: existing });
    }

    const existingMem = memoryStore.products.findByIdentifier(id);
    if (!existingMem) return res.status(404).json({ message: "Product not found" });
    if (
      req.user.role === "vendor" &&
      req.user.vendorId &&
      existingMem.vendorId !== req.user.vendorId
    ) {
      return res.status(403).json({ message: "Cannot delete another vendor's product" });
    }
    const removed = memoryStore.products.deleteById(id);
    res.json({ deleted: true, product: removed });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/:slug/reviews", optionalAuth, async (req, res) => {
  try {
    const comment = typeof req.body.comment === "string" ? req.body.comment.trim() : "";
    if (comment.length < 2 || comment.length > 1000) {
      return res.status(400).json({ message: "Review comment must be 2 to 1000 characters" });
    }

    const rawAuthor = typeof req.body.userName === "string" ? req.body.userName.trim() : "";
    const reviewAuthor = (req.user?.name || rawAuthor || "Verified Buyer").slice(0, 60);
    const numRating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));

    if (isDbConnected()) {
      const param = req.params.slug;
      const orQuery = [{ slug: param }];
      if (/^[0-9a-fA-F]{24}$/.test(param)) orQuery.push({ _id: param });
      if (!Number.isNaN(Number(param))) orQuery.push({ legacyId: Number(param) });
      const product = await Product.findOne({ $or: orQuery });
      if (!product) return res.status(404).json({ message: "Product not found" });

      product.reviews.unshift({
        user: req.user?.id || null,
        userName: reviewAuthor,
        rating: numRating,
        comment,
      });
      const count = (product.reviewsCount || 0) + 1;
      const avg =
        product.reviewsCount > 0
          ? (product.rating * product.reviewsCount + numRating) / count
          : numRating;
      product.reviewsCount = count;
      product.numReviews = count;
      product.rating = Number(avg.toFixed(1));
      await product.save();
      return res.status(201).json(product);
    }

    const product = memoryStore.products.addReview(req.params.slug, {
      user: req.user?.id || null,
      userName: reviewAuthor,
      rating: numRating,
      comment,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.status(201).json(product);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/:slug/reviews/:reviewId", protect, adminOnly, async (req, res) => {
  try {
    if (isDbConnected()) {
      const param = req.params.slug;
      const orQuery = [{ slug: param }];
      if (/^[0-9a-fA-F]{24}$/.test(param)) orQuery.push({ _id: param });
      if (!Number.isNaN(Number(param))) orQuery.push({ legacyId: Number(param) });
      const product = await Product.findOne({ $or: orQuery });
      if (!product) return res.status(404).json({ message: "Product not found" });
      const before = product.reviews.length;
      product.reviews = product.reviews.filter(
        (r) => String(r._id) !== String(req.params.reviewId)
      );
      if (product.reviews.length === before) {
        return res.status(404).json({ message: "Review not found" });
      }
      product.reviewsCount = Math.max(0, (product.reviewsCount || 1) - 1);
      product.numReviews = product.reviewsCount;
      if (product.reviews.length > 0) {
        const avg = product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length;
        product.rating = Number(avg.toFixed(1));
      }
      await product.save();
      return res.json({ deleted: true, product });
    }

    const product = memoryStore.products.deleteReview(req.params.slug, req.params.reviewId);
    if (!product) return res.status(404).json({ message: "Review or product not found" });
    res.json({ deleted: true, product });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
