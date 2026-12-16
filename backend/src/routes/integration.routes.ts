import { Router } from "express";
import * as integrationController from "../controllers/integration.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  providerParamSchema,
  wordPressCredentialsSchema
} from "../validators/integration.validator";

const router = Router();

// Public OAuth callback endpoint validated cryptographically via signed state JWT
router.get("/linkedin/callback", integrationController.linkedInOAuthCallback);

router.use(authenticate);

router.get("/", integrationController.listIntegrations);

router.get(
  "/linkedin/connect",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  integrationController.startLinkedInOAuth
);

router.post(
  "/linkedin/test",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  integrationController.testLinkedIn
);

router.post(
  "/wordpress/test",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(wordPressCredentialsSchema),
  integrationController.testWordPress
);

router.post(
  "/wordpress/connect",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(wordPressCredentialsSchema),
  integrationController.connectWordPress
);

router.post(
  "/wordpress/test-saved",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  integrationController.testSavedWordPress
);

router.delete(
  "/:provider",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(providerParamSchema),
  integrationController.disconnectIntegration
);

export default router;
