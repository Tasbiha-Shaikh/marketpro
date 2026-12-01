import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { connectDB, isDbConnected } from "./config/db.js";
import { apiLimiter, sanitizeInput } from "./middleware/security.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import vendorRoutes from "./routes/vendors.js";
import marketplaceRoutes from "./routes/marketplace.js";
import adminRoutes from "./routes/admin.js";
import uploadRoutes from "./routes/upload.js";

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error("❌ JWT_SECRET is missing in backend/.env");
  process.exit(1);
}

await connectDB();

const app = express();
app.disable("x-powered-by");

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Strict CORS allowlist
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  })
);

// Bounded JSON body parser + NoSQL operator & prototype pollution sanitizer + Rate limiter
app.use(express.json({ limit: "6mb" }));
app.use(sanitizeInput);
app.use("/api", apiLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/upload", uploadRoutes);

app.get("/api/health", (_, res) =>
  res.json({
    ok: true,
    dbConnected: isDbConnected(),
    mode: isDbConnected() ? "mongodb" : "memory",
    supabaseConfigured: Boolean(
      process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
  })
);

app.get("/", (_, res) => res.json({ ok: true, service: "MarketPro API" }));

// Centralized error handler (avoids leaking stack traces)
app.use((err, _req, res, _next) => {
  const status = err.message === "Origin not allowed by CORS" ? 403 : err.status || 500;
  res.status(status).json({
    message: process.env.NODE_ENV === "production" && status === 500 ? "Internal server error" : err.message,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 MarketPro Server running on port ${PORT}`)
);
