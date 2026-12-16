import { Router } from "express";
import * as brandController from "../controllers/brand.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import {
  brandIdParamSchema,
  createBrandSchema,
  updateBrandSchema
} from "../validators/brand.validator";

const router = Router();

router.use(authenticate);

router.get("/", brandController.listBrands);

router.get(
  "/:id",
  validateRequest(brandIdParamSchema),
  brandController.getBrand
);

router.post(
  "/",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(createBrandSchema),
  brandController.createBrand
);

router.put(
  "/:id",
  authorizeRoles(
    USER_ROLES.ADMIN,
    USER_ROLES.MARKETING_MANAGER,
    USER_ROLES.CONTENT_CREATOR
  ),
  validateRequest(updateBrandSchema),
  brandController.updateBrand
);

router.delete(
  "/:id",
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER),
  validateRequest(brandIdParamSchema),
  brandController.deleteBrand
);

export default router;
