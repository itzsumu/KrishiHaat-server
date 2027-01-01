import express from "express";

import verifyAuth from "../../middleware/verifyAuth.js";
import { chatWithHarvestAssistant } from "./ai.controller.js";

const createAiRoutes = (auth) => {
  const router = express.Router();

  const authenticate = verifyAuth(auth);

  // Only authenticated buyers can use the AI Assistant
  const verifyBuyer = (req, res, next) => {
    if (req.user?.role !== "user") {
      return res.status(403).json({
        success: false,
        message: "Only buyers can use the Harvest Assistant.",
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

  return router;
};

export default createAiRoutes;