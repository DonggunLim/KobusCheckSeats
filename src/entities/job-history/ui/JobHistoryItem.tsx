"use client";

import { useId, useRef, useState } from "react";
import axios from "axios";
import type { JobHistoryItem } from "../model/types";
import { JOB_CANCEL_REASON_LABEL, NOTIFY_FAILED_MESSAGE, NOTIFY_STATUS } from "@/shared/constants/job";
import { KOBUS, KOBUS_BOOKING_URL } from "@/shared/constants/kobus";
import { toast } from "@/shared/ui/use-toast";

interface JobHistoryItemCardProps {
  job: JobHistoryItem;
  onJobCancelled?: () => void;
}

const STATUS_CONFIG = {
  waiting: {
    color: "bg-cream-bg text-text-primary",
    label: "감시 중 · 다음 확인 대기",
  },
  active: {
    color: "bg-green-primary/10 text-green-dark",
    label: "감시 중 · 좌석 확인 중",
  },
  completed: {
    color: "bg-green-primary/10 text-green-dark",
    label: "좌석 발견",
  },
  failed: {
    color: "bg-red-accent/10 text-red-accent",
    label: "감시 실패",
  },
  cancelled: {
    color: "bg-cream-bg text-text-primary",
    label: "감시 종료",
  },
};

interface ResultSlot {
  time: string;
  remainSeats: string;
  status: string;
  hasSeats: boolean;
}

// result는 워커가 저장한 JSON이라 형식을 확인한 뒤에만 쓴다.
function getResultSlots(result: unknown): ResultSlot[] {
  if (typeof result !== "object" || result === null || !("results" in result)) {
    return [];
  }
  const results: unknown = result.results;
  if (!Array.isArray(results)) {
    return [];
  }
  return results.filter(
    (slot: unknown): slot is ResultSlot =>
      typeof slot === "object" &&
      slot !== null &&
      "hasSeats" in slot &&
      typeof slot.hasSeats === "boolean" &&
      "time" in slot &&
      typeof slot.time === "string" &&
      slot.time.trim().length > 0 &&
      "remainSeats" in slot &&
      typeof slot.remainSeats === "string" &&
      "status" in slot &&
      typeof slot.status === "string"
  );
}

const checkTimeFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function CheckTime({ dateTime }: { dateTime: string }) {
  const timestamp = Date.parse(dateTime);
  return Number.isFinite(timestamp) ? (
    <time dateTime={dateTime} className="tabular-nums">
      {checkTimeFormatter.format(timestamp)}
    </time>
  ) : null;
}

