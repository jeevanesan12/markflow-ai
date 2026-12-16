import { Router } from "express";
import * as analyticsController from "../controllers/analytics.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  reportIdParamSchema,
  weeklyReportGenerateSchema
} from "../validators/analytics.validator";

const router = Router();

router.use(authenticate);

router.get("/weekly", analyticsController.listWeeklyReports);

router.get(
  "/weekly/:id",
  validateRequest(reportIdParamSchema),
  analyticsController.getWeeklyReport
);

router.post(
  "/weekly",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(weeklyReportGenerateSchema),
  analyticsController.generateWeeklyReport
);

export default router;
