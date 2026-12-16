import { Router } from "express";
import * as analyticsController from "../controllers/analytics.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { USER_ROLES } from "../types/auth.types";

const router = Router();

router.use(authenticate);

router.get("/overview", analyticsController.getOverview);
router.get("/intelligence", analyticsController.getIntelligence);
router.post(
  "/sync-external",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  analyticsController.syncExternal
);

export default router;
