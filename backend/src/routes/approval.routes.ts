import { Router } from "express";
import * as approvalController from "../controllers/approval.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  approvalIdParamSchema,
  approveActionSchema,
  rejectActionSchema,
  requestRevisionSchema,
  resubmitSchema,
  submitApprovalSchema
} from "../validators/approval.validator";

const router = Router();

router.use(authenticate);

router.post(
  "/submit/:contentId",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(submitApprovalSchema),
  approvalController.submit
);

router.get("/pending", approvalController.getPending);

router.get("/history", approvalController.getHistory);

router.get(
  "/:approvalId",
  validateRequest(approvalIdParamSchema),
  approvalController.getById
);

router.post(
  "/:approvalId/approve",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(approveActionSchema),
  approvalController.approve
);

router.post(
  "/:approvalId/reject",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(rejectActionSchema),
  approvalController.reject
);

router.post(
  "/:approvalId/request-revision",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(requestRevisionSchema),
  approvalController.requestRevision
);

router.post(
  "/:approvalId/resubmit",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(resubmitSchema),
  approvalController.resubmit
);

export default router;
