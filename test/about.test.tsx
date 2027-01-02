import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import Layout from "../src/components/Layout";
import AboutPage from "../src/pages/AboutPage";
import { AUTHORS, aboutHeading, initialsOf, instagramHandle } from "../src/lib/authors";

const renderLayout = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Layout />
    </MemoryRouter>,
  );

const page = () => renderToStaticMarkup(<AboutPage />);

/** The author card alone, from its opening tag to its close. */
function card(html: string): string {
  const start = html.indexOf("<article");
  const end = html.indexOf("</article>");
  expect(start, "the page should render an author card").toBeGreaterThanOrEqual(0);
  expect(end, "the author card should be closed").toBeGreaterThan(start);
  return html.slice(start, end + "</article>".length);
}

describe("the About page", () => {
  it("has the heading, its short yellow bar, and nothing below the card", () => {
    const html = page();
    expect(html).toContain(">About the Author</h1>");
    expect(html).toContain('class="mt-4 h-1 w-16 bg-[#f2c230]"');
    expect(html.match(/<article/g)).toHaveLength(1);
    // Nothing follows the card: no further section, heading or link.
    expect(html).not.toMatch(
      /<\/article>[\s\S]*<(h1|h2|h3|section|p|a|footer)/,
    );
  });

  it("shows the AUTHOR label, the name and the role, in that order", () => {
    const html = page();
    const author = AUTHORS[0];
    const label = html.indexOf(">AUTHOR</p>");
    const name = html.indexOf(`>${author.name}</h2>`);
    const role = html.indexOf(`>${author.role}</p>`);
    expect(label).toBeGreaterThanOrEqual(0);
    expect(name).toBeGreaterThan(label);
    expect(role).toBeGreaterThan(name);
  });

  it("renders the four biography paragraphs, word for word and in order", () => {
    const html = page();
    const paragraphs = [
      "Tolulope Akinpelumi Ige is a pastor, architect, and author devoted to spreading the grace of God and equipping a generation of impactful leaders. Ordained in 2019 by his spiritual father, the late Pastor Taiwo Odukoya, he led TFOLC Grace Family for five years before becoming Senior Pastor of Grace Family Global Church in July 2024.",
      "He is the author of the daily devotional Insights for Living, as well as Living in the Goodness of God and The Priority, Process, and Product of Parenting.",
      "He is also Lead Partner of ALD Studios, bringing two decades of experience in architecture and building, with more than 250 buildings designed and delivered.",
      "He is married to Olufunke Ige, a pastor, life coach, relationships architect, and chartered arbitrator. Together they provide spiritual leadership and mentorship to many across the globe, and they are blessed with three children.",
    ];

    let previous = -1;
    for (const paragraph of paragraphs) {
      // Each paragraph is plain text in its own <p> — no markup inside.
      const at = html.indexOf(`<p>${paragraph}</p>`);
      expect(
        at,
        `missing paragraph: ${paragraph.slice(0, 48)}…`,
      ).toBeGreaterThan(previous);
      previous = at;
    }
  });

  it("links Instagram and email, and falls back to initials without a photo", () => {
    const author = card(page());
    expect(author).toContain('href="https://instagram.com/tolulope.akinpelumi.ige"');
    expect(author).toContain(">@tolulope.akinpelumi.ige</a>");
    expect(author).toContain('href="mailto:igetolulope@gmail.com"');
    expect(author).toContain(">igetolulope@gmail.com</a>");
    expect(author).toContain("</a> · <a");
    // No portrait supplied: initials in the navy circle, with no image
    // and no dashed placeholder box anywhere in the card.
    expect(author).toContain(">TI</span>");
    expect(author).not.toContain("<img");
    expect(author).not.toContain("border-dashed");
  });
});

describe("the About page's helpers", () => {
  it("says Author for one author and Authors for more", () => {
    expect(aboutHeading(1)).toBe("About the Author");
    expect(aboutHeading(2)).toBe("About the Authors");
    // Today the page has a single author, so the page is singular.
    expect(AUTHORS.length).toBe(1);
    expect(aboutHeading()).toBe("About the Author");
  });

  it("takes the initials from the first and last name", () => {
    expect(initialsOf("Tolulope Akinpelumi Ige")).toBe("TI");
    expect(initialsOf("Chioma Ade")).toBe("CA");
    expect(initialsOf("Peter")).toBe("P");
    expect(initialsOf("   ")).toBe("");
  });

  it("reads the Instagram handle off the profile URL", () => {
    expect(
      instagramHandle("https://instagram.com/tolulope.akinpelumi.ige"),
    ).toBe("@tolulope.akinpelumi.ige");
    expect(
      instagramHandle("https://instagram.com/tolulope.akinpelumi.ige/"),
    ).toBe("@tolulope.akinpelumi.ige");
  });
});

describe("the public header", () => {
  it("marks the current page with aria-current and the yellow underline", () => {
    const html = renderLayout("/about");
    const aboutLinks = [...html.matchAll(/<a[^>]*>About<\/a>/g)].map(
      (match) => match[0],
    );
    // The inline nav row and the menu panel row.
    expect(aboutLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of aboutLinks) {
      expect(link).toContain('aria-current="page"');
    }
    // The inline row marks the page with the yellow underline below the
    // text; the panel row with the yellow bar at the screen's edge.
    expect(aboutLinks.some((link) => link.includes("after:bg-[#f2c230]"))).toBe(
      true,
    );
    expect(
      aboutLinks.some((link) => link.includes("before:bg-[#f2c230]")),
    ).toBe(true);
    // The other destinations are present, but not current.
    expect(html).toContain(">Today</a>");
    expect(html).toContain(">Archive</a>");
  });

  it("carries the menu button and its closed panel on every public page", () => {
    const html = renderLayout("/");
    expect(html).toContain('aria-label="Menu"');
    expect(html).toContain('aria-controls="site-menu"');
    expect(html).toContain('aria-expanded="false"');
    const panel = html.match(/<nav[^>]*id="site-menu"[^>]*>/);
    expect(panel, "the panel should be rendered").not.toBeNull();
    expect(panel?.[0]).toMatch(/\shidden=""/);
    // The three destinations live in the panel, ready to drop down.
    expect(html).toContain(">Today</a>");
    expect(html).toContain(">Archive</a>");
    expect(html).toContain(">About</a>");
  });

  it("keeps About and the menu off the admin pages", () => {
    const html = renderLayout("/admin");
    expect(html).not.toContain(">About</a>");
    expect(html).not.toContain('aria-controls="site-menu"');
    expect(html).not.toContain('aria-label="Menu"');
  });
});
