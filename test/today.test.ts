import { describe, expect, it } from "vitest";
import { appToday } from "../src/lib/today";

describe("appToday (Africa/Lagos)", () => {
  it("returns the Lagos date before 23:00 UTC", () => {
    expect(appToday(new Date("2026-12-30T22:59:59.999Z"))).toBe("2026-12-30");
  });

  it("changes the date exactly at 23:00 UTC", () => {
    // Midnight in Lagos (UTC+1) is 23:00 UTC the previous day.
    expect(appToday(new Date("2026-12-30T23:00:00.000Z"))).toBe("2026-12-31");
  });

  it("follows Lagos, not UTC", () => {
    const instant = new Date("2026-12-30T23:30:00Z");
    expect(instant.toISOString().slice(0, 10)).toBe("2026-12-30"); // UTC date
    expect(appToday(instant)).toBe("2026-12-31"); // Lagos date
  });

  it("uses the supplied timezone (the APP_TIMEZONE variable)", () => {
    expect(appToday(new Date("2026-12-30T23:30:00Z"), "UTC")).toBe(
      "2026-12-30",
    );
    expect(appToday(new Date("2026-12-30T12:00:00Z"), "Africa/Lagos")).toBe(
      "2026-12-30",
    );
  });
});
