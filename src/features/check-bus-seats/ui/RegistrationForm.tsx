"use client";

import type { FormEvent, ReactNode } from "react";
import type { CheckBusSeatsFormData } from "../model/types";
import { useCheckSeats } from "../model/useCheckSeats";

interface RegistrationFormProps {
  formData: CheckBusSeatsFormData;
  timeRangeError: string | null;
  onSuccess: () => void;
  children: ReactNode;
}

export function RegistrationForm({ formData, timeRangeError, onSuccess, children }: RegistrationFormProps) {
  const { isChecking, feedback, startSession } = useCheckSeats();
  const isRange = formData.mode === "range";
  const missing = !formData.departureTerminalCd
    ? "출발 지역과 출발 터미널을 선택하세요."
    : !formData.arrivalTerminalCd
      ? "도착 터미널을 선택하세요."
      : !formData.date
        ? "출발 날짜를 선택하세요."
        : isRange
          ? timeRangeError
            ? "확인할 시간대 범위를 수정하세요."
            : null
          : formData.selectedTimes.length === 0
            ? "확인할 출발 시각을 하나 이상 선택하세요."
            : null;
  const buttonText = isChecking
    ? "감시 등록 중…"
    : missing
      ? "감시 등록"
      : isRange
        ? `${formData.timeRange.start}~${formData.timeRange.end} 감시 등록`
        : `${formData.selectedTimes.length}개 출발 시각 감시 등록`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isChecking || missing) return;
    const registered = await startSession(formData);
    if (registered) onSuccess();
  };

  return (
    <form autoComplete="off" onSubmit={handleSubmit}>
      <fieldset disabled={isChecking} className="mb-5 min-w-0 space-y-5">
        <legend className="sr-only">감시 조건</legend>
        {children}
      </fieldset>

      {missing && (
        <p id="registration-help" className="mb-2 text-sm text-text-secondary">{missing}</p>
      )}
      <button
        type="submit"
        disabled={isChecking || !!missing}
        aria-busy={isChecking}
        aria-describedby={
          feedback?.kind === "error"
            ? "registration-feedback booking-help"
            : missing
              ? "registration-help booking-help"
              : "booking-help"
        }
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-primary px-4 py-3 font-semibold text-white transition-colors enabled:cursor-pointer enabled:hover:bg-green-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary disabled:cursor-not-allowed disabled:bg-cream-bg disabled:text-text-secondary"
      >
        {isChecking && (
          <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
        )}
        {buttonText}
      </button>
      <div id="registration-feedback" role="status">
        {isChecking && (
          <p className="mt-2 text-sm text-text-secondary">
            등록 결과를 확인하는 동안에는 입력을 변경할 수 없습니다.
          </p>
        )}
        {feedback?.kind === "error" && (
          <div className="mt-3 rounded-lg border border-red-accent/25 bg-red-accent/5 p-3 text-sm text-red-accent">
            <p className="font-semibold">감시를 등록하지 못했습니다.</p>
            <p className="mt-1">{feedback.message}</p>
          </div>
        )}
        {feedback?.kind === "success" && (
          <div className="mt-3 rounded-lg border border-green-primary/25 bg-green-primary/5 p-3 text-sm text-green-dark">
            <p className="font-semibold">좌석 감시를 등록했습니다.</p>
            <p className="mt-1 wrap-anywhere">{feedback.message}</p>
            <a
              href="#watch-history"
              className="mt-1 inline-flex min-h-9 items-center rounded-sm font-semibold underline underline-offset-2 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              감시 기록 보기
            </a>
          </div>
        )}
      </div>
      <p id="booking-help" className="mt-2 text-sm text-text-secondary">
        자동 예매는 하지 않습니다. 알림을 받은 뒤 코버스에서 직접 예매하세요.
      </p>
    </form>
  );
}