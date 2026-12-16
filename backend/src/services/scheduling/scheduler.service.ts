import cron, { ScheduledTask } from "node-cron";
import { processDueJobs } from "./publishing-queue.service";

let cronTask: ScheduledTask | null = null;
let isTickRunning = false;
let lastRunAt: Date | null = null;

export const triggerSchedulerRunNow = async () => {
  if (isTickRunning) {
    return { skipped: true, reason: "Previous scheduler tick still running" };
  }
  isTickRunning = true;
  try {
    const summary = await processDueJobs("node-cron-worker");
    lastRunAt = new Date();
    return { skipped: false, summary, lastRunAt };
  } finally {
    isTickRunning = false;
  }
};

export const startScheduler = (): void => {
  if (cronTask) {
    return;
  }

  // Run every 30 seconds against MongoDB ScheduledPost jobs
  cronTask = cron.schedule("*/30 * * * * *", () => {
    void triggerSchedulerRunNow().catch((error) => {
      console.error("[Scheduler Error]", error);
    });
  });

  console.log("[Scheduler] node-cron job processor initialized (every 30s)");
};

export const stopScheduler = (): void => {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
    console.log("[Scheduler] node-cron job processor stopped");
  }
};

export const getSchedulerState = () => ({
  active: Boolean(cronTask),
  isTickRunning,
  lastRunAt
});
