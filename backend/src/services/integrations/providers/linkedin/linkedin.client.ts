import { env } from "../../../../config/env";
import { PublishingError } from "../../../publishing/publishing.interface";
import { LinkedInPostResult } from "./linkedin.types";

const LINKEDIN_POSTS_URL = "https://api.linkedin.com/rest/posts";
const LINKEDIN_IMAGES_INIT_URL =
  "https://api.linkedin.com/rest/images?action=initializeUpload";

const buildLinkedInHeaders = (accessToken: string): Record<string, string> => ({
  Authorization: `Bearer ${accessToken}`,
  "Content-Type": "application/json",
  "X-Restli-Protocol-Version": "2.0.0",
  "LinkedIn-Version": env.linkedinApiVersion
});

const tryUploadImageAsset = async (
  accessToken: string,
  authorUrn: string,
  imageUrl: string
): Promise<string> => {
  const initRes = await fetch(LINKEDIN_IMAGES_INIT_URL, {
    method: "POST",
    headers: buildLinkedInHeaders(accessToken),
    body: JSON.stringify({
      initializeUploadRequest: { owner: authorUrn }
    })
  });

  if (initRes.status === 403) {
    throw new PublishingError(
      "LinkedIn image upload requires Images API permission; remove imageUrl or publish as text post",
      false,
      "LINKEDIN_IMAGE_PERMISSION_DENIED"
    );
  }

  if (!initRes.ok) {
    throw new PublishingError(
      `LinkedIn image upload initialization failed (HTTP ${initRes.status})`,
      initRes.status >= 500 || initRes.status === 429,
      "LINKEDIN_IMAGE_INIT_FAILED"
    );
  }

  const initPayload = (await initRes.json()) as {
    value?: { uploadUrl?: string; image?: string };
  };
  const uploadUrl = initPayload.value?.uploadUrl;
  const imageUrn = initPayload.value?.image;
  if (!uploadUrl || !imageUrn) {
    throw new PublishingError(
      "LinkedIn did not return uploadUrl for image asset",
      false,
      "LINKEDIN_IMAGE_INVALID_RESPONSE"
    );
  }

  const imgDownload = await fetch(imageUrl);
  if (!imgDownload.ok) {
    throw new PublishingError(
      `Could not download source image (${imgDownload.status}) for LinkedIn upload`,
      false,
      "IMAGE_FETCH_FAILED"
    );
  }

  const buffer = await imgDownload.arrayBuffer();
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": imgDownload.headers.get("content-type") || "image/jpeg"
    },
    body: buffer
  });

  if (!putRes.ok) {
    throw new PublishingError(
      `LinkedIn image binary upload failed (HTTP ${putRes.status})`,
      putRes.status >= 500,
      "LINKEDIN_IMAGE_PUT_FAILED"
    );
  }

  return imageUrn;
};

export const createLinkedInPost = async (params: {
  accessToken: string;
  memberSub: string;
  commentary: string;
  imageUrl?: string;
}): Promise<LinkedInPostResult> => {
  const maxChars = env.platformCharLimits.LINKEDIN;
  if (!params.commentary || params.commentary.trim().length === 0) {
    throw new PublishingError(
      "LinkedIn post commentary cannot be empty",
      false,
      "VALIDATION_ERROR"
    );
  }
  if (params.commentary.length > maxChars) {
    throw new PublishingError(
      `LinkedIn post exceeds ${maxChars} character limit (${params.commentary.length})`,
      false,
      "CHAR_LIMIT_EXCEEDED"
    );
  }

  const authorUrn = params.memberSub.startsWith("urn:li:")
    ? params.memberSub
    : `urn:li:person:${params.memberSub}`;

  const body: Record<string, unknown> = {
    author: authorUrn,
    commentary: params.commentary,
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: []
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false
  };

  if (params.imageUrl && params.imageUrl.trim()) {
    const imageUrn = await tryUploadImageAsset(
      params.accessToken,
      authorUrn,
      params.imageUrl.trim()
    );
    body.content = {
      media: {
        id: imageUrn
      }
    };
  }

  const response = await fetch(LINKEDIN_POSTS_URL, {
    method: "POST",
    headers: buildLinkedInHeaders(params.accessToken),
    body: JSON.stringify(body)
  });

  if (response.status === 401) {
    throw new PublishingError(
      "LinkedIn access token expired or was revoked. Please reconnect LinkedIn in Settings.",
      false,
      "TOKEN_EXPIRED"
    );
  }

  if (response.status === 403) {
    throw new PublishingError(
      "LinkedIn publishing permission (w_member_social) is not granted for this account.",
      false,
      "PERMISSION_DENIED"
    );
  }

  if (response.status === 429) {
    throw new PublishingError(
      "LinkedIn API rate limit reached; scheduled for retry.",
      true,
      "RATE_LIMIT"
    );
  }

  if (!response.ok) {
    const isTransient = response.status >= 500;
    throw new PublishingError(
      `LinkedIn API rejected post publication (HTTP ${response.status})`,
      isTransient,
      "LINKEDIN_API_ERROR"
    );
  }

  const restliId =
    response.headers.get("x-restli-id") ||
    response.headers.get("X-RestLi-Id") ||
    "";

  if (!restliId) {
    throw new PublishingError(
      "LinkedIn returned success without x-restli-id confirmation header",
      false,
      "MISSING_POST_ID"
    );
  }

  return {
    externalPostId: restliId,
    externalPostUrl: `https://www.linkedin.com/feed/update/${encodeURIComponent(restliId)}/`,
    publishedAt: new Date()
  };
};
