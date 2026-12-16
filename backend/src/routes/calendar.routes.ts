import { Router } from "express";
import { getCalendar } from "../controllers/schedule.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/", getCalendar);

export default router;
