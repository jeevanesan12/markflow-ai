import request from "supertest";
import app from "../src/app";
import { env } from "../src/config/env";
import {
  AIUsageLog,
  ConnectedIntegration,
  User,
  Workspace
} from "../src/models";
import { signAccessToken } from "../src/services/auth.service";
import { encryptSecret } from "../src/services/integrations/token.service";
import { publishingService } from "../src/services/publishing/publishing.service";

describe("Day 5 Analytics, AI Usage Tracking, Weekly Reports, Intelligence & Security", () => {
  const originalFetch = global.fetch;
  const originalGroqKey = env.groqApiKey;
  const originalInCost = env.aiCostPer1kInputTokens;
  const originalOutCost = env.aiCostPer1kOutputTokens;

  beforeEach(() => {
    publishingService.clearProviderOverride();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    env.groqApiKey = originalGroqKey;
    env.aiCostPer1kInputTokens = originalInCost;
    env.aiCostPer1kOutputTokens = originalOutCost;
    publishingService.clearProviderOverride();
  });

  const setupWorkspace = async (suffix: string) => {
    const adminReg = await request(app).post("/api/auth/register").send({
      firstName: "Avery",
      lastName: "Admin",
      email: `ana-admin-${suffix}@test.com`,
      password: "Password123!",
      workspaceName: `Analytics WS ${suffix}`,
      role: "ADMIN"
    });
    const adminToken = adminReg.body.data.token as string;
    const workspaceId = adminReg.body.data.workspace.id as string;
    const workspace = await Workspace.findById(workspaceId);

    const creator = await User.create({
      firstName: "Maya",
      lastName: "Creator",
      email: `ana-creator-${suffix}@test.com`,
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
        brandDescription: "Telemetry observability for modern software teams.",
        targetAudience: "Engineering Leaders",
        brandPersonality: ["Clear", "Pragmatic"],
        communicationTone: "Concise and helpful",
        preferredWritingStyle: "Short scannable bullets",
        productsAndServices: ["Telemetry Pipeline"],
        preferredHashtags: ["#Cloud"],
        prohibitedHashtags: [],
        wordsToAvoid: ["synergy"]
      });
    const brandId = brandRes.body.data.brand._id as string;

    return { workspaceId, adminToken, creatorToken, brandId };
  };

  it("logs Groq token usage when available, logs fallback without fake tokens, and computes real analytics + intelligence", async () => {
    const ws = await setupWorkspace("core");

    // 1. Mock Groq returning usage tokens + valid campaign JSON
    env.groqApiKey = "mock_groq_key";
    env.aiCostPer1kInputTokens = 0.001;
    env.aiCostPer1kOutputTokens = 0.002;

    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("api.groq.com")) {
        return new Response(
          JSON.stringify({
            model: "llama-3.3-70b-versatile",
            usage: {
              prompt_tokens: 400,
              completion_tokens: 200,
              total_tokens: 600
            },
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    concept: "Launch concept",
                    headline: "Launch Headline",
                    mainMarketingMessage: "Core message",
                    audienceInsights: "Audience insight",
                    contentAngles: ["Angle 1"],
                    ctaSuggestions: ["Book demo"],
                    keywords: ["telemetry"]
                  })
                }
              }
            ]
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const campRes = await request(app)
      .post("/api/ai/campaign/generate")
      .set("Authorization", `Bearer ${ws.creatorToken}`)
      .send({
        brandProfileId: ws.brandId,
        campaignName: "Q3 Observability Campaign",
        productOrService: "Telemetry Pipeline",
        objective: "Lead generation",
        targetAudience: "DevOps Leads",
        description: "Campaign driving telemetry trial signups.",
        preferredPlatforms: ["LinkedIn"],
        tone: "Concise",
        callToAction: "Start trial",
        keywords: ["telemetry"]
      });
    expect(campRes.status).toBe(200);
    const campaignId = campRes.body.data.campaign._id as string;

    // 2. Second AI call via fallback (unset key) -> should NOT invent tokens
    env.groqApiKey = "";
    await request(app)
      .post("/api/ai/social/generate")
      .set("Authorization", `Bearer ${ws.creatorToken}`)
      .send({
        brandProfileId: ws.brandId,
        campaignId,
        platform: "LINKEDIN",
        brief: "Explain telemetry cost savings."
      });

    // Verify AI usage endpoint & transparent token/cost tracking
    const usageRes = await request(app)
      .get("/api/ai/usage")
      .set("Authorization", `Bearer ${ws.adminToken}`);
    expect(usageRes.status).toBe(200);
    expect(usageRes.body.data.summary.totalRequests).toBe(2);
    expect(usageRes.body.data.summary.groqRequests).toBe(1);
    expect(usageRes.body.data.summary.fallbackRequests).toBe(1);
    expect(usageRes.body.data.summary.totalTokens).toBe(600);
    expect(usageRes.body.data.summary.estimatedCostUsd).toBe(0.0008);

    // 3. Create, submit, approve, and publish content via WordPress mock
    const draft = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${ws.creatorToken}`)
      .send({
        brandProfileId: ws.brandId,
        campaignId,
        platform: "BLOG",
        title: "Telemetry Cost Guide",
        body: "Practical steps to lower telemetry ingestion bills."
      });
    const contentId = draft.body.data.content._id as string;

    const sub = await request(app)
      .post(`/api/approvals/submit/${contentId}`)
      .set("Authorization", `Bearer ${ws.creatorToken}`);
    await request(app)
      .post(`/api/approvals/${sub.body.data.approval._id}/approve`)
      .set("Authorization", `Bearer ${ws.adminToken}`);

    await ConnectedIntegration.create({
      workspaceId: ws.workspaceId,
      provider: "WORDPRESS",
      integrationType: "CMS",
      accountName: "NovaBlog",
      siteUrl: "https://blog.novacloud.example.com",
      username: "admin",
      encryptedApplicationPassword: encryptSecret("wp_pass"),
      grantedScopes: ["wp/v2/posts"],
      connectionStatus: "CONNECTED"
    });

    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/wp-json/wp/v2/tags")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.endsWith("/wp-json/wp/v2/posts") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: 55,
            link: "https://blog.novacloud.example.com/telemetry-cost-guide/",
            status: "publish"
          }),
          { status: 201 }
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const pubRes = await request(app)
      .post("/api/publish")
      .set("Authorization", `Bearer ${ws.adminToken}`)
      .send({ contentId, targetProvider: "WORDPRESS" });
    expect(pubRes.status).toBe(200);

    // 4. Analytics Overview calculates real MongoDB figures
    const ovRes = await request(app)
      .get(`/api/analytics/overview?campaignId=${campaignId}`)
      .set("Authorization", `Bearer ${ws.adminToken}`);
    expect(ovRes.status).toBe(200);
    expect(ovRes.body.data.overview.totalCampaigns).toBe(1);
    expect(ovRes.body.data.overview.totalContentGenerated).toBe(1);
    expect(ovRes.body.data.overview.totalPublishedPosts).toBe(1);
    expect(ovRes.body.data.overview.publishingSuccessRate).toBe(100);
    expect(ovRes.body.data.platforms.wordpress.publishedArticlesCount).toBe(1);
    expect(ovRes.body.data.platforms.linkedin.externalMetricsAvailable).toBe(
      false
    );

    // 5. Campaign Intelligence calculates turnaround, trends, and platform breakdown
    const intelRes = await request(app)
      .get("/api/analytics/intelligence")
      .set("Authorization", `Bearer ${ws.adminToken}`);
    expect(intelRes.status).toBe(200);
    expect(
      intelRes.body.data.intelligence.averageApprovalTurnaroundHours
    ).not.toBeNull();
    expect(
      intelRes.body.data.intelligence.bestPerformingCampaigns[0].publishedCount
    ).toBe(1);
  });

  it("generates weekly performance reports, supports manual comment replies, enforces workspace isolation, and handles unavailable external metrics", async () => {
    const wsA = await setupWorkspace("rep-a");
    const wsB = await setupWorkspace("rep-b");

    // Creator cannot generate weekly report (RBAC 403)
    const creatorRep = await request(app)
      .post("/api/reports/weekly")
      .set("Authorization", `Bearer ${wsA.creatorToken}`)
      .send({});
    expect(creatorRep.status).toBe(403);

    // Admin generates weekly report (persisted in MongoDB)
    const repRes = await request(app)
      .post("/api/reports/weekly")
      .set("Authorization", `Bearer ${wsA.adminToken}`)
      .send({});
    expect(repRes.status).toBe(201);
    const reportId = repRes.body.data.report._id as string;
    expect(repRes.body.data.report.summaryNarrative).toBeTruthy();

    // Workspace isolation: wsB cannot read wsA's report (404)
    const crossRep = await request(app)
      .get(`/api/reports/weekly/${reportId}`)
      .set("Authorization", `Bearer ${wsB.adminToken}`);
    expect(crossRep.status).toBe(404);

    // Manual Comment Reply Assistant
    const replyRes = await request(app)
      .post("/api/ai/comment-reply")
      .set("Authorization", `Bearer ${wsA.creatorToken}`)
      .send({
        brandProfileId: wsA.brandId,
        platform: "LINKEDIN",
        commentText: "How does your telemetry pipeline handle high-cardinality tags?"
      });
    expect(replyRes.status).toBe(200);
    expect(replyRes.body.data.suggestion.requiresManualConfirmation).toBe(true);
    expect(replyRes.body.data.suggestion.suggestedReply).toContain("NovaCloud");

    // External analytics sync when LinkedIn returns 403 -> reports UNAVAILABLE without fake metrics
    await ConnectedIntegration.create({
      workspaceId: wsA.workspaceId,
      provider: "LINKEDIN",
      integrationType: "SOCIAL",
      accountName: "Avery LI",
      externalAccountId: "sub_123",
      encryptedAccessToken: encryptSecret("tok"),
      grantedScopes: ["openid", "profile", "w_member_social"],
      connectionStatus: "CONNECTED"
    });

    const liSync = await request(app)
      .post("/api/analytics/sync-external")
      .set("Authorization", `Bearer ${wsA.adminToken}`);
    expect(liSync.status).toBe(200);
    expect(liSync.body.data.results[0].status).toBe("UNAVAILABLE");
    expect(liSync.body.data.results[0].snapshotsCreated).toBe(0);

    // AIUsageLog created for the comment reply and weekly report
    const logsCount = await AIUsageLog.countDocuments({
      workspaceId: wsA.workspaceId
    });
    expect(logsCount).toBeGreaterThanOrEqual(2);
  });

  it("enforces rate limiting when enabled", async () => {
    // Verify rate limiter middleware header & 429 enforcement using explicit test header
    let hit429 = false;
    for (let i = 0; i < 45; i++) {
      const res = await request(app)
        .post("/api/auth/login")
        .set("x-enable-rate-limit", "true")
        .send({ email: "nobody@test.com", password: "wrong" });
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
