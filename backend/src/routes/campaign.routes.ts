import { Router } from "express";
import * as campaignController from "../controllers/campaign.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  campaignIdParamSchema,
  createCampaignSchema,
  updateCampaignSchema
} from "../validators/campaign.validator";

const router = Router();

router.use(authenticate);

router.get("/", campaignController.listCampaigns);

router.get(
  "/:id",
  validateRequest(campaignIdParamSchema),
  campaignController.getCampaign
);

router.post(
  "/",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(createCampaignSchema),
  campaignController.createCampaign
);

router.put(
  "/:id",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(updateCampaignSchema),
  campaignController.updateCampaign
);

router.delete(
  "/:id",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(campaignIdParamSchema),
  campaignController.deleteCampaign
);

export default router;
