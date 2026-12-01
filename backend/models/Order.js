import mongoose from "mongoose";

const subOrderSchema = new mongoose.Schema(
  {
    subId: { type: String, required: true },
    masterId: { type: String, required: true },
    vendorId: { type: String, required: true },
    vendorName: { type: String, default: "" },
    customer: { type: String, required: true },
    address: { type: String, required: true },
    items: [
      {
        productId: String,
        slug: String,
        name: String,
        variant: String,
        image: String,
        price: Number,
        qty: Number,
      },
    ],
    itemSummaries: [String],
    subtotal: { type: Number, required: true },
    commission: { type: Number, required: true },
    netEarning: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"],
      default: "Confirmed",
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    masterId: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
    customer: { type: String, required: true },
    phone: { type: String, default: "" },
    address: { type: String, required: true },
    payment: { type: String, default: "Stripe Card" },
    couponCode: { type: String, default: "" },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    commissionRate: { type: Number, default: 10 },
    subOrders: [subOrderSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
