import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "@/shared/lib/prisma";
import { parseSearchParams, limitSchema, statusSchema } from "@/shared/lib/api-validation";
import { logger } from "@/shared/lib/logger";

const log = logger.child({ route: "jobs/history" });

const schema = z.object({
  limit: limitSchema,
  status: statusSchema,
  view: z.literal("dashboard").optional(),
});

const ongoingStatuses = ["waiting", "active"];

/**
 * GET /api/jobs/history
 * The dashboard has separate limits for ongoing and ended watches.
 * Requests without the dashboard view keep the newest-first listing.
 */
export async function GET(request: NextRequest) {
  try {
    const parsed = parseSearchParams(schema, request.nextUrl.searchParams);
    if (!parsed.success) return parsed.response;
    const { limit, status, view } = parsed.data;
    const query = {
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { user: { select: { name: true } } },
    } satisfies Prisma.JobHistoryFindManyArgs;

    const jobs =
      view === "dashboard" && !status
        ? (
            // Both groups must see the same state as a watch changes status.
            await prisma.$transaction(
              [
                prisma.jobHistory.findMany({ ...query, where: { status: { in: ongoingStatuses } } }),
                prisma.jobHistory.findMany({ ...query, where: { status: { notIn: ongoingStatuses } } }),
              ],
              { isolationLevel: "RepeatableRead" }
            )
          ).flat()
        : await prisma.jobHistory.findMany({ ...query, where: status ? { status } : {} });

    const parsedJobs = jobs.map((job) => ({
      ...job,
      targetTimes: JSON.parse(job.targetTimes),
      result: job.result ? JSON.parse(job.result) : null,
    }));

    return NextResponse.json({
      success: true,
      jobs: parsedJobs,
      count: parsedJobs.length,
    });
  } catch (error) {
    log.error({ err: error }, "Failed to fetch job history");
    return NextResponse.json(
      { success: false, error: "Failed to fetch job history" },
      { status: 500 }
    );
  }
}
