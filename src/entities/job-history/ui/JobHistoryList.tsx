"use client";

import { JobHistoryItemCard } from "./JobHistoryItem";
import { useJobHistoryContext } from "../model/JobHistoryContext";

export function JobHistoryList() {
  const { jobs, loading, error, refetch } = useJobHistoryContext();

  return (
    <section
      id="watch-history"
      tabIndex={-1}
      aria-labelledby="history-heading"
      className="scroll-mt-4 rounded-2xl border border-beige-light bg-white p-4 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-beige-light pb-4">
        <div className="min-w-0 flex-1 basis-44">
          <h2 id="history-heading" className="text-xl font-semibold text-text-primary">
            감시 기록
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            진행 중인 감시를 먼저 보여드립니다. 종료된 기록은 그 아래에 등록 최신순으로 표시합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={refetch}
          disabled={loading}
          aria-busy={loading}
          className="min-h-10 shrink-0 rounded-lg border border-field-border px-3 text-sm font-medium text-green-dark transition-colors enabled:cursor-pointer enabled:hover:bg-cream-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary disabled:opacity-60"
        >
          {loading ? "새로고침 중…" : "새로고침"}
        </button>
      </div>

      <div role="status">
        {loading && jobs.length === 0 && (
          <p className="mt-4 rounded-lg bg-cream-bg/60 p-4 text-sm text-text-secondary">
            감시 기록을 불러오는 중…
          </p>
        )}
        {error && !loading && (
          <p className="mt-4 rounded-lg bg-red-accent/5 p-4 text-sm text-red-accent">
            감시 기록을 불러오지 못했습니다. 새로고침을 눌러 다시 시도하세요.
            {jobs.length > 0 && " 아래에는 이전 기록이 표시됩니다."}
          </p>
        )}
        {!loading && !error && jobs.length === 0 && (
          <div className="mt-4 rounded-lg bg-cream-bg/60 p-4 text-sm text-text-secondary">
            <p className="font-medium text-text-primary">아직 감시 기록이 없습니다.</p>
            <p className="mt-1">좌석 감시를 등록하면 여기에 표시됩니다.</p>
          </div>
        )}
      </div>

      {jobs.length > 0 && (
        <ul className="divide-y divide-beige-light">
          {jobs.map((job) => (
            <JobHistoryItemCard
              key={job.id}
              job={job}
              onJobCancelled={refetch}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
