import type { TimeRange } from "@/shared/types/bus-check.types";

export function getTimeRangeError(range: TimeRange, deadline: number, now = Date.now()): string | null {
  if (range.start > range.end) {
    return "끝 시각을 시작 시각과 같거나 더 늦게 선택하세요.";
  }
  if (deadline <= now) {
    return "이미 끝난 시간대입니다. 끝 시각을 늦추거나 출발 날짜를 바꾸세요.";
  }
  return null;
}
