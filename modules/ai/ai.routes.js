
import express from "express";

import verifyAuth from "../../middleware/verifyAuth.js";

import {
  chatWithHarvestAssistant,
  createBatchDescription,
} from "./ai.controller.js";

const createAiRoutes = (auth) => {
  const router = express.Router();

  const authenticate = verifyAuth(auth);

  const verifyBuyer = (req, res, next) => {
    if (req.user?.role !== "user") {
      return res.status(403).json({
        success: false,
        message: "Only buyers can use the Harvest Assistant.",
      });
    }

    next();
  };

  const verifyOperator = (req, res, next) => {
    if (req.user?.role !== "operator") {
      return res.status(403).json({
        success: false,
        message: "Only operators can generate batch descriptions.",
      });
    }

    next();
  };

  router.post(
    "/chat",
    authenticate,
    verifyBuyer,
    chatWithHarvestAssistant
  );

  router.post(
    "/batch-description",
    authenticate,
    verifyOperator,
    createBatchDescription
  );

  return router;
};

export default createAiRoutes;
