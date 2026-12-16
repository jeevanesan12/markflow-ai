import request from "supertest";
import app from "../src/app";

describe("GET /api/health", () => {
  it("returns 200 with application, API, and connected database status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      status: "ok",
      api: "available",
      database: "connected"
    });
    expect(response.body.data.timestamp).toBeDefined();
    expect(JSON.stringify(response.body)).not.toContain(process.env.JWT_SECRET);
  });

  it("returns 404 for unknown API routes", async () => {
    const response = await request(app).get("/api/nonexistent-route");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
