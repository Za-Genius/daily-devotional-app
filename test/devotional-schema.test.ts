import { describe, expect, it } from "vitest";
import {
  devotionalSchema,
  fieldErrorsFrom,
} from "../src/lib/devotional-schema";

const validEntry = {
  publish_date: "2027-03-15",
  title: "A title",
  scripture_reference: "John 3:16",
  scripture_text: "For God so loved the world",
  body: "A body",
  reflection: "A reflection",
  prayer: "A prayer",
};

describe("devotionalSchema publish_date", () => {
  it("accepts ordinary dates", () => {
    expect(devotionalSchema.safeParse(validEntry).success).toBe(true);
  });

  it("accepts real leap days and rejects non-leap Feb 29", () => {
    expect(
      devotionalSchema.safeParse({ ...validEntry, publish_date: "2028-02-29" })
        .success,
    ).toBe(true);
    expect(
      devotionalSchema.safeParse({ ...validEntry, publish_date: "2027-02-29" })
        .success,
    ).toBe(false);
  });

  it("rejects impossible calendar dates the regex alone would allow", () => {
    // These could otherwise be stored: formatDate() would render 2026-02-31
    // as "March 3, 2026", and 2026-13-45 would be stuck "Scheduled" forever
    // while being unreachable on every public route.
    for (const publish_date of [
      "2026-02-31",
      "2026-04-31",
      "2026-13-01",
      "2026-00-10",
      "2026-12-00",
      "2026-12-32",
    ]) {
      const parsed = devotionalSchema.safeParse({
        ...validEntry,
        publish_date,
      });
      expect(parsed.success, publish_date).toBe(false);
      if (!parsed.success) {
        expect(fieldErrorsFrom(parsed.error).publish_date).toBe(
          "Date must be a real calendar date",
        );
      }
    }
  });

  it("still rejects malformed shapes with the shape message", () => {
    const parsed = devotionalSchema.safeParse({
      ...validEntry,
      publish_date: "15/03/2027",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(fieldErrorsFrom(parsed.error).publish_date).toBe(
        "Date must look like 2026-12-30",
      );
    }
  });
});

describe("devotionalSchema reflection", () => {
  it("requires reflection (API and all three forms share this schema)", () => {
    const missing = devotionalSchema.safeParse({
      ...validEntry,
      reflection: undefined,
    });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(fieldErrorsFrom(missing.error).reflection).toBe(
        "Reflection is required",
      );
    }

    const blank = devotionalSchema.safeParse({
      ...validEntry,
      reflection: "   ",
    });
    expect(blank.success).toBe(false);
  });
});

describe("fieldErrorsFrom", () => {
  it("keeps the first message per field", () => {
    const parsed = devotionalSchema.safeParse({
      ...validEntry,
      title: "  ",
      publish_date: "2026-02-31",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(fieldErrorsFrom(parsed.error)).toEqual({
        publish_date: "Date must be a real calendar date",
        title: "Title is required",
      });
    }
  });
});
