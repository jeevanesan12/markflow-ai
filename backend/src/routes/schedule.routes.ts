import { Router } from "express";
import * as scheduleController from "../controllers/schedule.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  cancelScheduleSchema,
  createScheduleSchema,
  rescheduleSchema
} from "../validators/schedule.validator";

const router = Router();

router.use(authenticate);

router.get("/", scheduleController.listSchedules);

router.post(
  "/",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(createScheduleSchema),
  scheduleController.createSchedule
);

router.patch(
  "/:id/reschedule",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(rescheduleSchema),
  scheduleController.reschedule
);

router.patch(
  "/:id/cancel",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(cancelScheduleSchema),
  scheduleController.cancelSchedule
);

router.post(
  "/process-due",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  scheduleController.processDue
);

export default router;
