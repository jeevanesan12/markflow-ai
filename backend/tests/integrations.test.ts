import request from "supertest";
import app from "../src/app";
import { env } from "../src/config/env";
import {
  ConnectedIntegration,
  PublishingRecord,
  ScheduledPost,
  User,
  Workspace
} from "../src/models";
import { signAccessToken } from "../src/services/auth.service";
import {
  decryptSecret,
  encryptSecret,
  signOAuthState,
  verifyOAuthState
} from "../src/services/integrations/token.service";
import { publishingService } from "../src/services/publishing/publishing.service";
import { processDueJobs } from "../src/services/scheduling/publishing-queue.service";

describe("Day 4 Real LinkedIn & WordPress Integrations and Publishing", () => {
  const originalFetch = global.fetch;
  const originalLiClientId = env.linkedinClientId;
  const originalLiClientSecret = env.linkedinClientSecret;

  beforeEach(() => {
    publishingService.clearProviderOverride();
    env.linkedinClientId = "test_li_client_id";
    env.linkedinClientSecret = "test_li_client_secret";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    env.linkedinClientId = originalLiClientId;
    env.linkedinClientSecret = originalLiClientSecret;
    publishingService.clearProviderOverride();
  });

  const setupWorkspace = async (suffix: string) => {
    const adminReg = await request(app).post("/api/auth/register").send({
      firstName: "Avery",
      lastName: "Admin",
      email: `int-admin-${suffix}@test.com`,
      password: "Password123!",
      workspaceName: `Int Studio ${suffix}`,
      role: "ADMIN"
    });
    const adminToken = adminReg.body.data.token as string;
    const adminId = adminReg.body.data.user.id as string;
    const workspaceId = adminReg.body.data.workspace.id as string;
    const workspace = await Workspace.findById(workspaceId);

    const creator = await User.create({
      firstName: "Maya",
      lastName: "Creator",
      email: `int-creator-${suffix}@test.com`,
      password: "Password123!",
      role: "CONTENT_CREATOR",
      workspaceId: workspace!._id
    });
    const creatorToken = signAccessToken({
      userId: creator._id.toString(),
      email: creator.email,
      role: "CONTENT_CREATOR",
      workspaceId
    });

    const brandRes = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        brandName: "NovaCloud",
        industry: "Cloud SaaS",
        brandDescription: "Telemetry observability for scaling engineering teams.",
        targetAudience: "VPs of Engineering",
        brandPersonality: ["Clear"],
        communicationTone: "Concise",
        preferredWritingStyle: "Actionable paragraphs",
        productsAndServices: ["Telemetry Pipeline"],
        preferredHashtags: ["#Cloud"],
        prohibitedHashtags: [],
        wordsToAvoid: []
      });
    const brandId = brandRes.body.data.brand._id as string;

    const createAndApprove = async (
      platform: "LINKEDIN" | "BLOG",
      title: string,
      body: string
    ) => {
      const draft = await request(app)
        .post("/api/content")
        .set("Authorization", `Bearer ${creatorToken}`)
        .send({
          brandProfileId: brandId,
          platform,
          title,
          seoTitle: title,
          metaDescription: "Concise summary for external publishing.",
          body,
          tags: ["Cloud", "DevOps"],
          hashtags: ["#Cloud"]
        });
      const contentId = draft.body.data.content._id as string;

      const sub = await request(app)
        .post(`/api/approvals/submit/${contentId}`)
        .set("Authorization", `Bearer ${creatorToken}`);
      await request(app)
        .post(`/api/approvals/${sub.body.data.approval._id}/approve`)
        .set("Authorization", `Bearer ${adminToken}`);

      return contentId;
    };

    return {
      workspaceId,
      adminId,
      adminToken,
      creatorToken,
      brandId,
      createAndApprove
    };
  };

  it("encrypts and decrypts credentials with AES-256-GCM and validates OAuth state tokens", () => {
    const secret = "super_secret_wp_app_password_1234";
    const enc1 = encryptSecret(secret);
    const enc2 = encryptSecret(secret);

    expect(enc1).not.toBe(secret);
    expect(enc1).not.toBe(enc2);
    expect(decryptSecret(enc1)).toBe(secret);

    const state = signOAuthState({
      workspaceId: "65f111111111111111111111",
      userId: "65f222222222222222222222",
      provider: "LINKEDIN"
    });
    const verified = verifyOAuthState(state);
    expect(verified.workspaceId).toBe("65f111111111111111111111");

    expect(() => verifyOAuthState("tampered.state.token")).toThrow();
  });

  it("completes LinkedIn OAuth callback, protects tokens, publishes approved post, prevents duplicates, and handles revoked tokens", async () => {
    const ws = await setupWorkspace("li");

    // 1. Initiate OAuth URL
    const startRes = await request(app)
      .get("/api/integrations/linkedin/connect")
      .set("Authorization", `Bearer ${ws.adminToken}`);
    expect(startRes.status).toBe(200);
    const authUrl = new URL(startRes.body.data.authorizationUrl as string);
    const state = authUrl.searchParams.get("state")!;
    expect(authUrl.searchParams.get("scope")).toContain("w_member_social");

    // 2. User denied OAuth redirects cleanly with error
    const deniedRes = await request(app).get(
      "/api/integrations/linkedin/callback?error=access_denied&error_description=User%20cancelled"
    );
    expect(deniedRes.status).toBe(302);
    expect(deniedRes.headers.location).toContain("linkedin_error=");

    // 3. Invalid OAuth state fails cleanly
    const badStateRes = await request(app).get(
      "/api/integrations/linkedin/callback?code=abc&state=invalid_state"
    );
    expect(badStateRes.status).toBe(302);
    expect(badStateRes.headers.location).toContain("linkedin_error=");

    // 4. Successful OAuth callback mocks token exchange + userinfo
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/oauth/v2/accessToken")) {
        return new Response(
          JSON.stringify({
            access_token: "li_real_access_token_xyz",
            expires_in: 5184000,
            scope: "openid profile w_member_social"
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/v2/userinfo")) {
        return new Response(
          JSON.stringify({
            sub: "member_12345",
            name: "Avery Morgan",
            email: "avery@novacloud.example.com"
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/rest/posts")) {
        return new Response(null, {
          status: 201,
          headers: { "x-restli-id": "urn:li:share:7788990011" }
        });
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const cbRes = await request(app).get(
      `/api/integrations/linkedin/callback?code=valid_code_123&state=${encodeURIComponent(state)}`
    );
    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.location).toContain("linkedin=connected");

    // 5. Integration list never leaks encrypted tokens
    const listRes = await request(app)
      .get("/api/integrations")
      .set("Authorization", `Bearer ${ws.adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.integrations).toHaveLength(1);
    expect(listRes.body.data.integrations[0].connectionStatus).toBe("CONNECTED");
    expect(JSON.stringify(listRes.body)).not.toContain("li_real_access_token_xyz");
    expect(listRes.body.data.integrations[0].encryptedAccessToken).toBeUndefined();

    // 6. Creator cannot publish directly (RBAC 403) and draft cannot be published
    const contentId = await ws.createAndApprove(
      "LINKEDIN",
      "Telemetry Launch",
      "Real-time telemetry visibility for DevOps teams."
    );
    const creatorPub = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.creatorToken}`)
      .send({ contentId, targetProvider: "LINKEDIN" });
    expect(creatorPub.status).toBe(403);

    // 7. Admin publishes approved content to LinkedIn
    const pubRes = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({ contentId, targetProvider: "LINKEDIN" });
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.result.isSimulated).toBe(false);
    expect(pubRes.body.data.result.externalPostId).toBe(
      "urn:li:share:7788990011"
    );
    expect(pubRes.body.data.content.externalPostUrl).toContain("linkedin.com");

    // 8. Duplicate publishing prevented (409)
    const dupPub = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({ contentId, targetProvider: "LINKEDIN" });
    expect(dupPub.status).toBe(409);

    // 9. Revoked token (401 from LinkedIn) marks integration EXPIRED
    const content2 = await ws.createAndApprove(
      "LINKEDIN",
      "Second Post",
      "Testing revoked token handling."
    );
    global.fetch = jest.fn(async () => {
      return new Response(JSON.stringify({ message: "Revoked token" }), {
        status: 401
      });
    }) as unknown as typeof fetch;

    const revokedPub = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({ contentId: content2, targetProvider: "LINKEDIN" });
    expect(revokedPub.status).toBe(502);

    const updatedLi = await ConnectedIntegration.findOne({
      workspaceId: ws.workspaceId,
      provider: "LINKEDIN"
    });
    expect(updatedLi?.connectionStatus).toBe("EXPIRED");
  });

  it("validates WordPress credentials, enforces HTTPS, encrypts app password, and publishes real blog posts", async () => {
    const ws = await setupWorkspace("wp");

    // 1. Rejects non-HTTPS siteUrl
    const insecureRes = await request(app)
      .post("/api/integrations/wordpress/test")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({
        siteUrl: "http://insecure-blog.example.com",
        username: "editor",
        applicationPassword: "abcd efgh ijkl mnop"
      });
    expect(insecureRes.status).toBe(400);

    // 2. Rejects invalid WordPress credentials (401)
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/wp-json/")) {
        return new Response(
          JSON.stringify({ name: "NovaBlog", namespaces: ["wp/v2"] }),
          { status: 200 }
        );
      }
      if (url.endsWith("/wp-json/wp/v2/users/me")) {
        return new Response(JSON.stringify({ code: "rest_not_logged_in" }), {
          status: 401
        });
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const badCreds = await request(app)
      .post("/api/integrations/wordpress/connect")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({
        siteUrl: "https://blog.novacloud.example.com",
        username: "editor",
        applicationPassword: "wrong-password"
      });
    expect(badCreds.status).toBe(401);

    // 3. Valid WordPress connection + publishing
    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/wp-json/")) {
        return new Response(
          JSON.stringify({
            name: "NovaCloud Engineering Blog",
            description: "Cloud insights",
            url: "https://blog.novacloud.example.com",
            namespaces: ["wp/v2"]
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/wp-json/wp/v2/users/me")) {
        return new Response(
          JSON.stringify({ id: 7, name: "Avery Editor", slug: "avery" }),
          { status: 200 }
        );
      }
      if (url.includes("/wp-json/wp/v2/tags")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.endsWith("/wp-json/wp/v2/posts") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: 402,
            link: "https://blog.novacloud.example.com/2026/12/cloud-telemetry-guide/",
            status: "publish"
          }),
          { status: 201 }
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const connectRes = await request(app)
      .post("/api/integrations/wordpress/connect")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({
        siteUrl: "https://blog.novacloud.example.com/",
        username: "avery",
        applicationPassword: "abcd 1234 efgh 5678"
      });
    expect(connectRes.status).toBe(200);
    expect(connectRes.body.data.integration.connectionStatus).toBe("CONNECTED");
    expect(JSON.stringify(connectRes.body)).not.toContain("abcd 1234 efgh 5678");

    // Draft blog cannot be published without approval
    const draftBlog = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${ws.creatorToken}`)
      .send({
        brandProfileId: ws.brandId,
        platform: "BLOG",
        title: "Unapproved Draft Blog",
        body: "Cannot publish yet."
      });
    const pubDraft = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({
        contentId: draftBlog.body.data.content._id,
        targetProvider: "WORDPRESS"
      });
    expect(pubDraft.status).toBe(400);

    // Approved blog publishes to WordPress and stores externalPostUrl
    const approvedBlogId = await ws.createAndApprove(
      "BLOG",
      "Cloud Telemetry Guide",
      "## Why Telemetry Matters\n\nObservability reduces MTTR."
    );
    const pubWp = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({
        contentId: approvedBlogId,
        targetProvider: "WORDPRESS"
      });
    expect(pubWp.status).toBe(200);
    expect(pubWp.body.data.result.externalPostId).toBe("402");
    expect(pubWp.body.data.result.externalPostUrl).toBe(
      "https://blog.novacloud.example.com/2026/12/cloud-telemetry-guide/"
    );

    const records = await PublishingRecord.find({
      workspaceId: ws.workspaceId,
      contentId: approvedBlogId
    });
    expect(records).toHaveLength(1);
    expect(records[0].publishingStatus).toBe("PUBLISHED");
  });

  it("handles disconnection while scheduled, partial multi-platform failure, and workspace isolation", async () => {
    const wsA = await setupWorkspace("iso-a");
    const wsB = await setupWorkspace("iso-b");

    // Connect LinkedIn & WordPress on wsA
    await ConnectedIntegration.create({
      workspaceId: wsA.workspaceId,
      provider: "LINKEDIN",
      integrationType: "SOCIAL",
      accountName: "Avery LI",
      externalAccountId: "li_sub_a",
      encryptedAccessToken: encryptSecret("token_a"),
      grantedScopes: ["openid", "profile", "w_member_social"],
      connectionStatus: "CONNECTED"
    });
    await ConnectedIntegration.create({
      workspaceId: wsA.workspaceId,
      provider: "WORDPRESS",
      integrationType: "CMS",
      accountName: "Avery WP",
      siteUrl: "https://wp.ws-a.example.com",
      username: "avery",
      encryptedApplicationPassword: encryptSecret("wp_pass_a"),
      grantedScopes: ["wp/v2/posts"],
      connectionStatus: "CONNECTED"
    });

    // Workspace isolation: wsB cannot disconnect wsA's integration (404)
    const crossDisconnect = await request(app)
      .delete("/api/integrations/LINKEDIN")
      .set("Authorization", `Bearer ${wsB.adminToken}`);
    expect(crossDisconnect.status).toBe(404);

    // Partial failure across platforms: LinkedIn fails (500) while WordPress succeeds
    const liContentId = await wsA.createAndApprove(
      "LINKEDIN",
      "LI Post",
      "LinkedIn announcement"
    );
    const wpContentId = await wsA.createAndApprove(
      "BLOG",
      "WP Post",
      "WordPress article body"
    );

    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("api.linkedin.com/rest/posts")) {
        return new Response("LinkedIn Server Error", { status: 500 });
      }
      if (url.includes("/wp-json/wp/v2/tags")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.includes("/wp-json/wp/v2/posts") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: 901,
            link: "https://wp.ws-a.example.com/wp-post/",
            status: "publish"
          }),
          { status: 201 }
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const liFail = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${wsA.adminToken}`)
      .send({ contentId: liContentId, targetProvider: "LINKEDIN" });
    expect(liFail.status).toBe(502);

    const wpOk = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${wsA.adminToken}`)
      .send({ contentId: wpContentId, targetProvider: "WORDPRESS" });
    expect(wpOk.status).toBe(200);

    // Schedule LinkedIn post, then disconnect LinkedIn before due job runs -> fails cleanly
    const schedContentId = await wsA.createAndApprove(
      "LINKEDIN",
      "Scheduled LI Post",
      "Will fail cleanly if disconnected"
    );
    const schedRes = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${wsA.adminToken}`)
      .send({
        contentId: schedContentId,
        scheduledAt: new Date(Date.now() + 60_000).toISOString(),
        timezone: "UTC",
        targetProvider: "LINKEDIN"
      });
    expect(schedRes.status).toBe(201);
    const jobId = schedRes.body.data.scheduledPost._id as string;

    const discRes = await request(app)
      .delete("/api/integrations/LINKEDIN")
      .set("Authorization", `Bearer ${wsA.adminToken}`);
    expect(discRes.status).toBe(200);
    expect(discRes.body.data.integration.connectionStatus).toBe("DISCONNECTED");

    await ScheduledPost.findByIdAndUpdate(jobId, {
      $set: { scheduledAt: new Date(Date.now() - 1000) }
    });
    const runResult = await processDueJobs("test-worker");
    expect(runResult.failed).toBe(1);

    const failedJob = await ScheduledPost.findById(jobId);
    expect(failedJob?.status).toBe("FAILED");
    expect(failedJob?.lastError).toContain("not connected");
  });
});
