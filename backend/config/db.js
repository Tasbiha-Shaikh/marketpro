import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Product from "../models/Product.js";
import Vendor from "../models/Vendor.js";
import User from "../models/User.js";
import Settings from "../models/Settings.js";
import {
  DEFAULT_COMMISSION_RATE,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_VENDORS,
} from "../data/seedData.js";

let dbConnected = false;

export const isDbConnected = () => dbConnected;

/**
 * Builds Mongoose URI + options from MONGO_URI (safely handling unencoded special
 * characters in passwords) and optional MONGO_USER / MONGO_PASS / MONGO_DB vars.
 */
export function getMongoConnectionConfig() {
  const rawUri = (process.env.MONGO_URI || process.env.MONGODB_URI || "").trim();
  const envUser = (process.env.MONGO_USER || "").trim();
  const envPass = process.env.MONGO_PASS || "";
  const envDb = (process.env.MONGO_DB || "").trim();

  if (!rawUri) return null;

  const options = { serverSelectionTimeoutMS: 5000 };
  let connectUri = rawUri;

  // Handle mongodb+srv://user:pass@host/db?query where password may have unencoded chars
  const match = rawUri.match(/^(mongodb(?:\+srv)?:\/\/)([^:]+):(.+)@([^/?]+)(\/[^?]*)?(\?.*)?$/);
  if (match) {
    const [, proto, uriUser, uriPass, host, dbPath, query] = match;
    const cleanDbPath = dbPath && dbPath !== "/" ? dbPath : `/${envDb || "marketpro"}`;
    connectUri = `${proto}${host}${cleanDbPath}${query || "?retryWrites=true&w=majority"}`;
    options.user = envUser || uriUser;
    options.pass = envPass || uriPass;
    if (proto.startsWith("mongodb+srv")) options.authSource = "admin";
  } else {
    if (envUser) options.user = envUser;
    if (envPass) options.pass = envPass;
    if (envDb) options.dbName = envDb;
  }

  return { uri: connectUri, options };
}

async function ensureInitialSeed() {
  try {
    const [vendorCount, productCount, settingsDoc] = await Promise.all([
      Vendor.countDocuments(),
      Product.countDocuments(),
      Settings.findOne({ key: "marketplace" }),
    ]);

    if (vendorCount === 0) {
      await Vendor.insertMany(
        SEED_VENDORS.map((v) => ({
          vendorId: v.id,
          name: v.name,
          slug: v.slug,
          rating: v.rating,
          sales: v.sales,
          wallet: v.wallet,
          status: v.status,
          badge: v.badge,
        }))
      );
      console.log(`✅ Auto-seeded ${SEED_VENDORS.length} vendors in MongoDB`);
    }

    if (productCount === 0) {
      await Product.insertMany(SEED_PRODUCTS);
      console.log(`✅ Auto-seeded ${SEED_PRODUCTS.length} products in MongoDB`);
    }

    if (!settingsDoc) {
      await Settings.create({
        key: "marketplace",
        commissionRate: DEFAULT_COMMISSION_RATE,
        coupons: SEED_COUPONS,
      });
    }

    const seedUsers = [
      {
        name: "Alex Morgan",
        email: "alex@marketpro.com",
        password: "password123",
        role: "customer",
        phone: "+1 (555) 234-8910",
      },
      {
        name: "NovaTech Seller",
        email: "vendor@marketpro.com",
        password: "vendor123",
        role: "vendor",
        vendorId: "v1",
        phone: "+1 (555) 444-2200",
      },
      {
        name: "Super Admin",
        email: "admin@marketpro.com",
        password: "admin123",
        role: "admin",
        phone: "+1 (555) 900-1111",
      },
    ];

    for (const u of seedUsers) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) {
        await User.create({
          ...u,
          password: bcrypt.hashSync(u.password, 10),
        });
      }
    }
  } catch (err) {
    console.warn("⚠️ Auto-seed skipped:", err.message);
  }
}

export const connectDB = async () => {
  const config = getMongoConnectionConfig();
  if (!config) {
    if (process.env.NODE_ENV === "production") {
      console.error("❌ MONGO_URI is required in production.");
      process.exit(1);
    }
    dbConnected = false;
    console.warn(
      "ℹ️ MONGO_URI is not set in backend/.env. Running with in-memory fallback store until you add your MongoDB URL."
    );
    return;
  }

  try {
    await mongoose.connect(config.uri, config.options);
    dbConnected = true;
    console.log(`✅ MongoDB connected (database: ${mongoose.connection.name})`);
    await ensureInitialSeed();
  } catch (err) {
    if (process.env.NODE_ENV === "production") {
      console.error("DB error:", err.message);
      process.exit(1);
    }
    dbConnected = false;
    console.warn(
      `⚠️ MongoDB not reachable (${err.message}). Running with in-memory fallback store.`
    );
  }
};
