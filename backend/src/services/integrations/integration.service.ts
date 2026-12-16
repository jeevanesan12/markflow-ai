import {
  ConnectedIntegration,
  IConnectedIntegration,
  IntegrationProvider
} from "../../models";
import { AppError } from "../../utils/appError";
import {
  buildLinkedInAuthorizationUrl,
  exchangeLinkedInCodeForToken,
  fetchLinkedInUserInfo
} from "./providers/linkedin/linkedin.auth";
import { LinkedInPublisher } from "./providers/linkedin/linkedin.publisher";
import {
  normalizeAndValidateWpSiteUrl,
  testWordPressConnection
} from "./providers/wordpress/wordpress.client";
import { WordPressPublisher } from "./providers/wordpress/wordpress.publisher";
import { WordPressConnectionInput } from "./providers/wordpress/wordpress.types";
import { encryptSecret, verifyOAuthState } from "./token.service";

export interface SanitizedIntegration {
  id: string;
  workspaceId: string;
  provider: IntegrationProvider;
  integrationType: "SOCIAL" | "CMS";
  accountName: string;
  externalAccountId?: string;
  siteUrl?: string;
  username?: string;
  grantedScopes: string[];
  connectionStatus: string;
  tokenExpiresAt?: Date;
  lastValidatedAt?: Date;
  lastError?: string;
  metadata?: Record<string, unknown>;
  updatedAt: Date;
}

export const sanitizeIntegration = (
  doc: IConnectedIntegration
): SanitizedIntegration => ({
  id: doc._id.toString(),
  workspaceId: doc.workspaceId.toString(),
  provider: doc.provider,
  integrationType: doc.integrationType,
  accountName: doc.accountName,
  externalAccountId: doc.externalAccountId,
  siteUrl: doc.siteUrl,
  username: doc.username,
  grantedScopes: doc.grantedScopes || [],
  connectionStatus: doc.connectionStatus,
  tokenExpiresAt: doc.tokenExpiresAt,
  lastValidatedAt: doc.lastValidatedAt,
  lastError: doc.lastError,
  metadata: doc.metadata,
  updatedAt: doc.updatedAt
});

export const listWorkspaceIntegrations = async (
  workspaceId: string
): Promise<SanitizedIntegration[]> => {
  const docs = await ConnectedIntegration.find({ workspaceId }).sort({
    provider: 1
  });
  return docs.map(sanitizeIntegration);
};

export const getConnectedProviderForPublish = async (
  workspaceId: string,
  provider: IntegrationProvider
): Promise<IConnectedIntegration> => {
  const doc = await ConnectedIntegration.findOne({ workspaceId, provider });
  if (!doc || doc.connectionStatus === "DISCONNECTED") {
    throw new AppError(
      `${provider === "LINKEDIN" ? "LinkedIn" : "WordPress"} is not connected for this workspace. Connect it in Settings first.`,
      400
    );
  }
  if (doc.connectionStatus === "EXPIRED") {
    throw new AppError(
      `${provider === "LINKEDIN" ? "LinkedIn" : "WordPress"} connection has expired. Reconnect it in Settings.`,
      400
    );
  }
  return doc;
};

export const initiateLinkedInConnect = (
  workspaceId: string,
  userId: string
) => {
  return buildLinkedInAuthorizationUrl({ workspaceId, userId });
};

