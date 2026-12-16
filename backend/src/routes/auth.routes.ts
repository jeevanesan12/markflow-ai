import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { validateRequest } from "../middleware/validate.middleware";
import { USER_ROLES } from "../types/auth.types";
import { loginSchema, registerSchema } from "../validators/auth.validator";

const router = Router();

router.post(
  "/register",
  validateRequest(registerSchema),
  authController.register
);

router.post("/login", validateRequest(loginSchema), authController.login);

router.post("/logout", authenticate, authController.logout);

router.get("/me", authenticate, authController.getMe);

router.get(
  "/admin-check",
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  authController.adminCheck
);

export default router;
