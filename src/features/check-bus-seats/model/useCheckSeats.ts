import { useState, useCallback } from "react";
import axios from "axios";
import { useJobHistoryContext } from "@/entities/job-history";
import { filterUpcomingDepartureTimes, getDepartureTimestampKST } from "@/shared/lib/date";
import { getTimeRangeError } from "@/shared/lib/time-range";
import { CheckBusSeatsFormData } from "./types";

type RegistrationFeedback = {
  kind: "success" | "error";
  message: string;
};

export function useCheckSeats() {
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState<RegistrationFeedback | null>(null);
  const { refetch } = useJobHistoryContext();

  const startSession = useCallback(
    async (formData: CheckBusSeatsFormData) => {
      const isRange = formData.mode === "range";
      const selectionError = isRange
        ? getTimeRangeError(
            formData.timeRange,
            getDepartureTimestampKST(formData.date, formData.timeRange.end)
          )
        : formData.selectedTimes.length === 0
          ? "확인할 출발 시각을 다시 선택하세요."
          : filterUpcomingDepartureTimes(formData.selectedTimes, formData.date, Date.now()).length !==
              formData.selectedTimes.length
            ? "이미 지난 출발 시각이 있습니다. 남은 시각을 확인한 뒤 등록하세요."
            : null;
      if (selectionError) {
        setFeedback({ kind: "error", message: selectionError });
        return false;
      }

      setIsChecking(true);
      setFeedback(null);
      try {
        const [year, month, day] = formData.date.split("-");
        const apiPayload = {
          departureCd: formData.departureTerminalCd,
          arrivalCd: formData.arrivalTerminalCd,
          targetYear: Number(year),
          targetMonth: `${parseInt(month)}월`,
          targetDate: day,
          ...(isRange
            ? { targetTimeRange: formData.timeRange }
            : { targetTimes: formData.selectedTimes }),
          keepWatching: formData.keepWatching,
        };

        // 큐에 Job 추가
        await axios.post("/api/queue/job", apiPayload);

        refetch();
        const departureDate = new Intl.DateTimeFormat("ko-KR", {
          dateStyle: "long",
          timeZone: "Asia/Seoul",
        }).format(new Date(formData.date));
        setFeedback({
          kind: "success",
          message: `${formData.departureTerminalNm} → ${formData.arrivalTerminalNm} · ${departureDate}`,
        });
        return true;
      } catch (err) {
        let message = "잠시 후 다시 시도하세요.";
        if (axios.isAxiosError<{ error?: string; details?: unknown }>(err)) {
          const status = err.response?.status;
          const data = err.response?.data;
          if (status === 429) {
            message = "등록 요청이 많습니다. 1분 후 다시 시도하세요.";
          } else if (status === 400) {
            message = data?.details || !data?.error
              ? "출발지, 도착지, 날짜와 시간을 확인한 뒤 다시 등록하세요."
              : data.error;
          } else if (!err.response) {
            message = "서버에 연결하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도하세요.";
          }
        }
        console.error("Job registration failed:", err);
        setFeedback({ kind: "error", message });
        return false;
      } finally {
        setIsChecking(false);
      }
    },
    [refetch]
  );

  return {
    isChecking,
    feedback,
    startSession,
  };
}
