import app from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { env } from "./config/env";
import { startScheduler, stopScheduler } from "./services/scheduling/scheduler.service";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    console.log("[Database] Connected to MongoDB");

    startScheduler();

    const server = app.listen(env.port, () => {
      console.log(
        `[Server] MARKFLOW AI backend listening on port ${env.port} (${env.nodeEnv})`
      );
    });

    const shutdown = async (signal: string) => {
      console.log(`[Server] ${signal} received. Closing server gracefully...`);
      stopScheduler();
      server.close(async () => {
        await disconnectDatabase();
        console.log("[Server] Shutdown complete");
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("[Startup Error] Failed to initialize backend:", error);
    process.exit(1);
  }
};

void startServer();
