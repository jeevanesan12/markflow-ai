import request from "supertest";
import app from "../src/app";
import { env } from "../src/config/env";

describe("Day 2 AI Marketing Studio Endpoints", () => {
  const originalFetch = global.fetch;
  const originalGroqKey = env.groqApiKey;

  afterEach(() => {
    global.fetch = originalFetch;
    env.groqApiKey = originalGroqKey;
  });

  const bootstrapWorkspaceBrand = async (email: string, workspaceName: string) => {
    const authRes = await request(app).post("/api/auth/register").send({
      firstName: "Avery",
      lastName: "Morgan",
      email,
      password: "Password123!",
      workspaceName,
      role: "ADMIN"
    });
    const token = authRes.body.data.token as string;

    const brandRes = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandName: "NovaCloud Analytics",
        industry: "Cloud Observability",
        brandDescription:
          "Real-time telemetry and cloud cost intelligence for engineering leaders.",
        targetAudience: "VPs of Engineering and DevOps Leads",
        brandPersonality: ["Authoritative", "Pragmatic"],
        communicationTone: "Clear and technically credible",
        preferredWritingStyle: "Concise paragraphs with measurable metrics",
        productsAndServices: ["Telemetry Pipeline"],
        preferredHashtags: ["#CloudObservability"],
        prohibitedHashtags: ["#HustleCulture", "#BannedTag"],
        wordsToAvoid: ["synergy", "revolutionary"],
        brandWebsite: "https://novacloud.example.com"
      });

    return {
      token,
      brandId: brandRes.body.data.brand._id as string
    };
  };

  it("generates and persists a campaign using fallback mode when GROQ_API_KEY is unset", async () => {
    env.groqApiKey = "";
    const { token, brandId } = await bootstrapWorkspaceBrand(
      "campaign-fallback@test.com",
      "Fallback Studio"
    );

    const res = await request(app)
      .post("/api/ai/campaign/generate")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        campaignName: "Q2 Telemetry Launch",
        productOrService: "Telemetry Pipeline",
        objective: "Product launch",
        targetAudience: "DevOps Leads",
        description: "Launch real-time telemetry alerts for mid-market teams.",
        mainMessage: "Cut incident triage time in half.",
        preferredPlatforms: ["LinkedIn", "Instagram"],
        tone: "Confident and concise",
        callToAction: "Start your 14-day trial",
        keywords: ["telemetry", "observability"]
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.ai.provider).toBe("fallback");
    expect(res.body.data.ai.isFallback).toBe(true);
    expect(res.body.data.campaign).not.toBeNull();
    expect(res.body.data.campaign.title).toBe("Q2 Telemetry Launch");
    expect(res.body.data.generated.headline).toContain("Q2 Telemetry Launch");
  });

  it("uses mocked Groq API when key is configured and filters Brand DNA prohibited words/hashtags", async () => {
    env.groqApiKey = "mock_groq_key_for_test";
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        model: "llama-3.3-70b-versatile",
        choices: [
          {
            message: {
              content: JSON.stringify({
                hook: "Stop guessing cloud spend with revolutionary synergy.",
                caption:
                  "Engineering leaders deserve revolutionary clarity. #CloudObservability #BannedTag",
                cta: "Book an architecture briefing today.",
                hashtags: ["#CloudObservability", "#BannedTag", "#DevOps"]
              })
            }
          }
        ]
      })
    }) as unknown as typeof fetch;

    const { token, brandId } = await bootstrapWorkspaceBrand(
      "groq-mock@test.com",
      "Groq Mock Studio"
    );

    const res = await request(app)
      .post("/api/ai/social/generate")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        platform: "LINKEDIN",
        brief: "Announce our cloud cost anomaly alert engine.",
        contentType: "Product Highlight"
      });

    expect(res.status).toBe(200);
    expect(res.body.data.ai.provider).toBe("groq");
    expect(res.body.data.ai.isFallback).toBe(false);
    expect(res.body.data.social.caption.toLowerCase()).not.toContain(
      "revolutionary"
    );
    expect(res.body.data.social.caption).not.toContain("#BannedTag");
    expect(res.body.data.social.hashtags).not.toContain("#BannedTag");
    expect(res.body.data.social.hashtags).toContain("#CloudObservability");
  });

  it("falls back cleanly when Groq returns HTTP 429 rate limit or malformed JSON", async () => {
    env.groqApiKey = "mock_groq_key_for_test";
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: "rate_limited" })
    }) as unknown as typeof fetch;

    const { token, brandId } = await bootstrapWorkspaceBrand(
      "groq-429@test.com",
      "Rate Limit Studio"
    );

    const blogRes = await request(app)
      .post("/api/ai/blog/generate")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        topic: "Reducing Cloud Telemetry Noise",
        targetAudience: "Platform Engineers",
        keywords: ["telemetry", "observability"],
        articlePurpose: "Educate",
        tone: "Pragmatic",
        desiredWordCount: 600
      });

    expect(blogRes.status).toBe(200);
    expect(blogRes.body.data.ai.provider).toBe("fallback");
    expect(blogRes.body.data.ai.isFallback).toBe(true);
    expect(blogRes.body.data.blog.seoTitle).toBeTruthy();
    expect(blogRes.body.data.blog.headings.length).toBeGreaterThan(0);
    expect(blogRes.body.data.blog.wordCount).toBeGreaterThan(20);
  });

  it("generates genuinely different platform variations across LinkedIn, Instagram, and Facebook", async () => {
    env.groqApiKey = "";
    const { token, brandId } = await bootstrapWorkspaceBrand(
      "platforms@test.com",
      "Platform Variance Studio"
    );

    const brief = "How engineering teams cut incident response time by 45%.";
    const [li, ig, fb] = await Promise.all([
      request(app)
        .post("/api/ai/social/generate")
        .set("Authorization", `Bearer ${token}`)
        .send({ brandProfileId: brandId, platform: "LINKEDIN", brief }),
      request(app)
        .post("/api/ai/social/generate")
        .set("Authorization", `Bearer ${token}`)
        .send({ brandProfileId: brandId, platform: "INSTAGRAM", brief }),
      request(app)
        .post("/api/ai/social/generate")
        .set("Authorization", `Bearer ${token}`)
        .send({ brandProfileId: brandId, platform: "FACEBOOK", brief })
    ]);

    expect(li.status).toBe(200);
    expect(ig.status).toBe(200);
    expect(fb.status).toBe(200);
    expect(li.body.data.social.caption).not.toBe(ig.body.data.social.caption);
    expect(ig.body.data.social.caption).not.toBe(fb.body.data.social.caption);
    expect(li.body.data.social.characterLimit).toBe(3000);
    expect(ig.body.data.social.characterLimit).toBe(2200);
  });

  it("repurposes a campaign brief across LinkedIn, Instagram, Facebook, Promo, Hashtags, and CTAs", async () => {
    env.groqApiKey = "";
    const { token, brandId } = await bootstrapWorkspaceBrand(
      "repurpose@test.com",
      "Repurpose Studio"
    );

    const res = await request(app)
      .post("/api/ai/repurpose")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        sourceType: "brief",
        sourceTitle: "Cloud Spend Audit Guide",
        sourceContent:
          "Engineering leaders can cut wasted telemetry ingestion costs by 35% with smart sampling."
      });

    expect(res.status).toBe(200);
    expect(res.body.data.repurposed.linkedinPost).toBeTruthy();
    expect(res.body.data.repurposed.instagramCaption).toBeTruthy();
    expect(res.body.data.repurposed.facebookPost).toBeTruthy();
    expect(res.body.data.repurposed.promotionalCopy).toBeTruthy();
    expect(res.body.data.repurposed.hashtags.length).toBeGreaterThan(0);
    expect(res.body.data.repurposed.ctaVariations.length).toBeGreaterThan(0);
  });

  it("filters prohibited hashtags, computes deterministic readability, and supports Tamil localization", async () => {
    env.groqApiKey = "";
    const { token, brandId } = await bootstrapWorkspaceBrand(
      "intel@test.com",
      "Intelligence Studio"
    );

    const hashRes = await request(app)
      .post("/api/ai/hashtags")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        topic: "Cloud Observability",
        platform: "LINKEDIN"
      });

    expect(hashRes.status).toBe(200);
    expect(hashRes.body.data.hashtags.broad.length).toBeGreaterThan(0);
    expect(hashRes.body.data.hashtags.niche.length).toBeGreaterThan(0);
    expect(hashRes.body.data.hashtags.brandSpecific).not.toContain(
      "#HustleCulture"
    );

    const readRes = await request(app)
      .post("/api/ai/readability/analyze")
      .set("Authorization", `Bearer ${token}`)
      .send({
        text: "First sentence has five words. Second sentence also has five.\n\nNew paragraph here."
      });

    expect(readRes.status).toBe(200);
    expect(readRes.body.data.readability.wordCount).toBe(13);
    expect(readRes.body.data.readability.sentenceCount).toBe(3);
    expect(readRes.body.data.readability.paragraphCount).toBe(2);

    const tamilRes = await request(app)
      .post("/api/ai/localize")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        targetLanguage: "Tamil",
        title: "Telemetry Launch",
        content: "Monitor cloud systems in real time.",
        cta: "Start free trial"
      });

    expect(tamilRes.status).toBe(200);
    expect(tamilRes.body.data.localization.targetLanguage).toBe("Tamil");
    expect(tamilRes.body.data.localization.localizedContent).toMatch(/[\u0B80-\u0BFF]/);
  });

  it("blocks cross-workspace brand access (404) and invalid inputs (400)", async () => {
    const { brandId: brandAId } = await bootstrapWorkspaceBrand(
      "ws-a@test.com",
      "Workspace A"
    );
    const { token: tokenB } = await bootstrapWorkspaceBrand(
      "ws-b@test.com",
      "Workspace B"
    );

    const crossRes = await request(app)
      .post("/api/ai/social/generate")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        brandProfileId: brandAId,
        platform: "LINKEDIN",
        brief: "Cross-workspace attempt that must fail."
      });

    expect(crossRes.status).toBe(404);

    const invalidRes = await request(app)
      .post("/api/ai/campaign/generate")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        brandProfileId: "bad-id",
        campaignName: "A"
      });

    expect(invalidRes.status).toBe(400);
  });
});
