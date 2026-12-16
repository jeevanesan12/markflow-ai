export type PublishTargetProvider = "LINKEDIN" | "WORDPRESS" | "MOCK";

export interface PublishPayload {
  workspaceId: string;
  contentId: string;
  scheduledPostId?: string;
  platform: string;
  targetProvider?: PublishTargetProvider;
  title?: string;
  seoTitle?: string;
  metaDescription?: string;
  introduction?: string;
  body: string;
  conclusion?: string;
  hashtags?: string[];
  tags?: string[];
  keywords?: string[];
  cta?: string;
  imageUrl?: string;
  publishAsDraft?: boolean;
  idempotencyKey: string;
}

export interface PublishResult {
  externalPostId: string;
  externalPostUrl?: string;
  externalAccountId?: string;
  providerName: string;
  isSimulated: boolean;
  publishedAt: Date;
  status: "PUBLISHED";
  message: string;
}

export interface ConnectionValidationResult {
  connected: boolean;
  providerName: string;
  isSimulated: boolean;
  details: string;
}

export interface PublishingStatusResult {
  externalPostId: string;
  providerName: string;
  isSimulated: boolean;
  status: "PUBLISHED" | "FAILED" | "UNKNOWN";
}

export class PublishingError extends Error {
  public readonly isTransient: boolean;
  public readonly code: string;

  constructor(message: string, isTransient: boolean, code = "PUBLISH_ERROR") {
    super(message);
    this.name = "PublishingError";
    this.isTransient = isTransient;
    this.code = code;
  }
}

export interface IPublisherProvider {
  readonly providerName: string;
  readonly isSimulated: boolean;
  publish(payload: PublishPayload): Promise<PublishResult>;
  validateConnection(
    workspaceId: string,
    platform: string
  ): Promise<ConnectionValidationResult>;
  getPublishingStatus(externalPostId: string): Promise<PublishingStatusResult>;
}
