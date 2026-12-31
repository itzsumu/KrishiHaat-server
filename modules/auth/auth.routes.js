import express from "express";
import verifyAuth from "../../middleware/verifyAuth.js";
import verifyRole from "../../middleware/verifyRole.js";
import verifyOperator from "../../middleware/verifyOperator.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

const router = express.Router();

export const createAuthRoutes = (auth) => {
  const authenticate = verifyAuth(auth);

  // Logged-in user profile
  router.get("/me", authenticate, (req, res) => {
    res.status(200).json({
      success: true,
      message: "User authenticated successfully",
      user: req.user,
    });
  });

  // User-only route
  router.get("/user", authenticate, verifyRole("user"), (req, res) => {
    res.json({ success: true, message: "User access granted" });
  });

  // Verified operator-only route
  router.get("/operator", authenticate, verifyOperator, (req, res) => {
    res.json({ success: true, message: "Verified operator access granted" });
  });

  // Admin-only route
  router.get("/admin", authenticate, verifyAdmin, (req, res) => {
    res.json({ success: true, message: "Admin access granted" });
  });

  return router;
};