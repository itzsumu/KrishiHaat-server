
import mongoose from "mongoose";
import { randomUUID } from "crypto";

import Order from "./order.model.js";
import Batch from "../batches/batch.model.js";

// Create a pre-order (Logged-in Buyer)
export const createOrder = async (req, res) => {
  try {
    const {
      batchId,
      quantityKg,
      buyerPhone,
      deliveryAddress,
      deliveryDistrict,
    } = req.body;

    if (
      !batchId ||
      quantityKg === undefined ||
      !buyerPhone ||
      !deliveryAddress ||
      !deliveryDistrict
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required order information.",
      });
    }

    if (!mongoose.isValidObjectId(batchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    if (!Number.isInteger(quantityKg) || quantityKg < 1) {
      return res.status(400).json({
        success: false,
        message: "Order quantity must be a positive whole number.",
      });
    }

    const batch = await Batch.findById(batchId);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Harvest batch not found.",
      });
    }

    if (batch.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "This batch is not available for pre-order.",
      });
    }

    if (new Date(batch.harvestDate) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "This harvest batch is no longer available.",
      });
    }

    if (quantityKg < batch.minOrderKg) {
      return res.status(400).json({
        success: false,
        message: `Minimum order quantity is ${batch.minOrderKg} kg.`,
      });
    }

    if (quantityKg > batch.availableKg) {
      return res.status(400).json({
        success: false,
        message: `Only ${batch.availableKg} kg is currently available.`,
      });
    }

    const deliveryCharge = batch.deliveryCharge;
    const totalAmount =
      quantityKg * batch.pricePerKg + deliveryCharge;

    const order = await Order.create({
      batchId: batch._id,
      batchTitle: batch.title,
      cropName: batch.cropName,
      image: batch.image,
      harvestDate: batch.harvestDate,

      operatorEmail: batch.operatorEmail,
      farmName: batch.farmName,

      buyerName: req.user.name,
      buyerEmail: req.user.email,
      buyerPhone,

      deliveryAddress,
      deliveryDistrict,

      quantityKg,
      pricePerKg: batch.pricePerKg,
      deliveryCharge,
      totalAmount,

      status: "pending",
      paymentStatus: "unpaid",

      tranId: `KH-${randomUUID()}`,
    });

    return res.status(201).json({
      success: true,
      message: "Pre-order created successfully. Please complete payment.",
      order,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Transaction ID already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get buyer's own orders
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      buyerEmail: req.user.email,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get orders for operator's own batches
export const getOperatorOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      operatorEmail: req.user.email,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
