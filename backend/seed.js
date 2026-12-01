import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import Product from "./models/Product.js";
import Vendor from "./models/Vendor.js";
import User from "./models/User.js";
import Settings from "./models/Settings.js";
import { getMongoConnectionConfig } from "./config/db.js";
import {
  DEFAULT_COMMISSION_RATE,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_VENDORS,
} from "./data/seedData.js";

dotenv.config();

const seedDB = async () => {
  const config = getMongoConnectionConfig();
  if (!config) {
    console.error("❌ Please add MONGO_URI to backend/.env before running npm run seed.");
    process.exit(1);
  }

  try {
    await mongoose.connect(config.uri, config.options);
    console.log(`✅ MongoDB Connected for Seeding (${mongoose.connection.name})`);

    await Vendor.deleteMany({});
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

    await Product.deleteMany({});
    await Product.insertMany(SEED_PRODUCTS);

    await Settings.findOneAndUpdate(
      { key: "marketplace" },
      {
        key: "marketplace",
        commissionRate: DEFAULT_COMMISSION_RATE,
        coupons: SEED_COUPONS,
      },
      { upsert: true, new: true }
    );

    const accounts = [
      {
        name: "Alex Morgan",
        email: "alex@marketpro.com",
        password: "password123",
        role: "customer",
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

    for (const acc of accounts) {
      const exists = await User.findOne({ email: acc.email });
      if (!exists) {
        await User.create({
          ...acc,
          password: await bcrypt.hash(acc.password, 10),
        });
      }
    }

    console.log(
      `✅ Seeded ${SEED_VENDORS.length} vendors, ${SEED_PRODUCTS.length} products, settings, and demo accounts!`
    );
    await mongoose.connection.close();
  } catch (error) {
    console.error("❌ Error seeding data:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDB();