export const completeLinkedInCallback = async (params: {
  code?: string;
  state?: string;
  error?: string;
  errorDescription?: string;
}): Promise<{
  success: boolean;
  integration?: SanitizedIntegration;
  errorMessage?: string;
}> => {
  if (params.error) {
    return {
      success: false,
      errorMessage:
        params.errorDescription ||
        `LinkedIn authorization failed: ${params.error}`
    };
  }

  if (!params.code || !params.state) {
    throw new AppError(
      "Missing required LinkedIn OAuth code or state parameter",
      400
    );
  }

  const stateClaims = verifyOAuthState(params.state);
  const tokenData = await exchangeLinkedInCodeForToken(params.code);
  const profile = await fetchLinkedInUserInfo(tokenData.access_token);

  const scopes = (tokenData.scope || "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const expiresAt = new Date(
    Date.now() + (tokenData.expires_in || 5184000) * 1000
  );

  const updated = await ConnectedIntegration.findOneAndUpdate(
    { workspaceId: stateClaims.workspaceId, provider: "LINKEDIN" },
    {
      $set: {
        connectedBy: stateClaims.userId,
        provider: "LINKEDIN",
        integrationType: "SOCIAL",
        accountName: profile.name || profile.email || "LinkedIn Member",
        externalAccountId: profile.sub,
        encryptedAccessToken: encryptSecret(tokenData.access_token),
        encryptedRefreshToken: tokenData.refresh_token
          ? encryptSecret(tokenData.refresh_token)
          : undefined,
        tokenExpiresAt: expiresAt,
        grantedScopes: scopes,
        connectionStatus: "CONNECTED",
        lastValidatedAt: new Date(),
        lastError: undefined,
        metadata: {
          email: profile.email,
          picture: profile.picture
        }
      }
    },
    { upsert: true, new: true }
  );

  return {
    success: true,
    integration: sanitizeIntegration(updated)
  };
};

export const testLinkedInIntegration = async (workspaceId: string) => {
  const publisher = new LinkedInPublisher();
  const result = await publisher.validateConnection(workspaceId);
  const doc = await ConnectedIntegration.findOne({
    workspaceId,
    provider: "LINKEDIN"
  });
  return {
    validation: result,
    integration: doc ? sanitizeIntegration(doc) : null
  };
};

export const testWordPressInput = async (input: WordPressConnectionInput) => {
  return testWordPressConnection(input);
};

export const connectWordPressIntegration = async (
  workspaceId: string,
  userId: string,
  input: WordPressConnectionInput
): Promise<{
  integration: SanitizedIntegration;
  siteInfo: Awaited<ReturnType<typeof testWordPressConnection>>;
}> => {
  const normalizedUrl = normalizeAndValidateWpSiteUrl(input.siteUrl);
  const siteInfo = await testWordPressConnection({
    ...input,
    siteUrl: normalizedUrl
  });

  const saved = await ConnectedIntegration.findOneAndUpdate(
    { workspaceId, provider: "WORDPRESS" },
    {
      $set: {
        connectedBy: userId,
        provider: "WORDPRESS",
        integrationType: "CMS",
        accountName: siteInfo.siteName,
        externalAccountId: String(siteInfo.authenticatedUser.id),
        siteUrl: normalizedUrl,
        username: input.username.trim(),
        encryptedApplicationPassword: encryptSecret(
          input.applicationPassword.trim()
        ),
        grantedScopes: ["wp/v2/posts"],
        connectionStatus: "CONNECTED",
        lastValidatedAt: new Date(),
        lastError: undefined,
        metadata: {
          siteDescription: siteInfo.siteDescription,
          authenticatedUserName: siteInfo.authenticatedUser.name,
          authenticatedUserSlug: siteInfo.authenticatedUser.slug
        }
      }
    },
    { upsert: true, new: true }
  );

  return {
    integration: sanitizeIntegration(saved),
    siteInfo
  };
};

export const testSavedWordPressIntegration = async (workspaceId: string) => {
  const publisher = new WordPressPublisher();
  const result = await publisher.validateConnection(workspaceId);
  const doc = await ConnectedIntegration.findOne({
    workspaceId,
    provider: "WORDPRESS"
  });
  return {
    validation: result,
    integration: doc ? sanitizeIntegration(doc) : null
  };
};

export const disconnectWorkspaceIntegration = async (
  workspaceId: string,
  provider: IntegrationProvider
): Promise<SanitizedIntegration> => {
  const updated = await ConnectedIntegration.findOneAndUpdate(
    { workspaceId, provider },
    {
      $set: {
        connectionStatus: "DISCONNECTED",
        lastError: undefined
      },
      $unset: {
        encryptedAccessToken: 1,
        encryptedRefreshToken: 1,
        encryptedApplicationPassword: 1,
        tokenExpiresAt: 1
      }
    },
    { new: true }
  );

  if (!updated) {
    throw new AppError(
      `${provider} integration is not configured in this workspace`,
      404
    );
  }

  return sanitizeIntegration(updated);
};
