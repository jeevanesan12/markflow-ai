import { Router } from "express";
import * as publishController from "../controllers/publish.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import { publishNowSchema } from "../validators/publish.validator";

const router = Router();

router.use(authenticate);

router.get("/records", publishController.getRecords);

router.post(
  "/",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(publishNowSchema),
  publishController.publishNow
);

export default router;
