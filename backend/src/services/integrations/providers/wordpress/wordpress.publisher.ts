import { ConnectedIntegration } from "../../../../models";
import {
  ConnectionValidationResult,
  IPublisherProvider,
  PublishPayload,
  PublishResult,
  PublishingError,
  PublishingStatusResult
} from "../../../publishing/publishing.interface";
import { decryptSecret } from "../../token.service";
import {
  createWordPressPost,
  testWordPressConnection
} from "./wordpress.client";

const slugifyTitle = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const markdownToSimpleHtml = (payload: PublishPayload): string => {
  const sections = [
    payload.introduction?.trim(),
    payload.body.trim(),
    payload.conclusion?.trim(),
    payload.cta?.trim() ? `**${payload.cta.trim()}**` : undefined
  ].filter(Boolean) as string[];

  const escapeHtml = (text: string) =>
    text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const htmlBlocks = sections
    .join("\n\n")
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (trimmed.startsWith("### ")) {
        return `<h3>${escapeHtml(trimmed.slice(4))}</h3>`;
      }
      if (trimmed.startsWith("## ")) {
        return `<h2>${escapeHtml(trimmed.slice(3))}</h2>`;
      }
      if (trimmed.startsWith("# ")) {
        return `<h1>${escapeHtml(trimmed.slice(2))}</h1>`;
      }
      return `<p>${escapeHtml(trimmed).replace(/\n/g, "<br/>")}</p>`;
    });

  if (payload.imageUrl && payload.imageUrl.trim()) {
    htmlBlocks.unshift(
      `<figure><img src="${escapeHtml(payload.imageUrl.trim())}" alt="${escapeHtml(payload.title || "Article image")}" /></figure>`
    );
  }

  return htmlBlocks.join("\n");
};

export class WordPressPublisher implements IPublisherProvider {
  public readonly providerName = "wordpress";
  public readonly isSimulated = false;

  private async getCredentials(workspaceId: string) {
    const integration = await ConnectedIntegration.findOne({
      workspaceId,
      provider: "WORDPRESS"
    }).select("+encryptedApplicationPassword");

    if (!integration || integration.connectionStatus === "DISCONNECTED") {
      throw new PublishingError(
        "WordPress integration is not connected for this workspace",
        false,
        "NOT_CONNECTED"
      );
    }

    if (
      !integration.siteUrl ||
      !integration.username ||
      !integration.encryptedApplicationPassword
    ) {
      throw new PublishingError(
        "WordPress credentials are incomplete; please reconfigure in Settings",
        false,
        "CREDENTIALS_MISSING"
      );
    }

    return {
      integration,
      siteUrl: integration.siteUrl,
      username: integration.username,
      applicationPassword: decryptSecret(
        integration.encryptedApplicationPassword
      )
    };
  }

  public async publish(payload: PublishPayload): Promise<PublishResult> {
    const { integration, siteUrl, username, applicationPassword } =
      await this.getCredentials(payload.workspaceId);

    const wpTitle = payload.seoTitle || payload.title || "MARKFLOW AI Article";
    const wpStatus = payload.publishAsDraft ? "draft" : "publish";

    try {
      const result = await createWordPressPost({
        siteUrl,
        username,
        applicationPassword,
        title: wpTitle,
        contentHtml: markdownToSimpleHtml(payload),
        excerpt: payload.metaDescription || undefined,
        slug: slugifyTitle(wpTitle) || undefined,
        status: wpStatus,
        tags: payload.tags || payload.keywords || payload.hashtags
      });

      integration.lastValidatedAt = new Date();
      integration.connectionStatus = "CONNECTED";
      integration.lastError = undefined;
      await integration.save();

      return {
        externalPostId: result.externalPostId,
        externalPostUrl: result.externalPostUrl,
        externalAccountId: integration.externalAccountId,
        providerName: this.providerName,
        isSimulated: false,
        publishedAt: result.publishedAt,
        status: "PUBLISHED",
        message:
          wpStatus === "draft"
            ? "Created draft post on WordPress via REST API"
            : "Published directly to WordPress via REST API"
      };
    } catch (error) {
      if (
        error instanceof PublishingError &&
        (error.code === "WORDPRESS_AUTH_FAILED" ||
          error.code === "WORDPRESS_REST_DISABLED")
      ) {
        integration.connectionStatus = "ERROR";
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
      const { integration, siteUrl, username, applicationPassword } =
        await this.getCredentials(workspaceId);
      const info = await testWordPressConnection({
        siteUrl,
        username,
        applicationPassword
      });

      integration.accountName = info.siteName;
      integration.lastValidatedAt = new Date();
      integration.connectionStatus = "CONNECTED";
      integration.lastError = undefined;
      await integration.save();

      return {
        connected: true,
        providerName: this.providerName,
        isSimulated: false,
        details: `Connected to ${info.siteName} as ${info.authenticatedUser.name}`
      };
    } catch (error) {
      return {
        connected: false,
        providerName: this.providerName,
        isSimulated: false,
        details:
          error instanceof Error
            ? error.message
            : "WordPress connection validation failed"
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
