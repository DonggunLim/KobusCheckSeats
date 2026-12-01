import { describe, expect, it } from "vitest";
import { getDepartureTimestampKST, getMonitoringDeadlineKST } from "../date";
import { getTimeRangeError } from "../time-range";

describe("departure range deadline", () => {
  it("blocks the range at its exact end in Seoul, but not a moment earlier", () => {
    const range = { start: "09:00", end: "10:00" };
    const deadline = getDepartureTimestampKST("2026-12-01", range.end);

    expect(getTimeRangeError(range, deadline, Date.parse("2026-12-01T00:59:59.999Z"))).toBeNull();
    expect(getTimeRangeError(range, deadline, Date.parse("2026-12-01T01:00:00Z"))).toContain(
      "이미 끝난 시간대"
    );
  });

  it("keeps a 24:00 departure valid through the selected date, even on New Year's Eve", () => {
    const range = { start: "18:00", end: "24:00" };
    const deadline = getDepartureTimestampKST("2026-12-31", range.end);
    const serverDeadline = getMonitoringDeadlineKST({
      departureCd: "010",
      arrivalCd: "100",
      targetYear: 2026,
      targetMonth: "12월",
      targetDate: "31",
      targetTimes: [],
      targetTimeRange: range,
    });

    expect(serverDeadline.toISOString()).toBe("2026-12-31T15:00:00.000Z");
    expect(getTimeRangeError(range, deadline, Date.parse("2026-12-31T14:59:59.999Z"))).toBeNull();
    expect(getTimeRangeError(range, deadline, Date.parse("2026-12-31T15:00:00Z"))).toContain(
      "이미 끝난 시간대"
    );
  });
});
