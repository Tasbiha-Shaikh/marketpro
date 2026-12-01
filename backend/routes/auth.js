import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { authLimiter } from "../middleware/security.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign(
    { id: String(user._id), role: user.role || "customer", name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d", algorithm: "HS256" }
  );

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || "customer",
  vendorId: user.vendorId || "",
  phone: user.phone || "",
  savedAddress: user.savedAddress || {},
  wishlist: user.wishlist || [],
});

router.post("/register", authLimiter, async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.toLowerCase().trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ message: "Password must be 6 to 128 characters" });
    }

    const exists = isDbConnected()
      ? await User.findOne({ email })
      : memoryStore.users.findByEmail(email);
    if (exists) return res.status(400).json({ message: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    // Always enforce role="customer" on public registration (prevents privilege escalation)
    const user = isDbConnected()
      ? await User.create({ name: name.slice(0, 80), email, password: hash, role: "customer" })
      : memoryStore.users.create({
          name: name.slice(0, 80),
          email,
          password: hash,
          role: "customer",
        });

    res.status(201).json({
      token: signToken(user),
      user: sanitizeUser(user),
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post("/login", authLimiter, async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.toLowerCase().trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password || !EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Valid email and password required" });
    }

    const user = isDbConnected()
      ? await User.findOne({ email })
      : memoryStore.users.findByEmail(email);
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Invalid credentials" });

    res.json({
      token: signToken(user),
      user: sanitizeUser(user),
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/me", protect, async (req, res) => {
  try {
    const user = isDbConnected()
      ? await User.findById(req.user.id).select("-password")
      : memoryStore.users.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/profile", protect, async (req, res) => {
  try {
    const patch = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) {
      patch.name = req.body.name.trim().slice(0, 80);
    }
    if (typeof req.body.phone === "string") {
      patch.phone = req.body.phone.trim().slice(0, 30);
    }
    if (req.body.savedAddress && typeof req.body.savedAddress === "object") {
      const a = req.body.savedAddress;
      patch.savedAddress = {
        fullName: String(a.fullName || "").slice(0, 80),
        phone: String(a.phone || "").slice(0, 30),
        street: String(a.street || "").slice(0, 150),
        city: String(a.city || "").slice(0, 60),
        state: String(a.state || "").slice(0, 60),
        postalCode: String(a.postalCode || "").slice(0, 20),
        country: String(a.country || "United States").slice(0, 60),
      };
    }

    const user = isDbConnected()
      ? await User.findByIdAndUpdate(req.user.id, patch, { new: true }).select("-password")
      : memoryStore.users.updateById(req.user.id, patch);

    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.put("/password", protect, async (req, res) => {
  try {
    const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
    if (!currentPassword || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ message: "Valid current and new password (6+ chars) required" });
    }

    const user = isDbConnected()
      ? await User.findById(req.user.id)
      : memoryStore.users.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(400).json({ message: "Current password is incorrect" });

    const hash = await bcrypt.hash(newPassword, 10);
    if (isDbConnected()) {
      user.password = hash;
      await user.save();
    } else {
      memoryStore.users.updateById(req.user.id, { password: hash });
    }
    res.json({ updated: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
