import request from "supertest";
import app from "../src/app";

describe("Brand DNA Validation, CRUD, RBAC & Workspace Isolation", () => {
  const validBrandPayload = {
    brandName: "NovaCloud Analytics",
    industry: "B2B SaaS",
    brandDescription:
      "Real-time cloud observability and cost optimization platform for engineering teams.",
    targetAudience: "VPs of Engineering and DevOps Leads",
    brandPersonality: ["Authoritative", "Pragmatic"],
    communicationTone: "Clear and technically credible",
    preferredWritingStyle: "Concise paragraphs with measurable outcomes",
    productsAndServices: ["Telemetry Pipeline", "Spend Anomaly Detector"],
    preferredHashtags: ["#CloudObservability"],
    prohibitedHashtags: ["#HustleCulture"],
    wordsToAvoid: ["synergy"],
    brandWebsite: "https://novacloud.example.com"
  };

  const registerUser = async (
    email: string,
    workspaceName: string,
    role: "ADMIN" | "MARKETING_MANAGER" | "CONTENT_CREATOR" = "ADMIN"
  ) => {
    const res = await request(app).post("/api/auth/register").send({
      firstName: "Test",
      lastName: "User",
      email,
      password: "Password123!",
      workspaceName,
      role
    });
    return res.body.data.token as string;
  };

  it("rejects invalid brand profile input with 400 validation errors", async () => {
    const token = await registerUser("owner@brandtest.com", "Workspace One");

    const response = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${token}`)
      .send({
        brandName: "A",
        brandWebsite: "not-a-valid-url"
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Array.isArray(response.body.errors)).toBe(true);
  });

  it("creates, retrieves, and updates a brand profile within workspace", async () => {
    const token = await registerUser("admin@brandtest.com", "Workspace Alpha");

    const createRes = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${token}`)
      .send(validBrandPayload);

    expect(createRes.status).toBe(201);
    const brandId = createRes.body.data.brand._id;

    const listRes = await request(app)
      .get("/api/brands")
      .set("Authorization", `Bearer ${token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.brands).toHaveLength(1);
    expect(listRes.body.data.brands[0].brandName).toBe("NovaCloud Analytics");

    const updateRes = await request(app)
      .put(`/api/brands/${brandId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ communicationTone: "Warm, concise, and data-driven" });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.brand.communicationTone).toBe(
      "Warm, concise, and data-driven"
    );
  });

  it("enforces workspace isolation across different workspaces", async () => {
    const tokenA = await registerUser("usera@brandtest.com", "Workspace A");
    const tokenB = await registerUser("userb@brandtest.com", "Workspace B");

    const createRes = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${tokenA}`)
      .send(validBrandPayload);

    const brandId = createRes.body.data.brand._id;

    const getFromB = await request(app)
      .get(`/api/brands/${brandId}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(getFromB.status).toBe(404);
  });

  it("prevents CONTENT_CREATOR from deleting a brand profile (403)", async () => {
    const creatorToken = await registerUser(
      "creator@brandtest.com",
      "Creator Workspace",
      "CONTENT_CREATOR"
    );

    const createRes = await request(app)
      .post("/api/brands")
      .set("Authorization", `Bearer ${creatorToken}`)
      .send(validBrandPayload);

    const brandId = createRes.body.data.brand._id;

    const deleteRes = await request(app)
      .delete(`/api/brands/${brandId}`)
      .set("Authorization", `Bearer ${creatorToken}`);

    expect(deleteRes.status).toBe(403);
  });
});