export function JobHistoryItemCard({ job, onJobCancelled }: JobHistoryItemCardProps) {
  const [cancellation, setCancellation] = useState<"idle" | "pending" | "cancelled">("idle");
  const cancelDialog = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const isMonitoring = job.status === "waiting" || job.status === "active";
  const isCancelling = cancellation === "pending";
  const canCancel = isMonitoring && cancellation !== "cancelled";
  const displayStatus = isMonitoring && cancellation === "cancelled" ? "cancelled" : job.status;
  const status = STATUS_CONFIG[displayStatus];
  const resultSlots = canCancel || job.status === "completed" ? getResultSlots(job.result) : [];
  const availableResults = resultSlots.filter((slot) => slot.hasSeats);
  const notificationFailed = job.notifyStatus === NOTIFY_STATUS.FAILED;
  const checkError = notificationFailed && job.error === NOTIFY_FAILED_MESSAGE ? null : job.error;
  const resultTimestamp = typeof job.result?.timestamp === "string" ? job.result.timestamp : null;
  const schedule =
    job.timeRangeStart && job.timeRangeEnd
      ? `${job.timeRangeStart}~${job.timeRangeEnd} 출발 전체`
      : job.targetTimes.join(", ");

  const openCancelDialog = () => {
    const dialog = cancelDialog.current;
    if (!dialog || dialog.open) return;
    dialog.returnValue = "";
    dialog.showModal();
  };

  const handleCancel = async () => {
    if (!canCancel || isCancelling) return;
    setCancellation("pending");
    try {
      await axios.delete(`/api/queue/job`, {
        params: { jobId: job.jobId },
      });
      setCancellation("cancelled");
      onJobCancelled?.();
    } catch (error) {
      setCancellation("idle");
      console.error("Job cancellation failed:", error);
      toast({
        title: "감시 취소에 실패했습니다",
        description: "새로고침으로 상태를 확인한 뒤 다시 시도해 주세요.",
        variant: "destructive",
      });
    }
  };
  return (
    <li className="py-4 last:pb-0">
      <div className="flex items-start gap-4">
        {/* 좌측: 정보 */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* 노선 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-text-secondary min-w-10 shrink-0">노선</span>
            <h3 className="min-w-0 font-semibold text-text-primary wrap-anywhere">
              {job.departure} → {job.arrival}
            </h3>
            {job.user?.name && (
              <span className="min-w-0 text-xs text-text-secondary wrap-anywhere">({job.user.name} 님)</span>
            )}
          </div>

          <p className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status.color}`}>
            {displayStatus === "active" && (
              <span
                aria-hidden="true"
                className="size-3 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
              />
            )}
            {status.label}
          </p>

          {/* Monitored schedule */}
          <div className="flex items-start gap-2">
            <span className="text-xs text-text-secondary min-w-10 shrink-0">일정</span>
            <span className="text-sm text-text-primary min-w-0 break-words">
              {job.targetMonth} {job.targetDate}일 {schedule}
              {job.keepWatching && (
                <span className="ml-2 rounded bg-green-primary/10 px-1.5 py-0.5 text-[11px] text-green-dark">
                  계속 감시
                </span>
              )}
            </span>
          </div>

          {canCancel && (
            <div className="space-y-1 rounded-lg bg-cream-bg/60 p-3 text-sm text-text-primary">
              {job.lastCheckedAt && (
                <p className="text-xs text-text-secondary">
                  최근 조회 시도{" "}
                  {/* The database stores the Seoul wall clock with a UTC suffix. */}
                  <CheckTime dateTime={job.lastCheckedAt.replace(/Z$/, "+09:00")} />
                </p>
              )}
              {checkError && (
                <p className="wrap-anywhere text-xs text-red-accent">조회 오류: {checkError}</p>
              )}
              {resultSlots.length > 0 ? (
                <>
                  <p className="font-medium">
                    마지막 성공 결과
                    {resultTimestamp && (
                      <> · <CheckTime dateTime={resultTimestamp} /></>
                    )}
                  </p>
                  <p className={availableResults.length > 0 ? "font-semibold text-green-dark" : "text-text-secondary"}>
                    {availableResults.length > 0
                      ? `빈자리 있는 차량 ${availableResults.length}대`
                      : "확인된 빈자리 없음"}
                  </p>
                  <details className="text-xs">
                    <summary className="w-fit cursor-pointer rounded-sm py-3 font-medium text-green-dark underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2">
                      출발 시각별 결과
                    </summary>
                    <ul className="space-y-1 border-t border-beige-light pt-2 tabular-nums">
                      {resultSlots.map((slot, index) => (
                        <li key={`${slot.time}-${index}`} className={slot.hasSeats ? "font-semibold text-green-dark" : undefined}>
                          {slot.time} · {slot.hasSeats ? `잔여 ${slot.remainSeats}` : slot.status}
                        </li>
                      ))}
                    </ul>
                  </details>
                </>
              ) : (
                <p className="text-text-secondary">아직 확인된 좌석 결과가 없습니다.</p>
              )}
            </div>
          )}

          {job.status === "completed" && (
            <div className="flex items-start gap-2">
              <span className="text-xs text-text-secondary min-w-10 shrink-0">발견</span>
              <div className="text-xs text-text-primary min-w-0 break-words space-y-1">
                {availableResults.length > 0 ? (
                  <ul className="space-y-1">
                    {availableResults.map((slot, index) => (
                      <li key={`${slot.time}-${index}`}>
                        {slot.time} · 잔여 {slot.remainSeats}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>이 기록에는 표시할 시간·좌석 상세 정보가 없습니다.</p>
                )}
              </div>
            </div>
          )}

          {(job.status === "completed" || (canCancel && availableResults.length > 0)) && (
            <div className="space-y-1 text-xs text-text-secondary">
              <p>발견 당시 잔여석입니다. 현재 좌석은 예매 화면에서 다시 확인하세요.</p>
              {availableResults.some((slot) => slot.status === KOBUS.STATUS.DEPARTING_SOON) && (
                <p>출발 임박 차량은 고속버스 앱에서만 예매할 수 있습니다.</p>
              )}
              <a
                href={KOBUS_BOOKING_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center rounded-md border border-field-border px-3 text-sm font-medium text-green-dark hover:bg-cream-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
              >
                코버스 예매 페이지 (새 탭)
              </a>
            </div>
          )}

          {notificationFailed && (
            <div className="rounded-lg bg-red-accent/5 p-3 text-sm text-red-accent">
              <p className="font-semibold">텔레그램 전송 실패</p>
              <p className="mt-1">
                {canCancel
                  ? "다음 조회에서도 빈자리가 있으면 알림 전송을 다시 시도합니다."
                  : "감시가 끝나 알림을 다시 보내지 않습니다."}
              </p>
            </div>
          )}

          {job.status === "failed" && checkError && (
            <div className="flex items-start gap-2">
              <span className="text-xs text-text-secondary min-w-10 shrink-0">오류</span>
              <p className="min-w-0 text-xs text-red-accent wrap-anywhere">{checkError}</p>
            </div>
          )}
          {job.status === "cancelled" && job.reason && (
            <div className="flex items-start gap-2">
              <span className="text-xs text-text-secondary min-w-10 shrink-0">사유</span>
              <div className="text-xs text-text-secondary min-w-0 break-words">
                {JOB_CANCEL_REASON_LABEL[job.reason]}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Registration metadata and cancellation */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full text-xs mt-2 pr-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-text-secondary">등록</span>
            <span className="text-text-primary">{job.createdAt.split("T")[0]}</span>
          </div>
          {job.retryCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-text-secondary">조회</span>
              <span className="text-orange-accent font-medium">{job.retryCount}회</span>
            </div>
          )}
          {job.notifiedCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-text-secondary">텔레그램 전송</span>
              <span className="text-green-dark font-medium">{job.notifiedCount}회</span>
            </div>
          )}
        </div>
        {/* 취소 버튼 */}
        {canCancel && (
          <button
            type="button"
            onClick={openCancelDialog}
            disabled={isCancelling}
            aria-haspopup="dialog"
            aria-label={`${job.departure} → ${job.arrival} ${job.targetMonth} ${job.targetDate}일 ${schedule} ${isCancelling ? "감시 취소 중" : "감시 취소"}`}
            className="min-h-9 rounded px-2 text-sm font-medium text-red-accent enabled:cursor-pointer enabled:hover:bg-red-accent/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-accent disabled:opacity-50"
          >
            {isCancelling ? "취소 중…" : "감시 취소"}
          </button>
        )}
      </div>
      <div role="status">
        {isCancelling && (
          <p className="mt-2 text-sm text-text-secondary">감시 취소 요청을 처리 중입니다.</p>
        )}
        {cancellation === "cancelled" && displayStatus === "cancelled" && (
          <p className="mt-2 text-sm font-medium text-green-dark">감시를 취소했습니다.</p>
        )}
      </div>

      {canCancel && (
        <dialog
          ref={cancelDialog}
          aria-labelledby={`${dialogId}-title`}
          aria-describedby={`${dialogId}-description`}
          onClose={(event) => {
            if (event.currentTarget.returnValue === "stop") void handleCancel();
          }}
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overscroll-contain rounded-2xl border border-beige-light bg-white p-5 text-text-primary shadow-lg backdrop:bg-black/40"
        >
          <h3 id={`${dialogId}-title`} className="text-lg font-semibold">이 감시를 취소할까요?</h3>
          <div id={`${dialogId}-description`} className="mt-3 space-y-2 text-sm text-text-secondary">
            <p className="wrap-anywhere rounded-lg bg-cream-bg/60 p-3">
              <strong className="block text-text-primary">{job.departure} → {job.arrival}</strong>
              <span className="mt-1 block tabular-nums">
                {job.targetMonth} {job.targetDate}일 · {schedule}
              </span>
            </p>
            <p>이 노선과 시간에 대한 좌석 확인과 알림을 중단합니다.</p>
          </div>
          <form method="dialog" className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="submit"
              value="keep"
              className="min-h-11 rounded-lg border border-field-border px-4 text-sm font-medium text-green-dark hover:bg-cream-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
            >
              감시 유지
            </button>
            <button
              type="submit"
              value="stop"
              className="min-h-11 rounded-lg bg-red-accent px-4 text-sm font-semibold text-white hover:bg-red-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-accent"
            >
              감시 취소
            </button>
          </form>
        </dialog>
      )}
    </li>
  );
}
