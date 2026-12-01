"use client";

import { RouteSelector, TimeSelector } from "@/entities/bus-route";
import { CheckButton } from "@/features/check-bus-seats";
import { getTodayDate } from "@/shared/lib/date";
import { useSearchPanel } from "../model/useSearchPanel";

export function SearchPanel() {
  const {
    formData,
    resetKey,
    handleRouteChange,
    handleTimesChange,
    handleModeChange,
    handleTimeRangeChange,
    handleKeepWatchingChange,
    handleDateChange,
    resetForm,
  } = useSearchPanel();

  return (
    <section
      aria-labelledby="register-heading"
      className="rounded-2xl border border-beige-light bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-5 border-b border-beige-light pb-4">
        <h2 id="register-heading" className="text-xl font-semibold text-text-primary">
          좌석 감시 등록
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          노선과 날짜를 고른 뒤 알림을 받을 출발 시각을 선택하세요.
        </p>
      </div>
      <div className="space-y-5">
        {/* 노선 선택 */}
        <RouteSelector key={resetKey} onRouteChange={handleRouteChange} />

        {/* 날짜 */}
        <div className="min-w-0">
          <label
            htmlFor="departure-date"
            className="block text-sm font-medium mb-2 text-text-primary"
          >
            출발 날짜
          </label>
          <input
            id="departure-date"
            name="departure-date"
            type="date"
            value={formData.date}
            onChange={(e) => handleDateChange(e.target.value)}
            min={getTodayDate()}
            className="block h-11 w-full min-w-0 max-w-full rounded-lg border border-field-border bg-white px-3 text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
            required
          />
        </div>

        {/* 시간 선택 */}
        <TimeSelector
          departureTerminalCd={formData.departureTerminalCd}
          arrivalTerminalCd={formData.arrivalTerminalCd}
          selectedDate={formData.date}
          mode={formData.mode}
          onModeChange={handleModeChange}
          selectedTimes={formData.selectedTimes}
          onTimesChange={handleTimesChange}
          timeRange={formData.timeRange}
          onTimeRangeChange={handleTimeRangeChange}
        />

        <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-cream-bg/60 p-3 text-sm text-text-primary">
          <input
            type="checkbox"
            name="keep-watching"
            aria-labelledby="keep-watching-label"
            aria-describedby="keep-watching-help"
            checked={formData.keepWatching}
            onChange={(e) => handleKeepWatchingChange(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-green-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
          />
          <span>
            <span id="keep-watching-label" className="font-medium">좌석을 찾은 뒤에도 계속 감시</span>
            <span id="keep-watching-help" className="mt-1 block text-sm text-text-secondary">
              새로 좌석이 생길 때마다 알리고, 출발 시간이 지나면 감시를 끝냅니다.
            </span>
          </span>
        </label>

        {/* 조회 시작 버튼 */}
        <CheckButton formData={formData} onSuccess={resetForm} />
      </div>
    </section>
  );
}
