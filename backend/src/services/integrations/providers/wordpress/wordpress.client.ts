import { env } from "../../../../config/env";
import { AppError } from "../../../../utils/appError";
import { PublishingError } from "../../../publishing/publishing.interface";
import {
  WordPressConnectionInput,
  WordPressPostResult,
  WordPressPublishInput,
  WordPressSiteInfo
} from "./wordpress.types";

export const normalizeAndValidateWpSiteUrl = (rawUrl: string): string => {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new AppError("WordPress siteUrl must be a valid URL", 400);
  }

  if (parsed.protocol !== "https:" && !env.allowInsecureWpHttp) {
    throw new AppError(
      "WordPress siteUrl must use HTTPS for Application Password security",
      400
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new AppError("Unsupported WordPress URL protocol", 400);
  }

  return parsed.origin + parsed.pathname.replace(/\/+$/, "");
};

const buildBasicAuthHeader = (username: string, appPassword: string): string => {
  const token = Buffer.from(`${username}:${appPassword}`, "utf8").toString(
    "base64"
  );
  return `Basic ${token}`;
};

export const testWordPressConnection = async (
  input: WordPressConnectionInput
): Promise<WordPressSiteInfo> => {
  const baseUrl = normalizeAndValidateWpSiteUrl(input.siteUrl);

  let rootRes: Response;
  try {
    rootRes = await fetch(`${baseUrl}/wp-json/`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });
  } catch {
    throw new AppError(
      `Unable to reach WordPress site at ${baseUrl}`,
      502
    );
  }

  if (rootRes.status === 404) {
    throw new AppError(
      "WordPress REST API (/wp-json/) appears disabled or unavailable on this site",
      400
    );
  }
  if (!rootRes.ok) {
    throw new AppError(
      `WordPress site discovery failed (HTTP ${rootRes.status})`,
      502
    );
  }

  const rootData = (await rootRes.json()) as {
    name?: string;
    description?: string;
    url?: string;
    namespaces?: string[];
  };

  const namespaces = Array.isArray(rootData.namespaces)
    ? rootData.namespaces
    : [];
  const restApiEnabled = namespaces.includes("wp/v2");
  if (!restApiEnabled) {
    throw new AppError(
      "WordPress wp/v2 REST API namespace is disabled on this site",
      400
    );
  }

  let meRes: Response;
  try {
    meRes = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
      method: "GET",
      headers: {
        Authorization: buildBasicAuthHeader(
          input.username,
          input.applicationPassword
        ),
        Accept: "application/json"
      }
    });
  } catch {
    throw new AppError(
      `Failed to authenticate against WordPress site ${baseUrl}`,
      502
    );
  }

  if (meRes.status === 401 || meRes.status === 403) {
    throw new AppError(
      "Invalid WordPress username or Application Password",
      401
    );
  }
  if (!meRes.ok) {
    throw new AppError(
      `WordPress authentication check failed (HTTP ${meRes.status})`,
      502
    );
  }

  const userData = (await meRes.json()) as {
    id: number;
    name: string;
    slug: string;
  };

  return {
    siteName: rootData.name || baseUrl,
    siteDescription: rootData.description || "",
    siteUrl: rootData.url || baseUrl,
    restApiEnabled: true,
    authenticatedUser: {
      id: userData.id,
      name: userData.name,
      slug: userData.slug
    }
  };
};

const resolveOrCreateTagIds = async (
  baseUrl: string,
  authHeader: string,
  tagNames: string[]
): Promise<number[]> => {
  const ids: number[] = [];
  for (const name of tagNames.slice(0, 8)) {
    const clean = name.replace(/^#/, "").trim();
    if (!clean) continue;
    try {
      const searchRes = await fetch(
        `${baseUrl}/wp-json/wp/v2/tags?search=${encodeURIComponent(clean)}`,
        {
          headers: { Authorization: authHeader, Accept: "application/json" }
        }
      );
      if (searchRes.ok) {
        const found = (await searchRes.json()) as Array<{
          id: number;
          name: string;
        }>;
        const exact = found.find(
          (t) => t.name.toLowerCase() === clean.toLowerCase()
        );
        if (exact) {
          ids.push(exact.id);
          continue;
        }
      }

      const createRes = await fetch(`${baseUrl}/wp-json/wp/v2/tags`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name: clean })
      });
      if (createRes.ok) {
        const created = (await createRes.json()) as { id?: number };
        if (created.id) ids.push(created.id);
      }
    } catch {
      // Tag creation is optional; continue publishing post if permissions restrict taxonomy creation
    }
  }
  return ids;
};

export const createWordPressPost = async (
  input: WordPressPublishInput
): Promise<WordPressPostResult> => {
  const baseUrl = normalizeAndValidateWpSiteUrl(input.siteUrl);
  const authHeader = buildBasicAuthHeader(
    input.username,
    input.applicationPassword
  );

  const postBody: Record<string, unknown> = {
    title: input.title,
    content: input.contentHtml,
    status: input.status
  };

  if (input.excerpt) {
    postBody.excerpt = input.excerpt;
  }
  if (input.slug) {
    postBody.slug = input.slug;
  }
  if (input.status === "future" && input.dateGmt) {
    postBody.date_gmt = input.dateGmt;
  }
  if (input.tags && input.tags.length > 0) {
    const tagIds = await resolveOrCreateTagIds(baseUrl, authHeader, input.tags);
    if (tagIds.length > 0) {
      postBody.tags = tagIds;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/wp-json/wp/v2/posts`, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(postBody)
    });
  } catch {
    throw new PublishingError(
      `WordPress site ${baseUrl} is unreachable during publish`,
      true,
      "WORDPRESS_UNREACHABLE"
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new PublishingError(
      "WordPress credentials are invalid or lack post publishing permissions",
      false,
      "WORDPRESS_AUTH_FAILED"
    );
  }

  if (response.status === 404) {
    throw new PublishingError(
      "WordPress /wp-json/wp/v2/posts endpoint not found (REST API disabled)",
      false,
      "WORDPRESS_REST_DISABLED"
    );
  }

  if (response.status === 429) {
    throw new PublishingError(
      "WordPress rate limit reached; scheduled for retry",
      true,
      "RATE_LIMIT"
    );
  }

  if (!response.ok) {
    throw new PublishingError(
      `WordPress API rejected post creation (HTTP ${response.status})`,
      response.status >= 500,
      "WORDPRESS_API_ERROR"
    );
  }

  const created = (await response.json()) as {
    id?: number;
    link?: string;
    status?: string;
    date_gmt?: string;
  };

  if (!created.id || !created.link) {
    throw new PublishingError(
      "WordPress response did not include post id or link URL",
      false,
      "WORDPRESS_INVALID_RESPONSE"
    );
  }

  return {
    externalPostId: String(created.id),
    externalPostUrl: created.link,
    status: created.status || input.status,
    publishedAt: new Date()
  };
};
