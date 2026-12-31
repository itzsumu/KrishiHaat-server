
import express from "express";

import {
  createCrop,
  getActiveCrops,
  getAllCrops,
  getCropById,
  updateCrop,
  deleteCrop,
} from "./crop.controller.js";

import verifyAuth from "../../middleware/verifyAuth.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

const createCropRoutes = (auth) => {
  const router = express.Router();
  const authenticate = verifyAuth(auth);

  // Admin: Get all crops (including inactive)
  router.get("/admin/all", authenticate, verifyAdmin, getAllCrops);

  // Public: Get all active crops
  router.get("/", getActiveCrops);

  // Public: Get single crop
  router.get("/:id", getCropById);

  // Admin: Create crop
  router.post("/", authenticate, verifyAdmin, createCrop);

  // Admin: Update crop
  router.patch("/:id", authenticate, verifyAdmin, updateCrop);

  // Admin: Delete crop
  router.delete("/:id", authenticate, verifyAdmin, deleteCrop);

  return router;
};

export default createCropRoutes;
