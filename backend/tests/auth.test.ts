import request from "supertest";
import app from "../src/app";
import { User } from "../src/models";

describe("Authentication & Role Authorization", () => {
  const validUserPayload = {
    firstName: "Avery",
    lastName: "Morgan",
    email: "avery@markflow.test",
    password: "SecurePassword123!",
    workspaceName: "Test Studio",
    role: "ADMIN"
  };

  describe("Registration validation & password hashing", () => {
    it("rejects invalid registration payload with 400 validation errors", async () => {
      const response = await request(app).post("/api/auth/register").send({
        firstName: "A",
        email: "not-an-email",
        password: "short"
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.length).toBeGreaterThan(0);
    });

    it("registers a user, hashes the password with bcrypt, and does not return password", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(validUserPayload);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe(validUserPayload.email);
      expect(response.body.data.user.password).toBeUndefined();

      const storedUser = await User.findOne({ email: validUserPayload.email }).select(
        "+password"
      );
      expect(storedUser).not.toBeNull();
      expect(storedUser!.password).not.toBe(validUserPayload.password);
      expect(storedUser!.password).toMatch(/^\$2[ab]\$/);
      expect(await storedUser!.comparePassword(validUserPayload.password)).toBe(
        true
      );
    });

    it("rejects duplicate email registration with 409", async () => {
      await request(app).post("/api/auth/register").send(validUserPayload);

      const duplicateResponse = await request(app)
        .post("/api/auth/register")
        .send(validUserPayload);

      expect(duplicateResponse.status).toBe(409);
      expect(duplicateResponse.body.success).toBe(false);
    });
  });

  describe("Login validation", () => {
    it("rejects missing or malformed login input with 400", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "invalid-email",
        password: ""
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("rejects wrong password with 401", async () => {
      await request(app).post("/api/auth/register").send(validUserPayload);

      const response = await request(app).post("/api/auth/login").send({
        email: validUserPayload.email,
        password: "WrongPassword999!"
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("logs in successfully and accesses /api/auth/me", async () => {
      await request(app).post("/api/auth/register").send(validUserPayload);

      const loginResponse = await request(app).post("/api/auth/login").send({
        email: validUserPayload.email,
        password: validUserPayload.password
      });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.data.token).toBeDefined();

      const meResponse = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${loginResponse.body.data.token}`);

      expect(meResponse.status).toBe(200);
      expect(meResponse.body.data.user.email).toBe(validUserPayload.email);
      expect(meResponse.body.data.workspace.name).toBe(
        validUserPayload.workspaceName
      );
    });
  });

  describe("Role-based authorization middleware", () => {
    it("returns 401 when accessing protected route without token", async () => {
      const response = await request(app).get("/api/auth/admin-check");
      expect(response.status).toBe(401);
    });

    it("blocks CONTENT_CREATOR from admin-only route with 403", async () => {
      const creatorRegister = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUserPayload,
          email: "creator@markflow.test",
          role: "CONTENT_CREATOR"
        });

      const token = creatorRegister.body.data.token;
      const response = await request(app)
        .get("/api/auth/admin-check")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it("allows ADMIN to access admin-only route", async () => {
      const adminRegister = await request(app)
        .post("/api/auth/register")
        .send(validUserPayload);

      const token = adminRegister.body.data.token;
      const response = await request(app)
        .get("/api/auth/admin-check")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.authorized).toBe(true);
      expect(response.body.data.role).toBe("ADMIN");
    });
  });
});
