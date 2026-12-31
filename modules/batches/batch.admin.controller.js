
import Batch from "./batch.model.js";

export const getAllBatchesAdmin = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = 9;
    const skip = (page - 1) * limit;

    const { search = "", status = "all", category = "all" } = req.query;

    const filter = {};

    if (status !== "all") {
      filter.status = status;
    }

    if (category !== "all") {
      filter.category = category;
    }

    if (search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { title: searchRegex },
        { cropName: searchRegex },
        { operatorName: searchRegex },
        { operatorEmail: searchRegex },
        { farmName: searchRegex },
        { district: searchRegex },
      ];
    }

    const [batches, total] = await Promise.all([
      Batch.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Batch.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      batches,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      total,
      totalPages,
    });
  } catch (error) {
    console.error("Admin get all batches error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch batches",
    });
  }
};
