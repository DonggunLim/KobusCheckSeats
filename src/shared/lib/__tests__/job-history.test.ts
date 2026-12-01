import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/jobs/history/route";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));

vi.mock("@/shared/lib/prisma", () => ({
  default: {
    jobHistory: { findMany },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  },
}));

function storedJob(id: number, status: string) {
  return { id, status, createdAt: new Date(id * 1_000), targetTimes: "[]", result: null };
}

const recentEnded = Array.from({ length: 20 }, (_, index) =>
  storedJob(index + 3, index === 0 ? "failed" : "cancelled")
);
const jobs = [storedJob(1, "active"), ...recentEnded, storedJob(2, "waiting")];
const recentIds = recentEnded.map(({ id }) => id).reverse();

type JobQuery = {
  take: number;
  where?: { status?: string | { in?: string[]; notIn?: string[] } };
};

findMany.mockImplementation(async ({ take, where }: JobQuery) => {
  const status = where?.status;
  return jobs
    .filter((job) =>
      typeof status === "string"
        ? job.status === status
        : (!status?.in || status.in.includes(job.status)) &&
          !status?.notIn?.includes(job.status)
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, take);
});

async function history(query: string) {
  const response = await GET(new NextRequest(`http://localhost/api/jobs/history?${query}`));
  expect(response.status).toBe(200);
  const body: { jobs: { id: number }[]; count: number } = await response.json();
  return { ids: body.jobs.map(({ id }) => id), count: body.count };
}

describe("job history dashboard", () => {
  it("keeps older ongoing watches ahead of the full set of recent ended records", async () => {
    expect(await history("limit=20&view=dashboard")).toEqual({
      ids: [2, 1, ...recentIds],
      count: 22,
    });
  });

  it("keeps the existing newest-first limit without the dashboard view", async () => {
    expect(await history("limit=20")).toEqual({ ids: recentIds, count: 20 });
  });

  it("does not add unrelated records when a specific status is requested", async () => {
    expect(await history("limit=20&view=dashboard&status=failed")).toEqual({ ids: [3], count: 1 });
  });
});
