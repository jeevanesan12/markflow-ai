import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { AppError } from "../../utils/appError";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

const resolveAesKey = (): Buffer => {
  const configured = env.integrationEncryptionKey;
  if (!configured || configured.length < 16) {
    if (env.nodeEnv === "test") {
      return crypto
        .createHash("sha256")
        .update("test_only_integration_encryption_key_32_bytes")
        .digest();
    }
    throw new AppError(
      "INTEGRATION_ENCRYPTION_KEY environment variable must be configured (>= 16 chars) to encrypt integration credentials",
      500
    );
  }
  return crypto.createHash("sha256").update(configured).digest();
};

export const encryptSecret = (plainText: string): string => {
  if (!plainText) return "";
  const key = resolveAesKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final()
  ]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decryptSecret = (cipherPayload: string): string => {
  if (!cipherPayload) return "";
  const parts = cipherPayload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new AppError("Stored integration credential has invalid format", 500);
  }

  const [, ivHex, tagHex, dataHex] = parts;
  const key = resolveAesKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final()
  ]);
  return decrypted.toString("utf8");
};

export interface OAuthStatePayload {
  workspaceId: string;
  userId: string;
  provider: "LINKEDIN";
  nonce: string;
}

export const signOAuthState = (params: {
  workspaceId: string;
  userId: string;
  provider: "LINKEDIN";
}): string => {
  const payload: OAuthStatePayload = {
    workspaceId: params.workspaceId,
    userId: params.userId,
    provider: params.provider,
    nonce: crypto.randomBytes(16).toString("hex")
  };

  return jwt.sign(payload, env.jwtSecret, { expiresIn: "10m" });
};

export const verifyOAuthState = (stateToken: string): OAuthStatePayload => {
  try {
    const decoded = jwt.verify(stateToken, env.jwtSecret) as OAuthStatePayload;
    if (!decoded.workspaceId || !decoded.userId || decoded.provider !== "LINKEDIN") {
      throw new AppError("Invalid OAuth state claims", 400);
    }
    return decoded;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid or expired OAuth state parameter", 400);
  }
};
