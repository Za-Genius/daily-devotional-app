import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DevotionalView from "../src/components/DevotionalView";
import MonthWatermark from "../src/components/MonthWatermark";
import { monthNumber } from "../src/lib/format";

describe("monthNumber (reads the string, never the clock)", () => {
  it("returns the two-digit month for all twelve months", () => {
    const cases: Array<[string, string]> = [
      ["2027-01-15", "01"],
      ["2027-02-01", "02"],
      ["2027-03-31", "03"],
      ["2027-04-10", "04"],
      ["2027-05-25", "05"],
      ["2027-06-30", "06"],
      ["2027-07-04", "07"],
      ["2027-08-16", "08"],
      ["2027-09-09", "09"],
      ["2027-10-21", "10"],
      ["2027-11-05", "11"],
      ["2027-12-31", "12"],
    ];
    for (const [date, month] of cases) {
      expect(monthNumber(date), date).toBe(month);
    }
  });

  it("is a pure string read — impossible dates keep their own month", () => {
    // new Date("2027-02-31") normalizes to March 3, so a Date-based
    // implementation would say 03. slice(5, 7) says 02, as specified.
    expect(monthNumber("2027-02-31")).toBe("02");
    expect(monthNumber("2027-12-32")).toBe("12");
  });

  it("returns null for unusable strings", () => {
    for (const bad of [
      "",
      "banana",
      "not-a-date",
      "2027-1", // too short for slice(5, 7) to hold a month
      "01-01-2027",
      "2027-1-15", // month not zero-padded
      "2027-13-01", // month 13 is not a month
      "2027-00-10",
    ]) {
      expect(monthNumber(bad), bad).toBeNull();
    }
  });
});

describe("MonthWatermark component", () => {
  it("renders the digits as pure decoration", () => {
    const html = renderToStaticMarkup(
      <MonthWatermark publishDate="2027-07-04" />,
    );

    expect(html).toContain(">07<");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("pointer-events-none");
    expect(html).toContain("select-none");
    expect(html).toContain("#eef0f5"); // pale blue-grey
    expect(html).toContain("dark:text-white/5"); // dark mode: 5% white
    expect(html).toContain("clamp(11rem, 32vw, 15rem)");
    expect(html).toContain("translateY(32%)"); // quarter cut at the bottom
    expect(html).toContain("font-weight:800");
    expect(html).toContain("letter-spacing:-0.04em");
  });

  it("renders nothing without a usable date", () => {
    expect(renderToStaticMarkup(<MonthWatermark publishDate="" />)).toBe("");
    expect(
      renderToStaticMarkup(<MonthWatermark publishDate="banana" />),
    ).toBe("");
  });
});

describe("devotional card integration", () => {
  // A Friday with reflection + prayer, so all three sections render.
  const html = renderToStaticMarkup(
    <DevotionalView
      devotional={{
        publish_date: "2027-01-08",
        title: "A title",
        scripture_reference: "John 1:1",
        scripture_text: null,
        body: "A body",
        reflection: "A reflection",
        prayer: "A prayer",
      }}
      eyebrow="Today"
      dateLabel="January 8, 2027"
    />,
  );

  it("clips the watermark inside an overflow-hidden, isolated card", () => {
    const article = html.match(/<article[^>]*>/)?.[0] ?? "";
    expect(article).toContain("overflow-hidden");
    expect(article).toContain("isolate");
    expect(article).toContain("bg-white");
    expect(article).toContain("rounded-2xl");

    const watermark = html.match(/<span[^>]*aria-hidden="true"[^>]*>/)?.[0] ?? "";
    expect(watermark).toContain("-z-10"); // behind the content
    expect(watermark).toContain("bottom-0"); // anchored bottom-right
    // The digits themselves, straight from publish_date (January).
    expect(html).toMatch(
      /<span[^>]*aria-hidden="true"[^>]*>01<\/span>/,
    );
    // The watermark is the first thing inside the card, before all text.
    expect(html.indexOf('aria-hidden="true"')).toBeLessThan(
      html.indexOf(">Reflect<"),
    );
  });

  it("keeps Reflect, Pray and Confess backgrounds transparent", () => {
    const sections = html.match(/<section[^>]*>/g) ?? [];
    expect(sections).toHaveLength(3); // Reflect, Pray, Confess
    for (const section of sections) {
      expect(section).not.toContain("bg-white"); // watermark shows through
      expect(section).toContain("ring-1"); // structure stays
    }
  });

  it("uses the devotional's own month, not anything clock-derived", () => {
    const december = renderToStaticMarkup(
      <DevotionalView
        devotional={{
          publish_date: "2027-12-31",
          title: "T",
          scripture_reference: "R",
          scripture_text: null,
          body: "B",
          reflection: null,
          prayer: null,
        }}
        eyebrow="Devotional"
        dateLabel="December 31, 2027"
      />,
    );
    expect(december).toContain(">12<");
    expect(december).not.toContain(">01<");
  });
});
