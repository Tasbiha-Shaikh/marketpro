import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isDbConnected } from "../config/db.js";
import { memoryStore } from "../config/memoryStore.js";

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET environment variable is missing");
  return secret;
};

async function resolveUser(decoded) {
  const user = isDbConnected()
    ? await User.findById(decoded.id).select("-password").lean()
    : memoryStore.users.findById(decoded.id);
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role || "customer",
    vendorId: user.vendorId || "",
  };
}

export const protect = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized" });
  }

  try {
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
    const resolved = await resolveUser(decoded);
    if (!resolved) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    req.user = resolved;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const optionalAuth = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      const token = header.split(" ")[1];
      const decoded = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
      const resolved = await resolveUser(decoded);
      if (resolved) req.user = resolved;
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
};

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

export const vendorOrAdmin = (req, res, next) => {
  if (req.user?.role !== "admin" && req.user?.role !== "vendor") {
    return res.status(403).json({ message: "Vendor or Admin access required" });
  }
  next();
};
