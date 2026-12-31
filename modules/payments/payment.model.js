
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
    },

    tranId: {
      type: String,
      required: true,
      unique: true,
    },

    valId: {
      type: String,
      default: "",
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      default: "BDT",
    },

    status: {
      type: String,
      enum: ["VALID", "FAILED", "CANCELLED"],
      default: "FAILED",
    },

    cardType: {
      type: String,
      default: "",
    },

    buyerEmail: {
      type: String,
      required: true,
      lowercase: true,
    },

    operatorEmail: {
      type: String,
      required: true,
      lowercase: true,
    },

    cropName: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
