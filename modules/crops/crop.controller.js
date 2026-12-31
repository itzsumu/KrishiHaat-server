
import mongoose from "mongoose";
import Crop from "./crop.model.js";

// Create a new crop (Admin only)
export const createCrop = async (req, res) => {
  try {
    const { name, category, image, season, description } = req.body;

    if (!name || !category) {
      return res.status(400).json({
        success: false,
        message: "Crop name and category are required.",
      });
    }

    const crop = await Crop.create({
      name,
      category,
      image,
      season,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Crop created successfully.",
      crop,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This crop already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all active crops (Public)
export const getActiveCrops = async (req, res) => {
  try {
    const crops = await Crop.find({ isActive: true }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      total: crops.length,
      crops,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all crops including inactive ones (Admin only)
export const getAllCrops = async (req, res) => {
  try {
    const crops = await Crop.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: crops.length,
      crops,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get single crop by ID
export const getCropById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const crop = await Crop.findById(id);

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: "Crop not found.",
      });
    }

    return res.status(200).json({
      success: true,
      crop,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update crop (Admin only)
export const updateCrop = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const allowedFields = [
      "name",
      "category",
      "image",
      "season",
      "description",
      "isActive",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const crop = await Crop.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: "Crop not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Crop updated successfully.",
      crop,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This crop name already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete crop (Admin only)
// A crop used in a batch cannot be deleted.
export const deleteCrop = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop ID.",
      });
    }

    const crop = await Crop.findById(id);

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: "Crop not found.",
      });
    }

    const usedInBatch = await mongoose.connection.db
      .collection("batches")
      .findOne({ cropId: crop._id });

    if (usedInBatch) {
      return res.status(400).json({
        success: false,
        message: "This crop is used in a batch. Deactivate it instead.",
      });
    }

    await Crop.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Crop deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
