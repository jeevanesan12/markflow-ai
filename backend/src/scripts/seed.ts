import { connectDatabase, disconnectDatabase } from "../config/db";
import { BrandProfile, User, Workspace } from "../models";
import { USER_ROLES } from "../types/auth.types";

const runSeed = async (): Promise<void> => {
  try {
    await connectDatabase();
    console.log("[Seed] Connected to MongoDB");

    const demoSlug = "apex-digital-studio";
    let workspace = await Workspace.findOne({ slug: demoSlug });

    if (!workspace) {
      workspace = await Workspace.create({
        name: "Apex Digital Studio",
        slug: demoSlug,
        plan: "PRO"
      });
      console.log("[Seed] Created demo workspace:", workspace.name);
    }

    const demoUsers = [
      {
        firstName: "Avery",
        lastName: "Morgan",
        email: "admin@markflow.demo",
        password: "DemoPassword123!",
        role: USER_ROLES.ADMIN
      },
      {
        firstName: "Jordan",
        lastName: "Lee",
        email: "manager@markflow.demo",
        password: "DemoPassword123!",
        role: USER_ROLES.MARKETING_MANAGER
      },
      {
        firstName: "Maya",
        lastName: "Patel",
        email: "creator@markflow.demo",
        password: "DemoPassword123!",
        role: USER_ROLES.CONTENT_CREATOR
      }
    ];

    let adminUserId = workspace.ownerId;

    for (const userData of demoUsers) {
      let existing = await User.findOne({ email: userData.email });
      if (!existing) {
        existing = await User.create({
          ...userData,
          workspaceId: workspace._id
        });
        console.log(`[Seed] Created demo user: ${existing.email} (${existing.role})`);
      }
      if (existing.role === USER_ROLES.ADMIN) {
        adminUserId = existing._id;
      }
    }

    if (adminUserId && !workspace.ownerId) {
      workspace.ownerId = adminUserId;
      await workspace.save();
    }

    const existingBrand = await BrandProfile.findOne({
      workspaceId: workspace._id,
      brandName: "NovaCloud Analytics"
    });

    if (!existingBrand && adminUserId) {
      await BrandProfile.create({
        workspaceId: workspace._id,
        createdBy: adminUserId,
        brandName: "NovaCloud Analytics",
        industry: "B2B SaaS & Cloud Intelligence",
        brandDescription:
          "NovaCloud Analytics empowers mid-market engineering and product teams with real-time telemetry, cost observability, and predictive incident alerts.",
        targetAudience:
          "VP of Engineering, DevOps Leads, and SaaS Founders at scaling technology companies (50–500 employees).",
        brandPersonality: ["Authoritative", "Clarity-first", "Pragmatic", "Forward-looking"],
        communicationTone: "Confident, concise, and technically credible without jargon overload",
        preferredWritingStyle:
          "Short scannable paragraphs, concrete metrics, actionable takeaways, and crisp executive hooks",
        productsAndServices: [
          "Real-time Telemetry Pipeline",
          "Cloud Spend Anomaly Detector",
          "SLA Reliability Insights"
        ],
        preferredHashtags: ["#CloudObservability", "#DevOpsLeadership", "#SaaSInfrastructure"],
        prohibitedHashtags: ["#HustleCulture", "#GrowthHack", "#10x"],
        wordsToAvoid: ["synergy", "disruptive", "revolutionary", "cheap"],
        brandWebsite: "https://novacloud.example.com"
      });
      console.log("[Seed] Created demo Brand DNA profile: NovaCloud Analytics");
    }

    console.log("[Seed] Completed successfully");
  } catch (error) {
    console.error("[Seed Error]", error);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

void runSeed();
