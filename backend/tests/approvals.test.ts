import request from "supertest";
import app from "../src/app";
import { User, Workspace } from "../src/models";
import { signAccessToken } from "../src/services/auth.service";

describe("Day 3 Content Approval Workflow & RBAC Edge Cases", () => {
  const createWorkspaceTeam = async (slugSuffix: string) => {
    const adminReg = await request(app).post("/api/auth/register").send({
      firstName: "Avery",
      lastName: "Admin",
      email: `admin-${slugSuffix}@test.com`,
      password: "Password123!",
      workspaceName: `Team ${slugSuffix}`,
      role: "ADMIN"
    });
    const adminToken = adminReg.body.data.token as string;
    const workspaceId = adminReg.body.data.workspace.id as string;

    const workspace = await Workspace.findById(workspaceId);
    expect(workspace).not.toBeNull();

    const manager1 = await User.create({
      firstName: "Jordan",
      lastName: "Manager",
      email: `manager1-${slugSuffix}@test.com`,
      password: "Password123!",
      role: "MARKETING_MANAGER",
      workspaceId: workspace!._id
    });
    const manager2 = await User.create({
      firstName: "Taylor",
      lastName: "ManagerTwo",
      email: `manager2-${slugSuffix}@test.com`,
      password: "Password123!",
      role: "MARKETING_MANAGER",
      workspaceId: workspace!._id
    });
    const creator = await User.create({
      firstName: "Maya",
      lastName: "Creator",
      email: `creator-${slugSuffix}@test.com`,
      password: "Password123!",
      role: "CONTENT_CREATOR",
      workspaceId: workspace!._id
    });

    const manager1Token = signAccessToken({
      userId: manager1._id.toString(),
      email: manager1.email,
      role: "MARKETING_MANAGER",
      workspaceId
    });
    const manager2Token = signAccessToken({
      userId: manager2._id.toString(),
      email: manager2.email,
      role: "MARKETING_MANAGER",
      workspaceId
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
        industry: "SaaS",
        brandDescription: "Cloud telemetry platform for engineering teams.",
        targetAudience: "DevOps Leads",
        brandPersonality: ["Clear"],
        communicationTone: "Concise",
        preferredWritingStyle: "Short paragraphs",
        productsAndServices: ["Telemetry"],
        preferredHashtags: ["#Cloud"],
        prohibitedHashtags: [],
        wordsToAvoid: []
      });

    const brandId = brandRes.body.data.brand._id as string;

    const contentRes = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${creatorToken}`)
      .send({
        brandProfileId: brandId,
        platform: "LINKEDIN",
        title: "Telemetry Best Practices",
        body: "Structured logs and metrics reduce incident triage time significantly."
      });

    return {
      workspaceId,
      adminToken,
      manager1Token,
      manager2Token,
      creatorToken,
      brandId,
      contentId: contentRes.body.data.content._id as string
    };
  };

  it("handles submission, notifications, rejection feedback validation, revision, resubmission, and preserves approval history", async () => {
    const team = await createWorkspaceTeam("flow");

    // 1. Creator submits draft -> IN_REVIEW
    const submitRes = await request(app)
      .post(`/api/approvals/submit/${team.contentId}`)
      .set("Authorization", `Bearer ${team.creatorToken}`)
      .send({ note: "Ready for review" });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.content.status).toBe("IN_REVIEW");
    const approvalIdV1 = submitRes.body.data.approval._id as string;

    // Notifications created for workspace manager
    const mgrNotifRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${team.manager1Token}`);
    expect(mgrNotifRes.status).toBe(200);
    expect(mgrNotifRes.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    // 2. Reject without mandatory feedback fails with 400
    const badReject = await request(app)
      .post(`/api/approvals/${approvalIdV1}/reject`)
      .set("Authorization", `Bearer ${team.manager1Token}`)
      .send({ feedback: "" });
    expect(badReject.status).toBe(400);

    // 3. Manager requests revisions -> REVISION_REQUESTED
    const revRes = await request(app)
      .post(`/api/approvals/${approvalIdV1}/request-revision`)
      .set("Authorization", `Bearer ${team.manager1Token}`)
      .send({ feedback: "Add a specific customer metric in line 1." });
    expect(revRes.status).toBe(200);
    expect(revRes.body.data.content.status).toBe("REVISION_REQUESTED");

    // 4. Creator edits and resubmits -> creates v2 approval preserving v1
    const editRes = await request(app)
      .put(`/api/content/${team.contentId}`)
      .set("Authorization", `Bearer ${team.creatorToken}`)
      .send({
        body: "Teams cut incident triage time by 42% using structured telemetry."
      });
    expect(editRes.status).toBe(200);

    const resubmitRes = await request(app)
      .post(`/api/approvals/${approvalIdV1}/resubmit`)
      .set("Authorization", `Bearer ${team.creatorToken}`)
      .send({ note: "Added 42% metric" });
    expect(resubmitRes.status).toBe(201);
    const approvalIdV2 = resubmitRes.body.data.approval._id as string;
    expect(approvalIdV2).not.toBe(approvalIdV1);
    expect(resubmitRes.body.data.approval.version).toBe(2);

    // 5. Manager approves v2
    const approveRes = await request(app)
      .post(`/api/approvals/${approvalIdV2}/approve`)
      .set("Authorization", `Bearer ${team.manager1Token}`)
      .send({ feedback: "Looks crisp." });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.content.status).toBe("APPROVED");

    // 6. History preserves both v1 and v2 approval records
    const historyRes = await request(app)
      .get(`/api/approvals/history?contentId=${team.contentId}`)
      .set("Authorization", `Bearer ${team.creatorToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.approvals).toHaveLength(2);
    expect(historyRes.body.data.history.length).toBeGreaterThanOrEqual(5);

    // 7. Creator marks notifications as read
    const creatorNotifs = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${team.creatorToken}`);
    expect(creatorNotifs.body.data.unreadCount).toBeGreaterThanOrEqual(2);

    const markAll = await request(app)
      .patch("/api/notifications/read-all")
      .set("Authorization", `Bearer ${team.creatorToken}`);
    expect(markAll.status).toBe(200);

    const afterRead = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${team.creatorToken}`);
    expect(afterRead.body.data.unreadCount).toBe(0);
  });

  it("blocks creator self-approval, direct status bypass, cross-workspace review, and invalidates approval on edit", async () => {
    const teamA = await createWorkspaceTeam("sec-a");
    const teamB = await createWorkspaceTeam("sec-b");

    // Direct status update via PUT /api/content/:id must fail (strict validation)
    const directStatusHack = await request(app)
      .put(`/api/content/${teamA.contentId}`)
      .set("Authorization", `Bearer ${teamA.creatorToken}`)
      .send({ status: "APPROVED" });
    expect(directStatusHack.status).toBe(400);

    // Creator submits
    const submitRes = await request(app)
      .post(`/api/approvals/submit/${teamA.contentId}`)
      .set("Authorization", `Bearer ${teamA.creatorToken}`);
    const approvalId = submitRes.body.data.approval._id as string;

    // Edge Case 1: Creator tries to approve own content -> 403
    const creatorApprove = await request(app)
      .post(`/api/approvals/${approvalId}/approve`)
      .set("Authorization", `Bearer ${teamA.creatorToken}`);
    expect(creatorApprove.status).toBe(403);

    // Edge Case: Manager who submitted own content also cannot self-approve -> 403
    const mgrDraft = await request(app)
      .post("/api/content")
      .set("Authorization", `Bearer ${teamA.manager1Token}`)
      .send({
        brandProfileId: teamA.brandId,
        platform: "FACEBOOK",
        title: "Manager Own Draft",
        body: "Self authored content."
      });
    const mgrSub = await request(app)
      .post(`/api/approvals/submit/${mgrDraft.body.data.content._id}`)
      .set("Authorization", `Bearer ${teamA.manager1Token}`);
    const selfApprove = await request(app)
      .post(`/api/approvals/${mgrSub.body.data.approval._id}/approve`)
      .set("Authorization", `Bearer ${teamA.manager1Token}`);
    expect(selfApprove.status).toBe(403);

    // Edge Case 3: Manager from Workspace B tries to approve Workspace A item -> 404
    const crossWsApprove = await request(app)
      .post(`/api/approvals/${approvalId}/approve`)
      .set("Authorization", `Bearer ${teamB.manager1Token}`);
    expect(crossWsApprove.status).toBe(404);

    // Edge Case 6: Two managers approve same item simultaneously -> one 200, one 409
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/approvals/${approvalId}/approve`)
        .set("Authorization", `Bearer ${teamA.manager1Token}`),
      request(app)
        .post(`/api/approvals/${approvalId}/approve`)
        .set("Authorization", `Bearer ${teamA.manager2Token}`)
    ]);
    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 409]);

    // Edge Case 5: Editing previously approved content invalidates approval back to DRAFT
    const editApproved = await request(app)
      .put(`/api/content/${teamA.contentId}`)
      .set("Authorization", `Bearer ${teamA.creatorToken}`)
      .send({ body: "Edited post copy after approval." });
    expect(editApproved.status).toBe(200);
    expect(editApproved.body.data.content.status).toBe("DRAFT");
  });
});
