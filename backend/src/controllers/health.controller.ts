import { Request, Response } from "express";
import { getDatabaseStatus } from "../config/db";
import { env } from "../config/env";
import { sendSuccess } from "../utils/apiResponse";

export const getHealth = (_req: Request, res: Response): Response => {
  const dbStatus = getDatabaseStatus();
  const isHealthy = dbStatus === "connected";

  return sendSuccess(
    res,
    isHealthy ? 200 : 503,
    isHealthy
      ? "MARKFLOW AI API is operational"
      : "MARKFLOW AI API is running with degraded database connectivity",
    {
      status: isHealthy ? "ok" : "degraded",
      api: "available",
      database: dbStatus,
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    }
  );
};
