import { describe, expect, it } from "vitest";
import { filterUpcomingDepartureTimes } from "../date";

describe("upcoming departures in Seoul", () => {
  it("removes elapsed times from a mixed selection without reordering the remaining times", () => {
    const times = ["18:00", "10:00", "12:00", "09:59"];
    const cutoff = Date.parse("2026-12-01T01:00:00Z");

    expect(filterUpcomingDepartureTimes(times, "2026-12-01", cutoff)).toEqual(["18:00", "12:00"]);
    expect(filterUpcomingDepartureTimes(times, "2026-12-02", cutoff)).toEqual(times);
  });

  it("expires a 24:00 departure on the following Seoul day, not at the start of its date", () => {
    const before = Date.parse("2026-12-31T14:59:59.999Z");
    const midnight = Date.parse("2026-12-31T15:00:00Z");

    expect(filterUpcomingDepartureTimes(["24:00"], "2026-12-31", before)).toEqual(["24:00"]);
    expect(filterUpcomingDepartureTimes(["24:00"], "2026-12-31", midnight)).toEqual([]);
  });
});
