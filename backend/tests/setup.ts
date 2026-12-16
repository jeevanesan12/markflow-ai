process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_only_ephemeral_jwt_secret_key_min_32_chars";

import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../src/config/db";
import { env } from "../src/config/env";

beforeAll(async () => {
  await connectDatabase(env.mongoUriTest);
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
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDatabase();
});
