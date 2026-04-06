import express from "express";
import {
  getSummary,
  getCategorySummary,
  getMonthlyTrends,
  getRecentTransactions,
} from "../controllers/dashboardController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get(
  "/summary",
  authMiddleware,
  authorizeRoles("admin", "analyst", "viewer"),
  getSummary,
);

router.get(
  "/category-summary",
  authMiddleware,
  authorizeRoles("admin", "analyst"),
  getCategorySummary,
);

router.get(
  "/monthly-trends",
  authMiddleware,
  authorizeRoles("admin", "analyst"),
  getMonthlyTrends,
);

router.get(
  "/recent-transactions",
  authMiddleware,
  authorizeRoles("admin", "analyst", "viewer"),
  getRecentTransactions,
);

export default router;
