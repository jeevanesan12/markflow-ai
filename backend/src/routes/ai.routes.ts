import { Router } from "express";
import * as aiController from "../controllers/ai.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  aiBlogGenerateSchema,
  aiCampaignGenerateSchema,
  aiCommentReplySchema,
  aiHashtagsSchema,
  aiLocalizeSchema,
  aiReadabilityAnalyzeSchema,
  aiRepurposeSchema,
  aiSeoAnalyzeSchema,
  aiSocialGenerateSchema
} from "../validators/ai.validator";

const router = Router();

router.use(authenticate);

router.get("/usage", aiController.getAiUsage);

router.use(
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  )
);

router.post(
  "/campaign/generate",
  validateRequest(aiCampaignGenerateSchema),
  aiController.generateCampaign
);

router.post(
  "/social/generate",
  validateRequest(aiSocialGenerateSchema),
  aiController.generateSocial
);

router.post(
  "/blog/generate",
  validateRequest(aiBlogGenerateSchema),
  aiController.generateBlog
);

router.post(
  "/repurpose",
  validateRequest(aiRepurposeSchema),
  aiController.repurposeContent
);

router.post(
  "/hashtags",
  validateRequest(aiHashtagsSchema),
  aiController.generateHashtags
);

router.post(
  "/seo/analyze",
  validateRequest(aiSeoAnalyzeSchema),
  aiController.analyzeSeo
);

router.post(
  "/readability/analyze",
  validateRequest(aiReadabilityAnalyzeSchema),
  aiController.analyzeReadability
);

router.post(
  "/localize",
  validateRequest(aiLocalizeSchema),
  aiController.localizeContent
);

router.post(
  "/comment-reply",
  validateRequest(aiCommentReplySchema),
  aiController.suggestCommentReply
);

export default router;
