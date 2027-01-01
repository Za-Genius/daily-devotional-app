import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import Layout from "../src/components/Layout";

const html = renderToStaticMarkup(
  <MemoryRouter initialEntries={["/"]}>
    <Layout />
  </MemoryRouter>,
);

describe("Layout footer", () => {
  it("carries the NIV copyright notice, word for word", () => {
    expect(html).toContain(
      "Scripture quotations are taken from the Holy Bible, New " +
        "International Version®, NIV®. Copyright © 1973, 1978, 1984, 2011 " +
        "by Biblica, Inc.™ Used by permission. All rights reserved " +
        "worldwide.",
    );
  });

  it("renders the footer after the main content", () => {
    const main = html.indexOf("<main");
    const footer = html.indexOf("<footer");
    expect(main).toBeGreaterThan(-1);
    expect(footer).toBeGreaterThan(main);
    expect(html).toContain("A new devotional every day.");
  });
});
