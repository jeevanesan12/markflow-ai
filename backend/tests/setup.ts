process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_only_ephemeral_jwt_secret_key_min_32_chars";

import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../src/config/db";
import { env } from "../src/config/env";
import { clearRateLimitTimers } from "../src/middleware/rateLimit.middleware";
import { stopScheduler } from "../src/services/scheduling/scheduler.service";

beforeAll(async () => {
  await connectDatabase(env.mongoUriTest);
});

beforeEach(() => {
  env.groqApiKey = "";
  env.linkedinClientId = "";
  env.linkedinClientSecret = "";
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
  }
});

afterAll(async () => {
  stopScheduler();
  clearRateLimitTimers();
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDatabase();
});
