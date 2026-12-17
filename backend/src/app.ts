import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import {
  aiRateLimiter,
  apiRateLimiter,
  authRateLimiter
} from "./middleware/rateLimit.middleware";
import apiRoutes from "./routes";

const parseAllowedOrigins = (): string[] => {
  const combined = `${env.clientUrl},${env.frontendUrl}`;
  return Array.from(
    new Set(
      combined
        .split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean)
    )
  );
};

export const createApp = (): express.Application => {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"]
    })
  );

  if (env.nodeEnv === "development") {
    app.use(morgan("dev"));
  }

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.use("/api/auth", authRateLimiter);
  app.use("/api/ai", aiRateLimiter);
  app.use("/api", apiRateLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

const app = createApp();
export default app;
