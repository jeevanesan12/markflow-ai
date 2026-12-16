import { Router } from "express";
import * as contentController from "../controllers/content.controller";
import { getContentWorkflow } from "../controllers/schedule.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  contentIdParamSchema,
  createContentSchema,
  updateContentSchema
} from "../validators/content.validator";

const router = Router();

router.use(authenticate);

router.get("/", contentController.listContent);

router.get(
  "/:id/workflow",
  validateRequest(contentIdParamSchema),
  getContentWorkflow
);

router.get(
  "/:id",
  validateRequest(contentIdParamSchema),
  contentController.getContent
);

router.post(
  "/",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(createContentSchema),
  contentController.createContent
);

router.put(
  "/:id",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(updateContentSchema),
  contentController.updateContent
);

router.delete(
  "/:id",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(contentIdParamSchema),
  contentController.deleteContent
);

export default router;
