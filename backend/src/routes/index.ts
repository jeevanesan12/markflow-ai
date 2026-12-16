import { Router } from "express";
import aiRoutes from "./ai.routes";
import analyticsRoutes from "./analytics.routes";
import approvalRoutes from "./approval.routes";
import authRoutes from "./auth.routes";
import brandRoutes from "./brand.routes";
import calendarRoutes from "./calendar.routes";
import campaignRoutes from "./campaign.routes";
import contentRoutes from "./content.routes";
import healthRoutes from "./health.routes";
import integrationRoutes from "./integration.routes";
import notificationRoutes from "./notification.routes";
import publishRoutes from "./publish.routes";
import reportRoutes from "./report.routes";
import scheduleRoutes from "./schedule.routes";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/brands", brandRoutes);
router.use("/campaigns", campaignRoutes);
router.use("/content", contentRoutes);
router.use("/ai", aiRoutes);
router.use("/approvals", approvalRoutes);
router.use("/schedule", scheduleRoutes);
router.use("/calendar", calendarRoutes);
router.use("/notifications", notificationRoutes);
router.use("/integrations", integrationRoutes);
router.use("/publish", publishRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/reports", reportRoutes);

export default router;
