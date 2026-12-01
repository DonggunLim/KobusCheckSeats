"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { filterUpcomingDepartureTimes, getDepartureTimestampKST, getTodayDate } from "@/shared/lib/date";
import { getTimeRangeError } from "@/shared/lib/time-range";
import type {
  CheckBusSeatsFormData,
  TimeSelectionMode,
} from "@/features/check-bus-seats/model/types";
import type { TimeRange } from "@/shared/types/bus-check.types";

function createInitialFormData(): CheckBusSeatsFormData {
  return {
    departureTerminalCd: "",
    departureTerminalNm: "",
    arrivalTerminalCd: "",
    arrivalTerminalNm: "",
    date: getTodayDate(),
    mode: "times",
    selectedTimes: [],
    timeRange: { start: "00:00", end: "24:00" },
    keepWatching: false,
  };
}

const MINUTE_MS = 60_000;

function useDepartureCutoff(date: string) {
  const dayStart = date ? getDepartureTimestampKST(date, "00:00") : NaN;
  const dayEnd = dayStart + 24 * 60 * MINUTE_MS;
  const subscribe = useCallback(
    (onChange: () => void) => {
      let timer: number | undefined;
      if (Number.isFinite(dayStart)) {
        const schedule = () => {
          const now = Date.now();
          if (now >= dayEnd) return;
          const nextMinute = (Math.floor(now / MINUTE_MS) + 1) * MINUTE_MS;
          const delay = Math.max(dayStart, nextMinute) - now;
          timer = window.setTimeout(() => {
            onChange();
            schedule();
          }, Math.min(delay, 2 ** 31 - 1));
        };
        schedule();
      }
      return () => window.clearTimeout(timer);
    },
    [dayStart, dayEnd]
  );

  return useSyncExternalStore(
    subscribe,
    () => {
      if (!Number.isFinite(dayStart)) return null;
      const minute = Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
      return minute < dayStart ? null : Math.min(minute, dayEnd);
    },
    () => null
  );
}

export function useSearchPanel() {
  const [resetKey, setResetKey] = useState(0);
  const [formData, setFormData] = useState<CheckBusSeatsFormData>(createInitialFormData);
  const departureCutoff = useDepartureCutoff(
    formData.departureTerminalCd && formData.arrivalTerminalCd ? formData.date : ""
  );
  const upcomingTimes = formData.mode === "times"
    ? filterUpcomingDepartureTimes(formData.selectedTimes, formData.date, departureCutoff)
    : formData.selectedTimes;
  const expiredSelectionCount = formData.selectedTimes.length - upcomingTimes.length;
  const timeRangeError = formData.mode === "range"
    ? getTimeRangeError(
        formData.timeRange,
        getDepartureTimestampKST(formData.date, formData.timeRange.end),
        departureCutoff ?? Number.NEGATIVE_INFINITY
      )
    : null;

  // 노선 변경 핸들러
  const handleRouteChange = (route: {
    departureTerminalCd: string;
    departureTerminalNm: string;
    arrivalTerminalCd: string;
    arrivalTerminalNm: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      ...route,
      selectedTimes: [], // 노선 변경시 선택된 시간 초기화
    }));
  };

  // 시간 변경 핸들러
  const handleTimesChange = (times: string[]) => {
    setFormData((prev) => ({
      ...prev,
      selectedTimes: times,
    }));
  };

  const handleModeChange = (mode: TimeSelectionMode) => {
    setFormData((prev) => ({ ...prev, mode }));
  };

  const handleTimeRangeChange = (timeRange: TimeRange) => {
    setFormData((prev) => ({ ...prev, timeRange }));
  };

  const handleKeepWatchingChange = (keepWatching: boolean) => {
    setFormData((prev) => ({ ...prev, keepWatching }));
  };

  // 날짜 변경 핸들러
  const handleDateChange = (date: string) => {
    const today = getTodayDate();
    if (date < today) {
      return;
    }
    // 날짜마다 배차가 다르므로 이전 날짜에서 고른 시간은 버린다.
    setFormData((prev) =>
      prev.date === date ? prev : { ...prev, date, selectedTimes: [] }
    );
  };

  // 폼 리셋 핸들러
  const resetForm = () => {
    setFormData(createInitialFormData());
    setResetKey((prev) => prev + 1); // key 변경으로 RouteSelector 강제 리마운트
  };

  return {
    formData: expiredSelectionCount > 0 ? { ...formData, selectedTimes: upcomingTimes } : formData,
    departureCutoff,
    expiredSelectionCount,
    timeRangeError,
    resetKey,
    handleRouteChange,
    handleTimesChange,
    handleModeChange,
    handleTimeRangeChange,
    handleKeepWatchingChange,
    handleDateChange,
    resetForm,
  };
}
