import mongoose from "mongoose";

const vendorSchema = new mongoose.Schema(
  {
    vendorId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    rating: { type: Number, default: 4.8 },
    sales: { type: Number, default: 0 },
    wallet: { type: Number, default: 0 },
    status: { type: String, enum: ["approved", "suspended"], default: "approved" },
    badge: { type: String, default: "Verified" },
  },
  { timestamps: true }
);

export default mongoose.model("Vendor", vendorSchema);
