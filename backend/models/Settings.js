import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "marketplace", unique: true },
    commissionRate: { type: Number, default: 10 },
    coupons: [
      {
        code: String,
        type: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
        value: Number,
        description: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);
