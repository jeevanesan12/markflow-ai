import request from "supertest";
import app from "../src/app";

describe("Campaign & Content Persistence, RBAC & Workspace Isolation", () => {
  const setupAccount = async (
    email: string,
    workspaceName: string,
    role: "ADMIN" | "MARKETING_MANAGER" | "CONTENT_CREATOR" = "ADMIN"
  ) => {
    const authRes = await request(app).post("/api/auth/register").send({
      firstName: "Jordan",
      lastName: "Lee",
      email,
      password: "Password123!",
      workspaceName,
      role
    });
    const token = authRes.body.data.token as string;

    const brandRes = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandName: "PulseOps",
        industry: "DevTools",
        brandDescription: "Automated deployment pipelines for modern teams.",
        targetAudience: "Engineering Managers",
        brandPersonality: ["Direct"],
        communicationTone: "Clear and helpful",
        preferredWritingStyle: "Short actionable bullets",
        productsAndServices: ["CI Runner"],
        preferredHashtags: ["#DevOps"],
        prohibitedHashtags: [],
        wordsToAvoid: []
      });

    return {
      token,
      brandId: brandRes.body.data.brand._id as string
    };
  };

  it("persists, lists, updates, and deletes content within a workspace", async () => {
    const { token, brandId } = await setupAccount(
      "content-crud@test.com",
      "Content CRUD Studio"
    );

    const campaignRes = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        title: "CI Runner Launch",
        objective: "Product launch"
      });
    expect(campaignRes.status).toBe(201);
    const campaignId = campaignRes.body.data.campaign._id;

    const createContentRes = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandProfileId: brandId,
        campaignId,
        platform: "LINKEDIN",
        title: "Launch Post",
        body: "Introducing faster automated CI pipelines for scaling teams.",
        hashtags: ["#DevOps"]
      });

    expect(createContentRes.status).toBe(201);
    const contentId = createContentRes.body.data.content._id;
    expect(createContentRes.body.data.content.wordCount).toBe(8);

    const listRes = await request(app)
      .get("/api/content")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.content).toHaveLength(1);

    const updateRes = await request(app)
      .put(`/api/content/${contentId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        body: "Updated post copy with more detailed engineering benefits for scaling teams."
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.content.wordCount).toBe(11);

    const deleteRes = await request(app)
      .delete(`/api/content/${contentId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);
  });

  it("enforces workspace isolation and prevents CONTENT_CREATOR from deleting content", async () => {
    const { token: creatorToken, brandId } = await setupAccount(
      "creator-content@test.com",
      "Creator Content WS",
      "CONTENT_CREATOR"
    );
    const { token: otherToken } = await setupAccount(
      "other-ws@test.com",
      "Other WS"
    );

    const created = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({
        brandProfileId: brandId,
        platform: "INSTAGRAM",
        title: "IG Draft",
        body: "Shipping code faster with less friction."
      });
    const contentId = created.body.data.content._id;

    const crossGet = await request(app)
      .get(`/api/content/${contentId}`)
      .set("Authorization", `Bearer ${otherToken}`);
    expect(crossGet.status).toBe(404);

    const creatorDelete = await request(app)
      .delete(`/api/content/${contentId}`)
      .set("Authorization", `Bearer ${creatorToken}`);
    expect(creatorDelete.status).toBe(403);
  });
});
