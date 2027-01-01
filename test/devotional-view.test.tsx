import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DevotionalView from "../src/components/DevotionalView";

const base = {
  publish_date: "2027-01-08",
  title: "A title",
  scripture_reference: "John 1:1",
  scripture_text: null as string | null,
  body: "A body",
  reflection: "A reflection",
  prayer: "A prayer",
};

function render(partial: Partial<typeof base> = {}): string {
  return renderToStaticMarkup(
    <DevotionalView
      devotional={{ ...base, ...partial }}
      eyebrow="Today"
      dateLabel="January 8, 2027"
    />,
  );
}

describe("DevotionalView — Confess section", () => {
  it("renders the weekday confession under Pray", () => {
    const html = render(); // 2027-01-08 is a Friday -> entry 6
    const pray = html.indexOf(">Pray<");
    const confess = html.indexOf(">Confess<");

    expect(pray).toBeGreaterThan(-1);
    expect(confess).toBeGreaterThan(pray); // section sits under Pray
    expect(html).toContain("6. Our faith overcomes.");
    expect(html).not.toContain("7. We will finish in faith.");
  });

  it("renders all seven on 2027-12-26, in order", () => {
    const html = render({ publish_date: "2027-12-26" });

    expect(html).toContain("1. We have faith in God.");
    expect(html).toContain("7. We will finish in faith.");
    expect(html).toContain("2. The Word builds our faith.");
    expect(html).toContain("6. Our faith overcomes.");

    // Numbered in order 1 … 7 inside the single section.
    const confess = html.indexOf(">Confess<");
    const numbers = [...html.matchAll(/>(\d)\. [^<]+</g)]
      .filter((match) => match.index !== undefined && match.index > confess)
      .map((match) => match[1]);
    expect(numbers).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  });

  it("renders no Confess section for an unusable date", () => {
    expect(render({ publish_date: "not-a-date" })).not.toContain("Confess");
    expect(render({ publish_date: "2027-02-31" })).not.toContain("Confess");
    expect(render({ publish_date: "" })).not.toContain("Confess");
  });

  it("still renders Pray and Reflect around it", () => {
    const html = render();
    expect(html.indexOf(">Reflect<")).toBeLessThan(html.indexOf(">Pray<"));
    expect(html.indexOf(">Pray<")).toBeLessThan(html.indexOf(">Confess<"));
  });
});
