
import express from "express";

import {
  createBatch,
  getOpenBatches,
  getBatchById,
  getMyBatches,
  updateBatch,
  deleteBatch,
  updateBatchStatus,
  cancelBatch,
} from "./batch.controller.js";

import { getAllBatchesAdmin } from "./batch.admin.controller.js";

import verifyAuth from "../../middleware/verifyAuth.js";
import verifyOperator from "../../middleware/verifyOperator.js";

const createBatchRoutes = (auth) => {
  const router = express.Router();
  const authenticate = verifyAuth(auth);

  // Admin-only middleware
  const verifyAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    next();
  };

  // Admin: Get all batches with pagination and filters
  router.get(
    "/admin/all",
    authenticate,
    verifyAdmin,
    getAllBatchesAdmin
  );

  // Public: Get open batches
  router.get("/", getOpenBatches);

  // Verified operator: Get own batches
  router.get("/my-batches", authenticate, verifyOperator, getMyBatches);

  // Verified operator: Create batch
  router.post("/", authenticate, verifyOperator, createBatch);

  // Public: Get single batch
  router.get("/:id", getBatchById);

  // Verified operator: Update own batch
  router.patch("/:id", authenticate, verifyOperator, updateBatch);

  // Verified operator: Delete own batch
  router.delete("/:id", authenticate, verifyOperator, deleteBatch);

  // Verified operator: Update batch status
  router.patch(
    "/:id/status",
    authenticate,
    verifyOperator,
    updateBatchStatus
  );

  // Verified operator: Cancel batch
  router.patch(
    "/:id/cancel",
    authenticate,
    verifyOperator,
    cancelBatch
  );

  return router;
};

export default createBatchRoutes;
