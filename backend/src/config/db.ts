import mongoose from "mongoose";
import { env } from "./env";

export const connectDatabase = async (uri?: string): Promise<void> => {
  const connectionUri = uri || env.mongoUri;
  if (mongoose.connection.readyState === 1) {
    return;
  }

  mongoose.set("strictQuery", true);
  await mongoose.connect(connectionUri, {
    serverSelectionTimeoutMS: 5000
  });
};

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export const getDatabaseStatus = (): "connected" | "connecting" | "disconnected" | "disconnecting" => {
  switch (mongoose.connection.readyState) {
    case 1:
      return "connected";
    case 2:
      return "connecting";
    case 3:
      return "disconnecting";
    default:
      return "disconnected";
  }
};
