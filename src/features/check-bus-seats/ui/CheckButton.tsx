"use client";

import { CheckBusSeatsFormData } from "../model/types";
import { useCheckSeats } from "../model/useCheckSeats";

interface CheckButtonProps {
  formData: CheckBusSeatsFormData;
  disabled?: boolean;
  onSuccess?: () => void;
}

export function CheckButton({ formData, disabled, onSuccess }: CheckButtonProps) {
  const { isChecking, startSession } = useCheckSeats();
  const isRange = formData.mode === "range";
  const missing = !formData.departureTerminalCd
    ? "출발 지역과 출발 터미널을 선택하세요."
    : !formData.arrivalTerminalCd
      ? "도착 터미널을 선택하세요."
      : !formData.date
        ? "출발 날짜를 선택하세요."
        : isRange
          ? formData.timeRange.start > formData.timeRange.end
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

  const handleClick = async () => {
    const registered = await startSession(formData);
    if (registered) onSuccess?.();
  };

  return (
    <div className="w-full">
      {missing && (
        <p id="registration-help" className="mb-2 text-sm text-text-secondary">{missing}</p>
      )}
      <button
        onClick={handleClick}
        type="button"
        disabled={disabled || isChecking || !!missing}
        aria-busy={isChecking}
        aria-describedby={missing ? "registration-help booking-help" : "booking-help"}
        className="w-full rounded-lg bg-green-primary px-4 py-3 font-semibold text-white transition-colors enabled:cursor-pointer enabled:hover:bg-green-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary disabled:cursor-not-allowed disabled:bg-cream-bg disabled:text-text-secondary"
      >
        {buttonText}
      </button>
      <p id="booking-help" className="mt-2 text-sm text-text-secondary">
        자동 예매는 하지 않습니다. 알림을 받은 뒤 코버스에서 직접 예매하세요.
      </p>
    </div>
  );
}
