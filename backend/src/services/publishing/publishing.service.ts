import { LinkedInPublisher } from "../integrations/providers/linkedin/linkedin.publisher";
import { WordPressPublisher } from "../integrations/providers/wordpress/wordpress.publisher";
import { MockPublisherProvider } from "./mock-publisher";
import {
  ConnectionValidationResult,
  IPublisherProvider,
  PublishPayload,
  PublishResult,
  PublishTargetProvider,
  PublishingStatusResult
} from "./publishing.interface";

class PublishingService {
  private overrideProvider: IPublisherProvider | null = null;
  private readonly mockProvider = new MockPublisherProvider();
  private readonly linkedInProvider = new LinkedInPublisher();
  private readonly wordPressProvider = new WordPressPublisher();

  public setProvider(provider: IPublisherProvider): void {
    this.overrideProvider = provider;
  }

  public clearProviderOverride(): void {
    this.overrideProvider = null;
  }

  public getProvider(target?: PublishTargetProvider): IPublisherProvider {
    if (this.overrideProvider) {
      return this.overrideProvider;
    }
    if (target === "LINKEDIN") {
      return this.linkedInProvider;
    }
    if (target === "WORDPRESS") {
      return this.wordPressProvider;
    }
    return this.mockProvider;
  }

  public async publish(payload: PublishPayload): Promise<PublishResult> {
    const provider = this.getProvider(payload.targetProvider);
    return provider.publish(payload);
  }

  public async validateConnection(
    workspaceId: string,
    platform: string,
    target?: PublishTargetProvider
  ): Promise<ConnectionValidationResult> {
    const provider = this.getProvider(target);
    return provider.validateConnection(workspaceId, platform);
  }

  public async getPublishingStatus(
    externalPostId: string,
    target?: PublishTargetProvider
  ): Promise<PublishingStatusResult> {
    const provider = this.getProvider(target);
    return provider.getPublishingStatus(externalPostId);
  }
}

export const publishingService = new PublishingService();
