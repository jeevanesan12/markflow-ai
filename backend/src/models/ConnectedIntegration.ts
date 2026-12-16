import mongoose, { Document, Schema, Types } from "mongoose";

export type IntegrationProvider = "LINKEDIN" | "WORDPRESS";
export type IntegrationType = "SOCIAL" | "CMS";
export type ConnectionStatus =
  | "CONNECTED"
  | "DISCONNECTED"
  | "EXPIRED"
  | "ERROR";

export interface IConnectedIntegration extends Document {
  workspaceId: Types.ObjectId;
  connectedBy?: Types.ObjectId;
  provider: IntegrationProvider;
  integrationType: IntegrationType;
  accountName: string;
  externalAccountId?: string;
  siteUrl?: string;
  username?: string;
  encryptedAccessToken?: string;
  encryptedRefreshToken?: string;
  encryptedApplicationPassword?: string;
  tokenExpiresAt?: Date;
  grantedScopes: string[];
  connectionStatus: ConnectionStatus;
  lastValidatedAt?: Date;
  lastError?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const connectedIntegrationSchema = new Schema<IConnectedIntegration>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    connectedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    provider: {
      type: String,
      enum: ["LINKEDIN", "WORDPRESS"],
      required: true
    },
    integrationType: {
      type: String,
      enum: ["SOCIAL", "CMS"],
      required: true
    },
    accountName: {
      type: String,
      required: true,
      trim: true
    },
    externalAccountId: {
      type: String,
      trim: true
    },
    siteUrl: {
      type: String,
      trim: true
    },
    username: {
      type: String,
      trim: true
    },
    encryptedAccessToken: {
      type: String,
      select: false
    },
    encryptedRefreshToken: {
      type: String,
      select: false
    },
    encryptedApplicationPassword: {
      type: String,
      select: false
    },
    tokenExpiresAt: {
      type: Date
    },
    grantedScopes: {
      type: [String],
      default: []
    },
    connectionStatus: {
      type: String,
      enum: ["CONNECTED", "DISCONNECTED", "EXPIRED", "ERROR"],
      default: "CONNECTED"
    },
    lastValidatedAt: {
      type: Date
    },
    lastError: {
      type: String,
      trim: true
    },
    metadata: {
      type: Schema.Types.Mixed
    }
  },
  { timestamps: true }
);

connectedIntegrationSchema.index(
  { workspaceId: 1, provider: 1 },
  { unique: true }
);

export const ConnectedIntegration = mongoose.model<IConnectedIntegration>(
  "ConnectedIntegration",
  connectedIntegrationSchema
);
