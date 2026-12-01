"use client";

import { useState } from "react";
import { useAvailableTimes } from "../model/useAvailableTimes";
import { useTimeSelector } from "../model/useTimeSelector";
import type { TimeSeatSummary } from "../model/types";
import type { TimeRange, TimeSelectionMode } from "@/shared/types/bus-check.types";

interface TimeSelectorProps {
  departureTerminalCd: string;
  arrivalTerminalCd: string;
  selectedDate: string;
  departureCutoff: number | null;
  mode: TimeSelectionMode;
  onModeChange: (mode: TimeSelectionMode) => void;
  selectedTimes: string[];
  expiredSelectionCount: number;
  onTimesChange: (times: string[]) => void;
  timeRange: TimeRange;
  timeRangeError: string | null;
  onTimeRangeChange: (range: TimeRange) => void;
}

// 30분 단위 00:00~24:00 (코버스는 자정 출발을 "24:00"으로 표시한다)
const RANGE_OPTIONS = Array.from({ length: 49 }, (_, index) => {
  const minutes = index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

const TIME_WINDOWS = [
  { start: "00:00", end: "05:59", label: "새벽" },
  { start: "06:00", end: "11:59", label: "오전" },
  { start: "12:00", end: "17:59", label: "오후" },
  { start: "18:00", end: "24:00", label: "저녁·밤" },
] as const;

const TIME_FILTER_THRESHOLD = 12;

export function TimeSelector({
  departureTerminalCd,
  arrivalTerminalCd,
  selectedDate,
  departureCutoff,
  mode,
  onModeChange,
  selectedTimes,
  expiredSelectionCount,
  onTimesChange,
  timeRange,
  timeRangeError,
  onTimeRangeChange,
}: TimeSelectorProps) {
  const { availableTimes, hasScheduledDepartures, loading, error, seats, checkedAt, retry } =
    useAvailableTimes(departureTerminalCd, arrivalTerminalCd, selectedDate, departureCutoff);

  const hasRoute = !!(departureTerminalCd && arrivalTerminalCd);
  const checkedAtText = checkedAt ? `잔여석은 ${formatKSTTime(checkedAt)} 기준입니다. ` : "";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-text-primary">확인할 시간대</h3>
        <div role="group" aria-label="시간 선택 방식" className="flex rounded-lg bg-cream-bg p-1 text-sm">
          {(
            [
              ["times", "출발 시각 선택"],
              ["range", "시간대 범위"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => onModeChange(value)}
              disabled={!hasRoute}
              className={`min-h-10 rounded-md px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary disabled:opacity-60 ${
                mode === value
                  ? "bg-green-primary text-white"
                  : "text-text-primary enabled:hover:bg-beige-light"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div role="status">
        {!hasRoute ? (
          <p className="rounded-lg bg-cream-bg/60 p-3 text-sm text-text-secondary">
            출발 터미널과 도착 터미널을 선택하면 운행 시간을 확인할 수 있습니다.
          </p>
        ) : loading ? (
          <p className="rounded-lg bg-cream-bg/60 p-3 text-sm text-text-secondary">
            운행 시간 조회 중…
          </p>
        ) : error ? (
          <p className="text-sm text-red-accent">
            운행 시간을 불러오지 못했습니다. 다시 조회하거나 시간대 범위로 등록할 수 있습니다.
          </p>
        ) : mode === "times" && availableTimes.length === 0 ? (
          <p className="rounded-lg bg-cream-bg/60 p-3 text-sm text-text-secondary">
            {hasScheduledDepartures
              ? "이 날짜에 남은 출발 시각이 없습니다. 다른 날짜를 선택하세요."
              : "이 날짜에 표시할 출발 시각이 없습니다. 예매 오픈 전이라면 시간대 범위로 미리 등록하세요."}
          </p>
        ) : null}
        {mode === "times" && expiredSelectionCount > 0 && (
          <p className="mb-2 rounded-lg bg-cream-bg/60 p-3 text-sm text-text-primary">
            이미 지난 출발 시각 {expiredSelectionCount}개를 선택에서 제외했습니다.
          </p>
        )}
      </div>

      {hasRoute && error && (
        <button
          type="button"
          onClick={retry}
          className="mb-2 mt-1 min-h-9 rounded px-2 text-sm font-medium text-green-dark underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
        >
          운행 시간 다시 조회
        </button>
      )}

      {hasRoute && mode === "range" ? (
        <RangeFields
          timeRange={timeRange}
          timeRangeError={timeRangeError}
          onTimeRangeChange={onTimeRangeChange}
          loading={loading}
          error={error}
          availableTimes={availableTimes}
          seats={seats}
          checkedAtText={checkedAtText}
        />
      ) : hasRoute && !loading && !error && availableTimes.length > 0 ? (
        <DepartureTimes
          key={`${departureTerminalCd}:${arrivalTerminalCd}:${selectedDate}`}
          availableTimes={availableTimes}
          selectedTimes={selectedTimes}
          onTimesChange={onTimesChange}
          seats={seats}
          checkedAtText={checkedAtText}
        />
      ) : null}
    </div>
  );
}

function DepartureTimes({
  availableTimes,
  selectedTimes,
  onTimesChange,
  seats,
  checkedAtText,
}: {
  availableTimes: string[];
  selectedTimes: string[];
  onTimesChange: (times: string[]) => void;
  seats: Record<string, TimeSeatSummary> | null;
  checkedAtText: string;
}) {
  const { toggleTime } = useTimeSelector();
  const [filter, setFilter] = useState<string | null>(null);
  const canFilter = availableTimes.length > TIME_FILTER_THRESHOLD;
  // Keep short timetables unfiltered, and open the first populated window on busy routes.
  const timeWindow = canFilter
    ? TIME_WINDOWS.find(({ start, end }) =>
        filter === null ? availableTimes[0] >= start && availableTimes[0] <= end : filter === start
      )
    : undefined;
  const visibleTimes = timeWindow
    ? availableTimes.filter((time) => time >= timeWindow.start && time <= timeWindow.end)
    : availableTimes;

  return (
    <>
      {canFilter && (
        <label className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-text-primary">
          표시할 시간대
          <select
            name="departure-window"
            value={timeWindow?.start ?? ""}
            onChange={(event) => setFilter(event.target.value)}
            className="min-h-10 max-w-full rounded-lg border border-field-border bg-white px-2 text-sm font-normal text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
          >
            <option value="">전체 시간</option>
            {TIME_WINDOWS.map(({ start, end, label }) => (
              <option key={start} value={start}>
                {label} ({start}~{end})
              </option>
            ))}
          </select>
        </label>
      )}

      <div role="status" className="mb-2 text-sm text-text-secondary">
        <p>
          {timeWindow
            ? `전체 ${availableTimes.length}개 중 ${visibleTimes.length}개 표시`
            : `${availableTimes.length}개 출발 시각`}
          {" · "}
          {selectedTimes.length}개 선택
        </p>
        {selectedTimes.length > 0 && (
          <p className="mt-1 text-green-dark tabular-nums">
            선택한 시각: {selectedTimes.join(", ")}
          </p>
        )}
        {visibleTimes.length === 0 && (
          <p className="mt-2 rounded-lg bg-cream-bg/60 p-3">
            이 시간대에 출발하는 차량이 없습니다. 다른 시간대를 선택하세요.
          </p>
        )}
      </div>

      {visibleTimes.length > 0 && (
        <div role="group" aria-label="출발 시각" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {visibleTimes.map((time) => {
            const isSelected = selectedTimes.includes(time);
            const seat = seats?.[time];
            return (
              <button
                key={time}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onTimesChange(toggleTime(selectedTimes, time))}
                className={`flex min-h-12 flex-col items-center justify-center rounded-lg border px-2 py-1.5 text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary ${
                  isSelected
                    ? "border-green-primary bg-green-primary/10 font-semibold text-green-dark ring-1 ring-inset ring-green-primary"
                    : "border-field-border text-text-primary hover:border-green-primary hover:bg-green-primary/5"
                }`}
              >
                <span>{time}</span>
                {seat && <SeatLabel seat={seat} />}
              </button>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-xs text-text-secondary">
        {checkedAtText}
        잔여석은 같은 시각에 출발하는 차량의 합계입니다. 매진된 시각도 감시할 수 있습니다.
      </p>
    </>
  );
}

function RangeFields({
  timeRange,
  timeRangeError,
  onTimeRangeChange,
  loading,
  error,
  availableTimes,
  seats,
  checkedAtText,
}: {
  timeRange: TimeRange;
  timeRangeError: string | null;
  onTimeRangeChange: (range: TimeRange) => void;
  loading: boolean;
  error: string | null;
  availableTimes: string[];
  seats: Record<string, TimeSeatSummary> | null;
  checkedAtText: string;
}) {
  const inRange = availableTimes.filter((time) => time >= timeRange.start && time <= timeRange.end);
  const soldOutCount = inRange.filter((time) => seats?.[time]?.soldOut).length;

  return (
    <div className="space-y-3">
      <p id="time-range-help" className="text-sm text-text-secondary">
        범위 안에서 출발하는 모든 버스를 확인합니다. 나중에 배차가 추가돼도 감시합니다.
      </p>
      <div className="flex items-center gap-2">
        <RangeSelect
          label="시작"
          value={timeRange.start}
          onChange={(start) => onTimeRangeChange({ ...timeRange, start })}
        />
        <span aria-hidden="true" className="mt-6 text-text-secondary">~</span>
        <RangeSelect
          label="끝"
          value={timeRange.end}
          onChange={(end) => onTimeRangeChange({ ...timeRange, end })}
          invalid={!!timeRangeError}
        />
      </div>
      <p id="time-range-status" role="status" className={`text-sm ${timeRangeError ? "text-red-accent" : "text-text-secondary"}`}>
        {timeRangeError ??
          (loading || error
            ? null
            : inRange.length > 0
              ? `${checkedAtText}범위 내 ${inRange.length}개 시각 중 ${soldOutCount}개 매진`
              : "이 범위에는 아직 조회되는 배차가 없습니다.")}
      </p>
    </div>
  );
}

function RangeSelect({
  label,
  value,
  onChange,
  invalid = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  return (
    <label className="relative min-w-0 flex-1 text-sm text-text-primary">
      <span className="mb-1 block">{label} 시각</span>
      <select
        name={label === "시작" ? "range-start" : "range-end"}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "time-range-status" : "time-range-help"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-lg border border-field-border bg-white pl-3 pr-8 text-sm tabular-nums text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary aria-invalid:border-red-accent"
      >
        {RANGE_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3.5 right-3 text-text-secondary"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </label>
  );
}

function SeatLabel({ seat }: { seat: TimeSeatSummary }) {
  if (seat.soldOut) {
    return <span className="text-[11px] font-medium text-red-accent">매진</span>;
  }
  if (seat.departingSoon) {
    return (
      <span className="flex flex-col text-[11px] font-medium text-orange-accent">
        <span>잔여 {seat.remainSeats}석</span>
        <span>앱 예매만</span>
      </span>
    );
  }
  return <span className="text-[11px] text-text-secondary">잔여 {seat.remainSeats}석</span>;
}

function formatKSTTime(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}
