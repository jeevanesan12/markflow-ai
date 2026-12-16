import request from "supertest";
import app from "../src/app";
import { Content, ScheduledPost, User, Workspace } from "../src/models";
import { signAccessToken } from "../src/services/auth.service";
import { MockPublisherProvider } from "../src/services/publishing/mock-publisher";
import {
  IPublisherProvider,
  PublishingError
} from "../src/services/publishing/publishing.interface";
import { publishingService } from "../src/services/publishing/publishing.service";
import { processDueJobs } from "../src/services/scheduling/publishing-queue.service";

describe("Day 3 Persistent Scheduling Engine, Timezones, Retries & Calendar", () => {
  afterEach(() => {
    publishingService.setProvider(new MockPublisherProvider());
  });

  const setupApprovedContent = async (suffix: string) => {
    const adminReg = await request(app).post("/api/auth/register").send({
      firstName: "Avery",
      lastName: "Admin",
      email: `sched-admin-${suffix}@test.com`,
      password: "Password123!",
      workspaceName: `Sched Team ${suffix}`,
      role: "ADMIN"
    });
    const adminToken = adminReg.body.data.token as string;
    const workspaceId = adminReg.body.data.workspace.id as string;
    const workspace = await Workspace.findById(workspaceId);

    const creator = await User.create({
      firstName: "Maya",
      lastName: "Creator",
      email: `sched-creator-${suffix}@test.com`,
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
        brandName: "PulseOps",
        industry: "DevTools",
        brandDescription: "Automated CI/CD workflows for engineering teams.",
        targetAudience: "DevOps Engineers",
        brandPersonality: ["Direct"],
        communicationTone: "Clear",
        preferredWritingStyle: "Short bullets",
        productsAndServices: ["CI Runner"],
        preferredHashtags: ["#DevOps"],
        prohibitedHashtags: [],
        wordsToAvoid: []
      });
    const brandId = brandRes.body.data.brand._id as string;

    const draftRes = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({
        brandProfileId: brandId,
        platform: "LINKEDIN",
        title: "Scheduled Release Notes",
        body: "Automated deployment checks shipped today."
      });
    const contentId = draftRes.body.data.content._id as string;

    // Submit & approve via admin
    const subRes = await request(app)
      .post(`/api/approvals/submit/${contentId}`)
      .set("Authorization", `Bearer ${creatorToken}`);
    const approvalId = subRes.body.data.approval._id as string;

    await request(app)
      .post(`/api/approvals/${approvalId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`);

    return { adminToken, creatorToken, brandId, contentId };
  };

  it("prevents scheduling draft or rejected content, prevents duplicates, and handles timezone conversions", async () => {
    const env = await setupApprovedContent("rules");

    // Draft item cannot be scheduled
    const draftRes = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${env.creatorToken}`)
      .send({
        brandProfileId: env.brandId,
        platform: "INSTAGRAM",
        title: "Unapproved Draft",
        body: "Draft copy."
      });
    const draftId = draftRes.body.data.content._id as string;

    // Edge Case 2: Creator attempts to schedule draft -> 403
    const creatorSched = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.creatorToken}`)
      .send({
        contentId: draftId,
        scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
        timezone: "UTC"
      });
    expect(creatorSched.status).toBe(403);

    // Admin attempting to schedule DRAFT -> 400
    const adminSchedDraft = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: draftId,
        scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
        timezone: "UTC"
      });
    expect(adminSchedDraft.status).toBe(400);

    // Edge Case 4: Rejected content cannot be scheduled -> 400
    const subRej = await request(app)
      .post(`/api/approvals/submit/${draftId}`)
      .set("Authorization", `Bearer ${env.creatorToken}`);
    await request(app)
      .post(`/api/approvals/${subRej.body.data.approval._id}/reject`)
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({ feedback: "Off brand" });

    const schedRejected = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: draftId,
        scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
        timezone: "UTC"
      });
    expect(schedRejected.status).toBe(400);

    // Edge Case 12: Schedule crossing timezone boundary (Asia/Kolkata UTC+05:30)
    const futureYear = new Date().getUTCFullYear() + 1;
    const localSlot = `${futureYear}-01-15T01:00`; // 01:00 IST = previous day 19:30 UTC
    const schedOk = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: env.contentId,
        scheduledAt: localSlot,
        timezone: "Asia/Kolkata"
      });

    expect(schedOk.status).toBe(201);
    expect(schedOk.body.data.scheduledPost.timezone).toBe("Asia/Kolkata");
    expect(schedOk.body.data.scheduledPost.scheduledAt).toBe(
      `${futureYear - 1}-12-31T19:30:00.000Z`.replace(
        `${futureYear - 1}-12-31`,
        `${futureYear}-01-14`
      )
    );

    // Edge Case 7: Duplicate scheduling prevented -> 409
    const dupSched = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: env.contentId,
        scheduledAt: new Date(Date.now() + 7200_000).toISOString(),
        timezone: "UTC"
      });
    expect(dupSched.status).toBe(409);

    // Calendar API returns real MongoDB data
    const calRes = await request(app)
      .get("/api/calendar?platform=LINKEDIN&timezone=Asia/Kolkata")
      .set("Authorization", `Bearer ${env.adminToken}`);
    expect(calRes.status).toBe(200);
    expect(calRes.body.data.scheduledPosts.length).toBeGreaterThanOrEqual(1);
  });

  it("processes due jobs from MongoDB (surviving restart), supports cancellation, and handles transient retry vs permanent failure", async () => {
    const env = await setupApprovedContent("queue");
    const futureIso = new Date(Date.now() + 3600_000).toISOString();

    const schedRes = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: env.contentId,
        scheduledAt: futureIso,
        timezone: "UTC"
      });
    const jobId = schedRes.body.data.scheduledPost._id as string;

    // Edge Case 11: Cancellation works
    const cancelRes = await request(app)
      .patch(`/api/schedule/${jobId}/cancel`)
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({ reason: "Hold for product update" });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.scheduledPost.status).toBe("CANCELLED");

    // Re-approve & schedule a fresh job for transient -> success retry testing
    const draft2 = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${env.creatorToken}`)
      .send({
        brandProfileId: env.brandId,
        platform: "FACEBOOK",
        title: "Retry Test Post",
        body: "Testing transient retry recovery."
      });
    const c2Id = draft2.body.data.content._id as string;
    const s2 = await request(app)
      .post(`/api/approvals/submit/${c2Id}`)
      .set("Authorization", `Bearer ${env.creatorToken}`);
    await request(app)
      .post(`/api/approvals/${s2.body.data.approval._id}/approve`)
      .set("Authorization", `Bearer ${env.adminToken}`);

    const sched2 = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: c2Id,
        scheduledAt: new Date(Date.now() + 10_000).toISOString(),
        timezone: "UTC"
      });
    const job2Id = sched2.body.data.scheduledPost._id as string;

    // Edge Case 8 & 9: Simulate job becoming due after server restart, with transient provider error
    await ScheduledPost.findByIdAndUpdate(job2Id, {
      $set: { scheduledAt: new Date(Date.now() - 1000) }
    });

    const transientProvider: IPublisherProvider = {
      providerName: "mock-transient",
      isSimulated: true,
      async publish() {
        throw new PublishingError("Temporary network timeout", true, "TIMEOUT");
      },
      async validateConnection() {
        return {
          connected: true,
          providerName: "mock-transient",
          isSimulated: true,
          details: "ok"
        };
      },
      async getPublishingStatus(id: string) {
        return {
          externalPostId: id,
          providerName: "mock-transient",
          isSimulated: true,
          status: "FAILED"
        };
      }
    };
    publishingService.setProvider(transientProvider);

    const retryRun = await processDueJobs("test-worker");
    expect(retryRun.processed).toBe(1);
    expect(retryRun.retried).toBe(1);

    const jobAfterRetry = await ScheduledPost.findById(job2Id);
    expect(jobAfterRetry?.status).toBe("SCHEDULED");
    expect(jobAfterRetry?.attempts).toBe(1);
    expect(jobAfterRetry?.nextRetryAt).toBeDefined();

    // Restore working mock publisher and advance nextRetryAt to due -> publishes cleanly
    publishingService.setProvider(new MockPublisherProvider());
    await ScheduledPost.findByIdAndUpdate(job2Id, {
      $set: { nextRetryAt: new Date(Date.now() - 1000) }
    });

    const successRun = await processDueJobs("test-worker");
    expect(successRun.published).toBe(1);

    const publishedJob = await ScheduledPost.findById(job2Id);
    const publishedContent = await Content.findById(c2Id);
    expect(publishedJob?.status).toBe("PUBLISHED");
    expect(publishedJob?.providerName).toBe("mock-publisher");
    expect(publishedContent?.status).toBe("PUBLISHED");

    // Edge Case 10: Permanent failure does not retry indefinitely
    const draft3 = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${env.creatorToken}`)
      .send({
        brandProfileId: env.brandId,
        platform: "INSTAGRAM",
        title: "Permanent Fail Post",
        body: "Testing permanent failure."
      });
    const c3Id = draft3.body.data.content._id as string;
    const s3 = await request(app)
      .post(`/api/approvals/submit/${c3Id}`)
      .set("Authorization", `Bearer ${env.creatorToken}`);
    await request(app)
      .post(`/api/approvals/${s3.body.data.approval._id}/approve`)
      .set("Authorization", `Bearer ${env.adminToken}`);
    const sched3 = await request(app)
      .post("/api/schedule")
      .set("Authorization", `Bearer ${env.adminToken}`)
      .send({
        contentId: c3Id,
        scheduledAt: new Date(Date.now() + 10_000).toISOString(),
        timezone: "UTC"
      });
    const job3Id = sched3.body.data.scheduledPost._id as string;

    await ScheduledPost.findByIdAndUpdate(job3Id, {
      $set: { scheduledAt: new Date(Date.now() - 1000) }
    });

    publishingService.setProvider({
      providerName: "mock-permanent-fail",
      isSimulated: true,
      async publish() {
        throw new PublishingError("Invalid media format", false, "BAD_PAYLOAD");
      },
      async validateConnection() {
        return {
          connected: false,
          providerName: "mock-permanent-fail",
          isSimulated: true,
          details: "err"
        };
      },
      async getPublishingStatus(id: string) {
        return {
          externalPostId: id,
          providerName: "mock-permanent-fail",
          isSimulated: true,
          status: "FAILED"
        };
      }
    });

    const failRun = await processDueJobs("test-worker");
    expect(failRun.failed).toBe(1);

    const failedJob = await ScheduledPost.findById(job3Id);
    const failedContent = await Content.findById(c3Id);
    expect(failedJob?.status).toBe("FAILED");
    expect(failedJob?.attempts).toBe(1);
    expect(failedContent?.status).toBe("FAILED");
  });
});
