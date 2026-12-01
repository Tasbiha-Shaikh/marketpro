import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    legacyId: { type: Number, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    desc: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, default: 0 },
    compareAtPrice: { type: Number, default: null },
    image: { type: String, default: "" },
    category: { type: String, default: "Electronics", trim: true },
    subCategory: { type: String, default: "General", trim: true },
    brand: { type: String, default: "MarketPro", trim: true },
    vendorId: { type: String, default: "v1", index: true },
    stock: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 4.8 },
    reviewsCount: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    sold: { type: Number, default: 0 },
    isFlash: { type: Boolean, default: false },
    variants: { type: [String], default: ["Standard"] },
    reviews: [reviewSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);
