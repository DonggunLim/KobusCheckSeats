"use client";

import { useState, type ReactNode } from "react";
import { useRouteSelector } from "../model/useRouteSelector";

interface RouteChangeData {
  departureTerminalCd: string;
  departureTerminalNm: string;
  arrivalTerminalCd: string;
  arrivalTerminalNm: string;
}

interface RouteSelectorProps {
  onRouteChange: (route: RouteChangeData) => void;
}

const TERMINAL_SEARCH_THRESHOLD = 12;

function normalizeTerminalName(name: string) {
  return name.normalize("NFC").toLowerCase().replace(/\s+/g, "");
}

export function RouteSelector({ onRouteChange }: RouteSelectorProps) {
  const [departureAreaCd, setDepartureAreaCd] = useState("");
  const [departureTerminalCd, setDepartureTerminalCd] = useState("");
  const [departureTerminalNm, setDepartureTerminalNm] = useState("");
  const [arrivalTerminalCd, setArrivalTerminalCd] = useState("");
  const [arrivalQuery, setArrivalQuery] = useState("");

  const {
    areas,
    departureTerminals,
    arrivalTerminals,
    loading,
    errors,
    retry,
    handleAreaChange,
    handleDepartureTerminalChange,
    handleArrivalTerminalChange,
  } = useRouteSelector({
    departureAreaCd,
    departureTerminalCd,
    onDepartureAreaChange: setDepartureAreaCd,
    onDepartureTerminalChange: (terminalCd, terminalNm) => {
      setDepartureTerminalCd(terminalCd);
      setDepartureTerminalNm(terminalNm);
      setArrivalTerminalCd("");
      setArrivalQuery("");
      onRouteChange({
        departureTerminalCd: terminalCd,
        departureTerminalNm: terminalNm,
        arrivalTerminalCd: "",
        arrivalTerminalNm: "",
      });
    },
    onArrivalTerminalChange: (terminalCd, terminalNm) => {
      setArrivalTerminalCd(terminalCd);
      setArrivalQuery("");
      onRouteChange({
        departureTerminalCd,
        departureTerminalNm,
        arrivalTerminalCd: terminalCd,
        arrivalTerminalNm: terminalNm,
      });
    },
  });

  const showArrivalSearch = arrivalTerminals.length > TERMINAL_SEARCH_THRESHOLD;
  const searchTerm = showArrivalSearch ? normalizeTerminalName(arrivalQuery) : "";
  const matchingArrivals = searchTerm
    ? arrivalTerminals.filter((terminal) => normalizeTerminalName(terminal.terminalNm).includes(searchTerm))
    : arrivalTerminals;
  const retainedArrival =
    searchTerm && arrivalTerminalCd && !matchingArrivals.some((terminal) => terminal.terminalCd === arrivalTerminalCd)
      ? arrivalTerminals.find((terminal) => terminal.terminalCd === arrivalTerminalCd)
      : undefined;
  const noMatches = !!searchTerm && matchingArrivals.length === 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <SelectField
        id="departure-area"
        label="출발 지역"
        value={departureAreaCd}
        onChange={handleAreaChange}
        loading={loading.areas}
        placeholder="지역을 선택하세요"
        empty={!areas.length ? "선택할 수 있는 출발 지역이 없습니다." : undefined}
        failed={!!errors.areas}
        onRetry={retry.areas}
      >
        {areas.map((area) => (
          <option key={area.areaCd} value={area.areaCd}>
            {area.areaNm}
          </option>
        ))}
      </SelectField>

      <SelectField
        id="departure-terminal"
        label="출발 터미널"
        value={departureTerminalCd}
        onChange={handleDepartureTerminalChange}
        disabled={!departureAreaCd}
        loading={loading.departureTerminals}
        placeholder={departureAreaCd ? "터미널을 선택하세요" : "지역을 먼저 선택하세요"}
        empty={
          departureAreaCd && !departureTerminals.length
            ? "이 지역에는 출발 가능한 터미널이 없습니다."
            : undefined
        }
        failed={!!errors.departureTerminals}
        onRetry={retry.departureTerminals}
      >
        {departureTerminals.map((terminal) => (
          <option key={terminal.terminalCd} value={terminal.terminalCd}>
            {terminal.terminalNm}
          </option>
        ))}
      </SelectField>

      <div className="sm:col-span-2">
        {showArrivalSearch && (
          <div className="mb-3">
            <label htmlFor="arrival-terminal-search" className="mb-2 block text-sm font-medium text-text-primary">
              도착 터미널 검색
            </label>
            <input
              id="arrival-terminal-search"
              name="arrival-terminal-search"
              type="search"
              value={arrivalQuery}
              placeholder="예: 부산…"
              autoComplete="off"
              aria-controls="arrival-terminal"
              aria-describedby="arrival-search-status"
              onChange={(event) => setArrivalQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                }
              }}
              className="h-11 w-full rounded-lg border border-field-border bg-white px-3 text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
            />
            <p id="arrival-search-status" role="status" className="mt-1.5 text-sm text-text-secondary">
              {noMatches
                ? "일치하는 터미널이 없습니다. 검색어를 바꿔 보세요."
                : searchTerm
                  ? `일치하는 터미널 ${matchingArrivals.length}곳`
                  : `이름을 입력해 도착지 ${arrivalTerminals.length}곳을 좁혀 보세요.`}
            </p>
          </div>
        )}
        <SelectField
          id="arrival-terminal"
          label="도착 터미널"
          value={arrivalTerminalCd}
          onChange={handleArrivalTerminalChange}
          disabled={!departureTerminalCd || (noMatches && !retainedArrival)}
          loading={loading.arrivalTerminals}
          placeholder={
            !departureTerminalCd
              ? "출발 터미널을 먼저 선택하세요"
              : noMatches
                ? "검색 결과 없음"
                : "도착 터미널을 선택하세요"
          }
          empty={
            departureTerminalCd && !arrivalTerminals.length
              ? "이 출발지에서 갈 수 있는 목적지가 없습니다."
              : undefined
          }
          failed={!!errors.arrivalTerminals}
          onRetry={retry.arrivalTerminals}
        >
          {retainedArrival && (
            <optgroup label="현재 선택">
              <option value={retainedArrival.terminalCd}>{retainedArrival.terminalNm}</option>
            </optgroup>
          )}
          {matchingArrivals.map((terminal) => (
            <option key={terminal.terminalCd} value={terminal.terminalCd}>
              {terminal.terminalNm}
            </option>
          ))}
        </SelectField>
      </div>
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  disabled,
  loading,
  placeholder,
  empty,
  failed,
  onRetry,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  loading: boolean;
  placeholder: string;
  empty?: string;
  failed: boolean;
  onRetry: () => void;
  children: ReactNode;
}) {
  const message = loading
    ? `${label} 목록을 불러오는 중…`
    : failed
      ? `${label} 목록을 불러오지 못했습니다.`
      : empty;

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-text-primary">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          name={id}
          aria-describedby={message ? `${id}-status` : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled || loading || failed || !!empty}
          required
          className="h-11 w-full appearance-none rounded-lg border border-field-border bg-white pl-3 pr-9 text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary disabled:border-beige-light disabled:bg-cream-bg/60 disabled:text-text-secondary"
        >
          <option value="">{placeholder}</option>
          {children}
        </select>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
      <p id={`${id}-status`} role="status" className={message ? `mt-1.5 text-sm ${failed ? "text-red-accent" : "text-text-secondary"}` : undefined}>
        {message}
      </p>
      {failed && (
        <button
          type="button"
          aria-label={`${label} 다시 시도`}
          onClick={onRetry}
          className="mt-1 min-h-9 rounded px-2 text-sm font-medium text-green-dark underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-primary"
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
