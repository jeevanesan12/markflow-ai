import { Router } from "express";
import * as notificationController from "../controllers/notification.controller";
import { authenticate } from "../middleware/auth.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { notificationIdParamSchema } from "../validators/notification.validator";

const router = Router();

router.use(authenticate);

router.get("/", notificationController.listNotifications);

router.patch("/read-all", notificationController.markAllRead);

router.patch(
  "/:id/read",
  validateRequest(notificationIdParamSchema),
  notificationController.markRead
);

export default router;
