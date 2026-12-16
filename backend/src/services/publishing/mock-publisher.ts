import {
  ConnectionValidationResult,
  IPublisherProvider,
  PublishPayload,
  PublishResult,
  PublishingError,
  PublishingStatusResult
} from "./publishing.interface";

export class MockPublisherProvider implements IPublisherProvider {
  public readonly providerName = "mock-publisher";
  public readonly isSimulated = true;

  async publish(payload: PublishPayload): Promise<PublishResult> {
    if (!payload.body || payload.body.trim().length === 0) {
      throw new PublishingError(
        "Cannot publish empty content body",
        false,
        "EMPTY_BODY"
      );
    }

    const publishedAt = new Date();
    return {
      externalPostId: `mock_${payload.platform.toLowerCase()}_${payload.idempotencyKey.slice(0, 12)}`,
      providerName: this.providerName,
      isSimulated: true,
      publishedAt,
      status: "PUBLISHED",
      message: `Simulated mock publication completed for ${payload.platform} (no external social API called)`
    };
  }

  async validateConnection(
    _workspaceId: string,
    platform: string
  ): Promise<ConnectionValidationResult> {
    return {
      connected: true,
      providerName: this.providerName,
      isSimulated: true,
      details: `Mock publishing provider ready for ${platform} workflow verification`
    };
  }

  async getPublishingStatus(
    externalPostId: string
  ): Promise<PublishingStatusResult> {
    return {
      externalPostId,
      providerName: this.providerName,
      isSimulated: true,
      status: externalPostId.startsWith("mock_") ? "PUBLISHED" : "UNKNOWN"
    };
  }
}
