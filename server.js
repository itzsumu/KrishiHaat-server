import "dotenv/config";

import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import connectDB from "./config/db.js";
import createAuth from "./config/auth.js";

import { createAuthRoutes } from "./modules/auth/auth.routes.js";
import createCropRoutes from "./modules/crops/crop.routes.js";
import createBatchRoutes from "./modules/batches/batch.routes.js";
import createOrderRoutes from "./modules/orders/order.routes.js";
import createPaymentRoutes from "./modules/payments/payment.routes.js";
import createUserRoutes from "./modules/users/user.routes.js";
import createAiRoutes from "./modules/ai/ai.routes.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat API is running!",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const auth = createAuth();

  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use("/api", createAuthRoutes(auth));
  app.use("/api/crops", createCropRoutes(auth));
  app.use("/api/batches", createBatchRoutes(auth));
  app.use("/api/orders", createOrderRoutes(auth));
  app.use("/api/payments", createPaymentRoutes(auth));
  app.use("/api/users", createUserRoutes(auth));
  app.use("/api/ai", createAiRoutes(auth));

  app.listen(PORT, () => {
    console.log(`KrishiHaat Server running on port ${PORT}`);
    console.log("Better Auth initialized successfully");
    console.log("All API routes initialized successfully");
    console.log("AI Assistant routes initialized successfully");
  });
};

startServer();