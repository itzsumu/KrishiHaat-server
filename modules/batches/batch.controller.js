
import mongoose from "mongoose";
import Batch from "./batch.model.js";
import Crop from "../crops/crop.model.js";

// Create a batch (Verified Operator only)
export const createBatch = async (req, res) => {
  try {
    const {
      cropId,
      title,
      description,
      image,
      district,
      harvestDate,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    } = req.body;

    if (
      !cropId ||
      !title ||
      !district ||
      !harvestDate ||
      totalKg === undefined ||
      pricePerKg === undefined ||
      minOrderKg === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required batch information.",
      });
    }

    if (!mongoose.isValidObjectId(cropId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const crop = await Crop.findOne({
      _id: cropId,
      isActive: true,
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: "Active crop not found.",
      });
    }

    const parsedHarvestDate = new Date(harvestDate);

    if (
      Number.isNaN(parsedHarvestDate.getTime()) ||
      parsedHarvestDate <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Harvest date must be in the future.",
      });
    }

    if (
      !Number.isInteger(totalKg) ||
      !Number.isInteger(minOrderKg) ||
      totalKg < 1 ||
      minOrderKg < 1 ||
      minOrderKg > totalKg ||
      !Number.isFinite(pricePerKg) ||
      pricePerKg <= 0 ||
      !Number.isFinite(deliveryCharge ?? 0) ||
      (deliveryCharge ?? 0) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid quantity and pricing information.",
      });
    }

    const batch = await Batch.create({
      cropId: crop._id,
      cropName: crop.name,
      category: crop.category,
      title,
      description,
      image,
      district,
      harvestDate: parsedHarvestDate,
      totalKg,
      availableKg: totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge: deliveryCharge ?? 0,
      operatorName: req.user.name,
      operatorEmail: req.user.email,
      farmName: req.user.farmName,
    });

    return res.status(201).json({
      success: true,
      message: "Harvest batch created successfully.",
      batch,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get public open batches
export const getOpenBatches = async (req, res) => {
  try {
    const batches = await Batch.find({
      status: "open",
      availableKg: { $gt: 0 },
      harvestDate: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: batches.length,
      batches,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get single batch
export const getBatchById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const batch = await Batch.findById(id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found.",
      });
    }

    return res.status(200).json({
      success: true,
      batch,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get operator's own batches
export const getMyBatches = async (req, res) => {
  try {
    const batches = await Batch.find({
      operatorEmail: req.user.email,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: batches.length,
      batches,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update own open batch
export const updateBatch = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const batch = await Batch.findOne({
      _id: id,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or not yours.",
      });
    }

    if (batch.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "Only open batches can be updated.",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "image",
      "district",
      "harvestDate",
      "pricePerKg",
      "deliveryCharge",
      "minOrderKg",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        batch[field] = req.body[field];
      }
    }

    const soldKg = batch.totalKg - batch.availableKg;

    if (req.body.totalKg !== undefined) {
      if (!Number.isInteger(req.body.totalKg) || req.body.totalKg < soldKg + batch.minOrderKg) {
        return res.status(400).json({
          success: false,
          message: "Total quantity cannot be less than already sold quantity plus minimum order.",
        });
      }

      batch.totalKg = req.body.totalKg;
      batch.availableKg = req.body.totalKg - soldKg;
    }

    if (
      !Number.isInteger(batch.minOrderKg) ||
      batch.minOrderKg < 1 ||
      batch.minOrderKg > batch.availableKg ||
      !Number.isFinite(batch.pricePerKg) ||
      batch.pricePerKg <= 0 ||
      !Number.isFinite(batch.deliveryCharge) ||
      batch.deliveryCharge < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quantity or pricing information.",
      });
    }

    if (new Date(batch.harvestDate) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Harvest date must be in the future.",
      });
    }

    await batch.save();

    return res.status(200).json({
      success: true,
      message: "Batch updated successfully.",
      batch,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete own batch if no confirmed orders exist
export const deleteBatch = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const batch = await Batch.findOne({
      _id: id,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or not yours.",
      });
    }

    const confirmedOrder = await mongoose.connection.db
      .collection("orders")
      .findOne({
        batchId: batch._id,
        status: { $in: ["confirmed", "dispatched", "delivered"] },
      });

    if (confirmedOrder) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a batch with confirmed orders.",
      });
    }

    await Batch.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Batch deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update batch status (Verified Operator only)
export const updateBatchStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const batch = await Batch.findOne({
      _id: id,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or not yours.",
      });
    }

    const allowedTransitions = {
      open: ["dispatched"],
      dispatched: ["delivered"],
      delivered: [],
      cancelled: [],
    };

    if (!allowedTransitions[batch.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch status transition.",
      });
    }

    batch.status = status;
    await batch.save();

    // Update related confirmed orders when batch is dispatched or delivered
    const orderStatus = {
      dispatched: "dispatched",
      delivered: "delivered",
    };

    if (orderStatus[status]) {
      await mongoose.connection.db.collection("orders").updateMany(
        {
          batchId: batch._id,
          status: { $in: ["confirmed", "dispatched"] },
        },
        {
          $set: { status: orderStatus[status] },
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: `Batch status updated to ${status}.`,
      batch,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Cancel an open batch
export const cancelBatch = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch ID.",
      });
    }

    const batch = await Batch.findOne({
      _id: id,
      operatorEmail: req.user.email,
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found or not yours.",
      });
    }

    if (batch.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "Only open batches can be cancelled.",
      });
    }

    batch.status = "cancelled";
    await batch.save();

    // Mark paid orders for refund and unpaid orders as cancelled
    await mongoose.connection.db.collection("orders").updateMany(
      {
        batchId: batch._id,
        status: { $in: ["confirmed", "pending"] },
      },
      [
        {
          $set: {
            status: "cancelled",
            paymentStatus: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "refund_pending",
                "$paymentStatus",
              ],
            },
          },
        },
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Batch cancelled successfully.",
      batch,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
