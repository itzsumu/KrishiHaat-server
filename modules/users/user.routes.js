import express from "express";

import {
  getMyProfile,
  getAllUsers,
  updateOperatorVerification,
} from "./user.controller.js";

import verifyAuth from "../../middleware/verifyAuth.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

const createUserRoutes = (auth) => {
  const router = express.Router();
  const authenticate = verifyAuth(auth);

  // All authenticated users: Get their own profile
  router.get("/profile", authenticate, getMyProfile);

  // Admin: Get all registered users
  router.get("/admin/all", authenticate, verifyAdmin, getAllUsers);

  // Admin: Verify or unverify an operator
  router.patch(
    "/admin/:id/verification",
    authenticate,
    verifyAdmin,
    updateOperatorVerification
  );

  return router;
};

export default createUserRoutes;