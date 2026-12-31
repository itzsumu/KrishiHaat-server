
import express from "express";

import {
  initiatePayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  getMyPayments,
  getOperatorPayments,
  getAllPayments,
} from "./payment.controller.js";

import verifyAuth from "../../middleware/verifyAuth.js";
import verifyRole from "../../middleware/verifyRole.js";
import verifyOperator from "../../middleware/verifyOperator.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

const createPaymentRoutes = (auth) => {
  const router = express.Router();
  const authenticate = verifyAuth(auth);

  // Buyer routes
  router.post(
    "/initiate",
    authenticate,
    verifyRole("user"),
    initiatePayment
  );

  router.get(
    "/my-payments",
    authenticate,
    verifyRole("user"),
    getMyPayments
  );

  // Operator routes
  router.get(
    "/operator-payments",
    authenticate,
    verifyOperator,
    getOperatorPayments
  );

  // Admin routes
  router.get(
    "/admin-payments",
    authenticate,
    verifyAdmin,
    getAllPayments
  );

  // SSLCommerz callbacks
  router.post("/success", paymentSuccess);
  router.post("/fail", paymentFail);
  router.post("/cancel", paymentCancel);

  return router;
};

export default createPaymentRoutes;
