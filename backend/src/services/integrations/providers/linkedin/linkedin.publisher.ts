import { ConnectedIntegration } from "../../../../models";
import {
  ConnectionValidationResult,
  IPublisherProvider,
  PublishPayload,
  PublishResult,
  PublishingError,
  PublishingStatusResult
} from "../../../publishing/publishing.interface";
import { decryptSecret, encryptSecret } from "../../token.service";
import {
  fetchLinkedInUserInfo,
  refreshLinkedInAccessToken
} from "./linkedin.auth";
import { createLinkedInPost } from "./linkedin.client";

const formatLinkedInCommentary = (payload: PublishPayload): string => {
  const parts = [payload.body.trim()];
  if (payload.cta && payload.cta.trim() && !payload.body.includes(payload.cta.trim())) {
    parts.push(payload.cta.trim());
  }
  if (payload.hashtags && payload.hashtags.length > 0) {
    const missingTags = payload.hashtags.filter(
      (tag) => !payload.body.toLowerCase().includes(tag.toLowerCase())
    );
    if (missingTags.length > 0) {
      parts.push(missingTags.join(" "));
    }
  }
  return parts.join("\n\n");
};

export class LinkedInPublisher implements IPublisherProvider {
  public readonly providerName = "linkedin";
  public readonly isSimulated = false;

  private async getValidAccessToken(workspaceId: string) {
    const integration = await ConnectedIntegration.findOne({
      workspaceId,
      provider: "LINKEDIN"
    }).select("+encryptedAccessToken +encryptedRefreshToken");

    if (!integration || integration.connectionStatus === "DISCONNECTED") {
      throw new PublishingError(
        "LinkedIn account is not connected for this workspace",
        false,
        "NOT_CONNECTED"
      );
    }

    if (integration.connectionStatus === "EXPIRED") {
      throw new PublishingError(
        "LinkedIn token is expired or revoked. Please reconnect LinkedIn in Settings.",
        false,
        "TOKEN_EXPIRED"
      );
    }

    if (!integration.encryptedAccessToken || !integration.externalAccountId) {
      throw new PublishingError(
        "LinkedIn credentials are incomplete; please reconnect LinkedIn",
        false,
        "CREDENTIALS_MISSING"
      );
    }

    let accessToken = decryptSecret(integration.encryptedAccessToken);

    if (
      integration.tokenExpiresAt &&
      integration.tokenExpiresAt.getTime() <= Date.now() + 60_000
    ) {
      if (integration.encryptedRefreshToken) {
        try {
          const refreshToken = decryptSecret(integration.encryptedRefreshToken);
          const refreshed = await refreshLinkedInAccessToken(refreshToken);
          accessToken = refreshed.access_token;
          integration.encryptedAccessToken = encryptSecret(refreshed.access_token);
          if (refreshed.refresh_token) {
            integration.encryptedRefreshToken = encryptSecret(
              refreshed.refresh_token
            );
          }
          integration.tokenExpiresAt = new Date(
            Date.now() + refreshed.expires_in * 1000
          );
          integration.connectionStatus = "CONNECTED";
          integration.lastError = undefined;
          await integration.save();
        } catch (err) {
          integration.connectionStatus = "EXPIRED";
          integration.lastError =
            err instanceof Error ? err.message : "Token expired";
          await integration.save();
          throw new PublishingError(
            "LinkedIn access token expired and refresh failed. Please reconnect LinkedIn.",
            false,
            "TOKEN_EXPIRED"
          );
        }
      } else {
        integration.connectionStatus = "EXPIRED";
        integration.lastError = "Access token expired";
        await integration.save();
        throw new PublishingError(
          "LinkedIn access token expired. Please reconnect LinkedIn in Settings.",
          false,
          "TOKEN_EXPIRED"
        );
      }
    }

    return { integration, accessToken };
  }

  public async publish(payload: PublishPayload): Promise<PublishResult> {
    const { integration, accessToken } = await this.getValidAccessToken(
      payload.workspaceId
    );

    if (
      integration.grantedScopes.length > 0 &&
      !integration.grantedScopes.includes("w_member_social")
    ) {
      throw new PublishingError(
        "Connected LinkedIn account does not include required w_member_social publishing permission",
        false,
        "PERMISSION_DENIED"
      );
    }

    try {
      const commentary = formatLinkedInCommentary(payload);
      const posted = await createLinkedInPost({
        accessToken,
        memberSub: integration.externalAccountId!,
        commentary,
        imageUrl: payload.imageUrl
      });

      integration.lastValidatedAt = new Date();
      integration.lastError = undefined;
      await integration.save();

      return {
        externalPostId: posted.externalPostId,
        externalPostUrl: posted.externalPostUrl,
        externalAccountId: integration.externalAccountId,
        providerName: this.providerName,
        isSimulated: false,
        publishedAt: posted.publishedAt,
        status: "PUBLISHED",
        message: "Published directly to LinkedIn via REST Posts API"
      };
    } catch (error) {
      if (
        error instanceof PublishingError &&
        (error.code === "TOKEN_EXPIRED" || error.code === "PERMISSION_DENIED")
      ) {
        integration.connectionStatus =
          error.code === "TOKEN_EXPIRED" ? "EXPIRED" : "ERROR";
        integration.lastError = error.message;
        await integration.save();
      }
      throw error;
    }
  }

  public async validateConnection(
    workspaceId: string
  ): Promise<ConnectionValidationResult> {
    try {
      const { integration, accessToken } = await this.getValidAccessToken(
        workspaceId
      );
      const profile = await fetchLinkedInUserInfo(accessToken);
      integration.accountName =
        profile.name || integration.accountName || "LinkedIn Member";
      integration.lastValidatedAt = new Date();
      integration.connectionStatus = "CONNECTED";
      integration.lastError = undefined;
      await integration.save();

      return {
        connected: true,
        providerName: this.providerName,
        isSimulated: false,
        details: `Connected as ${integration.accountName}`
      };
    } catch (error) {
      return {
        connected: false,
        providerName: this.providerName,
        isSimulated: false,
        details:
          error instanceof Error
            ? error.message
            : "LinkedIn connection validation failed"
      };
    }
  }

  public async getPublishingStatus(
    externalPostId: string
  ): Promise<PublishingStatusResult> {
    return {
      externalPostId,
      providerName: this.providerName,
      isSimulated: false,
      status: externalPostId ? "PUBLISHED" : "UNKNOWN"
    };
  }
}
