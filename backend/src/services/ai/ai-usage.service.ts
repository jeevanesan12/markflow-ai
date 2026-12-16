import mongoose from "mongoose";
import { AIUsageLog } from "../../models";

export const getAiUsageSummary = async (params: {
  workspaceId: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}) => {
  const workspaceObjectId = new mongoose.Types.ObjectId(params.workspaceId);
  const match: Record<string, unknown> = { workspaceId: workspaceObjectId };

  if (params.startDate || params.endDate) {
    const createdAt: Record<string, Date> = {};
    if (params.startDate) createdAt.$gte = new Date(params.startDate);
    if (params.endDate) {
      const end = new Date(params.endDate);
      end.setHours(23, 59, 59, 999);
      createdAt.$lte = end;
    }
    match.createdAt = createdAt;
  }

  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 25));
  const skip = (page - 1) * limit;

  const [totalsAgg, byFeature, byUser, logs, totalLogs] = await Promise.all([
    AIUsageLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          successfulRequests: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, 1, 0] }
          },
          failedRequests: {
            $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] }
          },
          groqRequests: {
            $sum: { $cond: [{ $eq: ["$provider", "groq"] }, 1, 0] }
          },
          fallbackRequests: {
            $sum: { $cond: [{ $eq: ["$provider", "fallback"] }, 1, 0] }
          },
          inputTokens: { $sum: { $ifNull: ["$inputTokens", 0] } },
          outputTokens: { $sum: { $ifNull: ["$outputTokens", 0] } },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
          requestsWithTokenUsage: {
            $sum: { $cond: [{ $ne: ["$totalTokens", null] }, 1, 0] }
          },
          estimatedCost: { $sum: { $ifNull: ["$estimatedCost", 0] } },
          costConfiguredCount: {
            $sum: { $cond: ["$isCostConfigured", 1, 0] }
          }
        }
      }
    ]),
    AIUsageLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$feature",
          requests: { $sum: 1 },
          successful: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, 1, 0] }
          },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } }
        }
      },
      { $sort: { requests: -1 } }
    ]),
    AIUsageLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$userId",
          requests: { $sum: 1 },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          userId: "$_id",
          requests: 1,
          totalTokens: 1,
          name: {
            $cond: [
              { $ifNull: ["$user", false] },
              { $concat: ["$user.firstName", " ", "$user.lastName"] },
              "System / Workspace"
            ]
          },
          email: "$user.email"
        }
      },
      { $sort: { requests: -1 } }
    ]),
    AIUsageLog.find(match)
      .populate("userId", "firstName lastName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AIUsageLog.countDocuments(match)
  ]);

  const rawTotals = totalsAgg[0] || {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    groqRequests: 0,
    fallbackRequests: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    requestsWithTokenUsage: 0,
    estimatedCost: 0,
    costConfiguredCount: 0
  };

  return {
    summary: {
      totalRequests: rawTotals.totalRequests,
      successfulRequests: rawTotals.successfulRequests,
      failedRequests: rawTotals.failedRequests,
      groqRequests: rawTotals.groqRequests,
      fallbackRequests: rawTotals.fallbackRequests,
      inputTokens:
        rawTotals.requestsWithTokenUsage > 0 ? rawTotals.inputTokens : null,
      outputTokens:
        rawTotals.requestsWithTokenUsage > 0 ? rawTotals.outputTokens : null,
      totalTokens:
        rawTotals.requestsWithTokenUsage > 0 ? rawTotals.totalTokens : null,
      estimatedCostUsd:
        rawTotals.costConfiguredCount > 0
          ? Number(rawTotals.estimatedCost.toFixed(6))
          : null,
      costPricingConfigured: rawTotals.costConfiguredCount > 0
    },
    byFeature: byFeature.map((f) => ({
      feature: f._id as string,
      requests: f.requests as number,
      successful: f.successful as number,
      totalTokens: f.totalTokens as number
    })),
    byUser,
    logs,
    pagination: {
      page,
      limit,
      total: totalLogs,
      totalPages: Math.max(1, Math.ceil(totalLogs / limit))
    }
  };
};
