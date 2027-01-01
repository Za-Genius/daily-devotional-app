import { describe, expect, it } from "vitest";
import {
  ALL_CONFESSIONS_DATE,
  CONFESSIONS,
  confessionsFor,
} from "../src/lib/confessions";

describe("confessionsFor — one entry per publish_date weekday", () => {
  it("returns exactly one entry, matching the date's weekday", () => {
    // 2027-01-01 is a Friday, so this week covers all seven weekdays with
    // hard-coded expectations (no re-implementation of the weekday maths).
    const week: Array<[string, number]> = [
      ["2027-01-03", 0], // Sunday
      ["2027-01-04", 1], // Monday
      ["2027-01-05", 2], // Tuesday
      ["2027-01-06", 3], // Wednesday
      ["2027-01-07", 4], // Thursday
      ["2027-01-08", 5], // Friday
      ["2027-01-09", 6], // Saturday
    ];

    for (const [date, weekday] of week) {
      const entries = confessionsFor(date);
      expect(entries, date).toHaveLength(1);
      expect(entries[0], date).toBe(CONFESSIONS[weekday]);
      // Numbering follows the weekday: Sunday 1 … Saturday 7.
      expect(entries[0], date).toMatch(new RegExp(`^${weekday + 1}\\. `));
    }
  });

  it("uses the date itself, never the clock (past and leap dates)", () => {
    // Dates far from "now": selection is a pure function of publish_date,
    // so these stay fixed whatever day the test runs on.
    expect(confessionsFor("1999-12-26")[0]).toBe(CONFESSIONS[0]); // Sunday
    expect(confessionsFor("2000-01-01")[0]).toBe(CONFESSIONS[6]); // Saturday
    expect(confessionsFor("2024-02-29")[0]).toBe(CONFESSIONS[4]); // Thursday
  });

  it("returns nothing for an unusable date", () => {
    for (const bad of [
      "",
      "banana",
      "2027-02-31", // shape ok, not a real day — Date would normalize it
      "2027-13-01",
      "01-01-2027",
      "2027-1-1",
    ]) {
      expect(confessionsFor(bad), bad).toEqual([]);
    }
  });
});

describe("confessionsFor — 2027-12-26 shows all seven", () => {
  it("returns every declaration in order", () => {
    const entries = confessionsFor(ALL_CONFESSIONS_DATE);
    expect(entries).toHaveLength(7);
    expect(entries).toEqual([...CONFESSIONS]);
    expect(entries[0]).toMatch(/^1\. /);
    expect(entries[6]).toMatch(/^7\. /);
  });

  it("is the only date that shows more than one", () => {
    for (const date of [
      "2027-12-25",
      "2027-12-27",
      "2027-12-28",
      "2027-12-29",
      "2027-12-30",
      "2027-12-31",
    ]) {
      expect(confessionsFor(date), date).toHaveLength(1);
    }
    expect(confessionsFor(ALL_CONFESSIONS_DATE)).toHaveLength(7);
  });
});

describe("CONFESSIONS contents", () => {
  it("holds seven distinct entries numbered 1 to 7, titles only", () => {
    expect(CONFESSIONS).toHaveLength(7);
    expect(new Set(CONFESSIONS).size).toBe(7);

    CONFESSIONS.forEach((text, index) => {
      expect(text.startsWith(`${index + 1}. `), text).toBe(true);
      // Title line only — the body text was deliberately dropped, as in
      // the printed devotional.
      expect(text).not.toContain("\n");
      expect(text.endsWith(".")).toBe(true);
    });
  });
});
