import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export interface PlatformLimits {
  LINKEDIN: number;
  INSTAGRAM: number;
  FACEBOOK: number;
  TWITTER: number;
  PROMO: number;
}

interface EnvConfig {
  nodeEnv: string;
  port: number;
  clientUrl: string;
  frontendUrl: string;
  backendUrl: string;
  mongoUri: string;
  mongoUriTest: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptSaltRounds: number;
  groqApiKey: string;
  groqModel: string;
  aiFallbackMode: boolean;
  aiRequestTimeoutMs: number;
  platformCharLimits: PlatformLimits;
  integrationEncryptionKey: string;
  linkedinClientId: string;
  linkedinClientSecret: string;
  linkedinRedirectUri: string;
  linkedinApiVersion: string;
  linkedinScopes: string;
  allowInsecureWpHttp: boolean;
  aiCostPer1kInputTokens: number | null;
  aiCostPer1kOutputTokens: number | null;
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    if (process.env.NODE_ENV === "test") {
      return "test_only_ephemeral_jwt_secret_key_min_32_chars";
    }
    throw new Error(
      "FATAL: JWT_SECRET environment variable must be defined and at least 16 characters long."
    );
  }
  return secret;
};

const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").trim();
const backendUrl = (
  process.env.BACKEND_URL || `http://localhost:${Number(process.env.PORT) || 5000}`
).trim();

export const env: EnvConfig = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientUrl,
  frontendUrl: (process.env.FRONTEND_URL || clientUrl).trim(),
  backendUrl,
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/markflow_ai",
  mongoUriTest:
    process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/markflow_ai_test",
  jwtSecret: getJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
  groqApiKey: (process.env.GROQ_API_KEY || "").trim(),
  groqModel: (process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim(),
  aiFallbackMode: process.env.AI_FALLBACK_MODE !== "false",
  aiRequestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS) || 15000,
  platformCharLimits: {
    LINKEDIN: Number(process.env.LINKEDIN_CHAR_LIMIT) || 3000,
    INSTAGRAM: Number(process.env.INSTAGRAM_CHAR_LIMIT) || 2200,
    FACEBOOK: Number(process.env.FACEBOOK_CHAR_LIMIT) || 5000,
    TWITTER: Number(process.env.TWITTER_CHAR_LIMIT) || 280,
    PROMO: Number(process.env.PROMO_CHAR_LIMIT) || 500
  },
  integrationEncryptionKey: (process.env.INTEGRATION_ENCRYPTION_KEY || "").trim(),
  linkedinClientId: (process.env.LINKEDIN_CLIENT_ID || "").trim(),
  linkedinClientSecret: (process.env.LINKEDIN_CLIENT_SECRET || "").trim(),
  linkedinRedirectUri: (
    process.env.LINKEDIN_REDIRECT_URI ||
    `${backendUrl}/api/integrations/linkedin/callback`
  ).trim(),
  linkedinApiVersion: (process.env.LINKEDIN_API_VERSION || "202601").trim(),
  linkedinScopes: (
    process.env.LINKEDIN_SCOPES || "openid profile w_member_social"
  ).trim(),
  allowInsecureWpHttp: process.env.ALLOW_INSECURE_WP_HTTP === "true",
  aiCostPer1kInputTokens: process.env.AI_COST_PER_1K_INPUT_TOKENS
    ? Number(process.env.AI_COST_PER_1K_INPUT_TOKENS)
    : null,
  aiCostPer1kOutputTokens: process.env.AI_COST_PER_1K_OUTPUT_TOKENS
    ? Number(process.env.AI_COST_PER_1K_OUTPUT_TOKENS)
    : null
};
