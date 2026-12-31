
import express from "express";

import {
  createOrder,
  getMyOrders,
  getOperatorOrders,
} from "./order.controller.js";

import verifyAuth from "../../middleware/verifyAuth.js";
import verifyRole from "../../middleware/verifyRole.js";
import verifyOperator from "../../middleware/verifyOperator.js";

const createOrderRoutes = (auth) => {
  const router = express.Router();
  const authenticate = verifyAuth(auth);

  // Buyer: Create pre-order
  router.post(
    "/",
    authenticate,
    verifyRole("user"),
    createOrder
  );

  // Buyer: Get own orders
  router.get(
    "/my-orders",
    authenticate,
    verifyRole("user"),
    getMyOrders
  );

  // Verified Operator: Get orders for own batches
  router.get(
    "/operator-orders",
    authenticate,
    verifyOperator,
    getOperatorOrders
  );

  return router;
};

export default createOrderRoutes;
