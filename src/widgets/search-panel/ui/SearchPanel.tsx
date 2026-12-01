"use client";

import { Fragment, useState, useSyncExternalStore } from "react";
import { RouteSelector, TimeSelector } from "@/entities/bus-route";
import { RegistrationForm } from "@/features/check-bus-seats";
import { getKSTDateString, getTodayDate } from "@/shared/lib/date";
import { useSearchPanel } from "../model/useSearchPanel";

const departureDateFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

// The first client render must not assume the server HTML was generated today.
const subscribeToClientSnapshot = () => () => {};

export function SearchPanel() {
  const {
    formData,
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
      <RegistrationForm formData={formData} timeRangeError={timeRangeError} onSuccess={resetForm}>
        <Fragment key={resetKey}>
          <RouteSelector onRouteChange={handleRouteChange} />
          <DepartureDateField date={formData.date} onDateChange={handleDateChange} />
        </Fragment>

        {/* 시간 선택 */}
        <TimeSelector
          departureTerminalCd={formData.departureTerminalCd}
          arrivalTerminalCd={formData.arrivalTerminalCd}
          selectedDate={formData.date}
          departureCutoff={departureCutoff}
          mode={formData.mode}
          onModeChange={handleModeChange}
          selectedTimes={formData.selectedTimes}
          expiredSelectionCount={expiredSelectionCount}
          onTimesChange={handleTimesChange}
          timeRange={formData.timeRange}
          timeRangeError={timeRangeError}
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
      </RegistrationForm>
    </section>
  );
}

function DepartureDateField({
  date,
  onDateChange,
}: {
  date: string;
  onDateChange: (date: string) => void;
}) {
  const today = useSyncExternalStore(subscribeToClientSnapshot, getTodayDate, () => "");
  const [message, setMessage] = useState("");
  let tomorrow = "";
  if (today) {
    const nextDay = new Date(today);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    tomorrow = getKSTDateString(nextDay);
  }

  function chooseDate(nextDate: string) {
    if (!nextDate) {
      setMessage("출발 날짜를 선택하세요. 기존 날짜는 유지됩니다.");
      return;
    }
    if (nextDate < today) {
      setMessage("지난 날짜는 선택할 수 없습니다. 기존 날짜는 유지됩니다.");
      return;
    }
    setMessage("");
    onDateChange(nextDate);
  }

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="departure-date" className="text-sm font-medium text-text-primary">
          출발 날짜
        </label>
        <div role="group" aria-label="출발 날짜 빠른 선택" className="flex gap-2">
          {[
            { label: "오늘", value: today },
            { label: "내일", value: tomorrow },
          ].map(({ label, value }) => (
            <button
              key={label}
              type="button"
              aria-pressed={date === value && !!value}
              disabled={!value}
              onClick={() => chooseDate(value)}
              className="min-h-10 rounded-lg border border-field-border px-4 text-sm font-medium text-green-dark transition-colors enabled:hover:bg-cream-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary aria-pressed:border-green-primary aria-pressed:bg-green-primary aria-pressed:text-white aria-pressed:enabled:hover:bg-green-dark disabled:opacity-60"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <input
        id="departure-date"
        name="departure-date"
        type="date"
        value={today ? date : ""}
        onChange={(event) => chooseDate(event.target.value)}
        min={today || undefined}
        aria-describedby={message ? "departure-date-summary departure-date-feedback" : "departure-date-summary"}
        className="block h-11 w-full min-w-0 max-w-full rounded-lg border border-field-border bg-white px-3 text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
        disabled={!today}
        required
      />
      <p id="departure-date-summary" className="text-sm text-text-secondary">
        {today && <><time dateTime={date}>{departureDateFormatter.format(new Date(date))}</time> · </>}
        한국 시간 기준
      </p>
      <div id="departure-date-feedback" role="status">
        {message && <p className="text-sm text-red-accent">{message}</p>}
      </div>
    </div>
  );
}
