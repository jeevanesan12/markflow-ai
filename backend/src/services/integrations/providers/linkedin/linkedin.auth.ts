import { env } from "../../../../config/env";
import { AppError } from "../../../../utils/appError";
import { signOAuthState } from "../../token.service";
import { LinkedInTokenResponse, LinkedInUserInfo } from "./linkedin.types";

const LINKEDIN_AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
const LINKEDIN_TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const LINKEDIN_USERINFO_URL = "https://api.linkedin.com/v2/userinfo";

export const ensureLinkedInConfigured = (): void => {
  if (!env.linkedinClientId || !env.linkedinClientSecret) {
    throw new AppError(
      "LinkedIn OAuth is not configured on the server. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET.",
      503
    );
  }
};

export const buildLinkedInAuthorizationUrl = (params: {
  workspaceId: string;
  userId: string;
}): { authorizationUrl: string; state: string } => {
  ensureLinkedInConfigured();

  const state = signOAuthState({
    workspaceId: params.workspaceId,
    userId: params.userId,
    provider: "LINKEDIN"
  });

  const url = new URL(LINKEDIN_AUTH_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", env.linkedinClientId);
  url.searchParams.set("redirect_uri", env.linkedinRedirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", env.linkedinScopes);

  return {
    authorizationUrl: url.toString(),
    state
  };
};

export const exchangeLinkedInCodeForToken = async (
  code: string
): Promise<LinkedInTokenResponse> => {
  ensureLinkedInConfigured();

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: env.linkedinRedirectUri,
    client_id: env.linkedinClientId,
    client_secret: env.linkedinClientSecret
  });

  const response = await fetch(LINKEDIN_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });

  if (!response.ok) {
    throw new AppError(
      `LinkedIn token exchange failed with status ${response.status}`,
      401
    );
  }

  const data = (await response.json()) as LinkedInTokenResponse;
  if (!data.access_token) {
    throw new AppError("LinkedIn did not return an access token", 502);
  }
  return data;
};

export const refreshLinkedInAccessToken = async (
  refreshToken: string
): Promise<LinkedInTokenResponse> => {
  ensureLinkedInConfigured();

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: env.linkedinClientId,
    client_secret: env.linkedinClientSecret
  });

  const response = await fetch(LINKEDIN_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });

  if (!response.ok) {
    throw new AppError(
      "LinkedIn refresh token expired or revoked; reconnect LinkedIn in Settings",
      401
    );
  }

  const data = (await response.json()) as LinkedInTokenResponse;
  if (!data.access_token) {
    throw new AppError("LinkedIn token refresh returned no access token", 502);
  }
  return data;
};

export const fetchLinkedInUserInfo = async (
  accessToken: string
): Promise<LinkedInUserInfo> => {
  const response = await fetch(LINKEDIN_USERINFO_URL, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (response.status === 401) {
    throw new AppError("LinkedIn access token is invalid or expired", 401);
  }

  if (response.status === 403) {
    throw new AppError(
      "LinkedIn app lacks OpenID Connect profile permissions (openid, profile)",
      403
    );
  }

  if (!response.ok) {
    throw new AppError(
      `Failed to fetch LinkedIn member profile (HTTP ${response.status})`,
      502
    );
  }

  const info = (await response.json()) as LinkedInUserInfo;
  if (!info.sub) {
    throw new AppError(
      "LinkedIn userinfo response missing member identifier (sub)",
      502
    );
  }

  return info;
};
