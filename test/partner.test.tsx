import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import DevotionalView from "../src/components/DevotionalView";
import Layout from "../src/components/Layout";
import { PartnerProvider } from "../src/components/PartnerProvider";
import {
  PARTNER,
  accountDigits,
  devotionalUrl,
  whatsappShareUrl,
} from "../src/lib/partner";

const devotional = {
  publish_date: "2027-01-02",
  title: "Walking by faith",
  scripture_reference: "Hebrews 11:1",
  scripture_text: null,
  body: "Body text.",
  reflection: "A reflection.",
  prayer: "A prayer.",
};

const renderLayout = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Layout />
    </MemoryRouter>,
  );

describe("partner constants — the supplied wording, word for word", () => {
  it("holds every line exactly as given", () => {
    expect(PARTNER.heading).toBe("Partner With Us");
    expect(PARTNER.blockButton).toBe("Partner With Us");
    expect(PARTNER.headerButton).toBe("Partner");
    expect(PARTNER.blockLine).toBe(
      "Help keep Insights for Living free for everyone.",
    );
    expect(PARTNER.intro).toBe(
      "Insights for Living is shared freely so that every member, family and friend can grow in God's Word every day. Your partnership helps us print copies for those without smartphones, reach visitors, hospitals and outreach centres, and keep the devotional coming every month of 2027.",
    );
    expect(PARTNER.quote).toBe(
      "…because of your partnership in the gospel from the first day until now.",
    );
    expect(PARTNER.quoteReference).toBe("Philippians 1:5");
  });

  it("holds the PRAY / SHARE / GIVE rows in order", () => {
    expect(PARTNER.actions.map((action) => action.label)).toEqual([
      "PRAY",
      "SHARE",
      "GIVE",
    ]);
    expect(PARTNER.actions.map((action) => action.text)).toEqual([
      "Pray for everyone reading this devotional, that faith will grow in every home.",
      "Forward it to family and friends, and post it on your WhatsApp Status.",
      "Sow towards printing and distribution, once or every month.",
    ]);
  });

  it("holds the account details and contacts", () => {
    expect(PARTNER.account.name).toBe("Tolulope Akinpelu Ige");
    expect(PARTNER.account.bank).toBe("Providus Bank");
    expect(PARTNER.account.number).toBe("1813518805");
    expect(PARTNER.account.narration).toBe("IFL Partnership");
    expect(PARTNER.email).toBe("igetolulope@gmail.com");
    expect(PARTNER.phone).toBe("08065017832");
    expect(PARTNER.instagramHandle).toBe("@tolulope.akinpelumi.ige");
    expect(PARTNER.instagramUrl).toBe(
      "https://instagram.com/tolulope.akinpelumi.ige",
    );
    expect(PARTNER.shareToday).toBe("Share today's devotional");
    expect(PARTNER.sharePast).toBe("Share this devotional");
  });
});

describe("partner helpers", () => {
  it("copies exactly the digits of the account number", () => {
    expect(accountDigits()).toBe("1813518805");
    expect(accountDigits()).not.toMatch(/\D/);
  });

  it("builds a devotional's permanent URL", () => {
    expect(devotionalUrl("https://example.com", "2027-01-02")).toBe(
      "https://example.com/devotional/2027-01-02",
    );
  });

  it("encodes the title and URL into the WhatsApp fallback", () => {
    const target = whatsappShareUrl(
      "Walking by faith https://example.com/devotional/2027-01-02",
    );
    expect(target).toBe(
      "https://wa.me/?text=Walking%20by%20faith%20https%3A%2F%2Fexample.com%2Fdevotional%2F2027-01-02",
    );
    expect(decodeURIComponent(target.slice("https://wa.me/?text=".length))).toBe(
      "Walking by faith https://example.com/devotional/2027-01-02",
    );
  });
});

describe("the two triggers in the markup", () => {
  it("puts a Partner button in the public header, wired to the one dialog", () => {
    const html = renderLayout("/");
    expect(html).toContain(">Partner</button>");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-controls="partner-dialog"');
    expect(html).toContain('id="partner-dialog"');
  });

  it("shows neither the button nor the modal on admin pages", () => {
    const html = renderLayout("/admin");
    expect(html).not.toContain(">Partner</button>");
    expect(html).not.toContain("partner-dialog");
    expect(html).not.toContain(PARTNER.blockLine);
  });

  it("adds the Partner block after Confess, only when enabled", () => {
    const withProvider = renderToStaticMarkup(
      <PartnerProvider enabled>
        <DevotionalView
          devotional={devotional}
          eyebrow="Today"
          dateLabel="January 2, 2027"
          isToday
        />
      </PartnerProvider>,
    );

    // The block is full width, at the very end of the card, and its
    // button targets the same single dialog as the header's.
    expect(withProvider).toContain(PARTNER.blockLine);
    expect(withProvider).toContain(">Partner With Us</button>");
    expect(withProvider).toContain('aria-controls="partner-dialog"');
    expect(withProvider.indexOf("Confess")).toBeLessThan(
      withProvider.indexOf(PARTNER.blockLine),
    );
    expect(withProvider.indexOf(PARTNER.blockLine)).toBeLessThan(
      withProvider.indexOf("</article>"),
    );

    // No provider (or enabled: false, as on admin) → no block at all.
    const withoutProvider = renderToStaticMarkup(
      <DevotionalView
        devotional={devotional}
        eyebrow="Today"
        dateLabel="January 2, 2027"
      />,
    );
    expect(withoutProvider).not.toContain(PARTNER.blockLine);
    expect(withoutProvider).not.toContain(PARTNER.blockButton);
  });
});
