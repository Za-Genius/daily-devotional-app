import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import DevotionalView from "../../src/components/DevotionalView";
import Layout from "../../src/components/Layout";
import { PartnerProvider } from "../../src/components/PartnerProvider";
import { PARTNER } from "../../src/lib/partner";

// react-dom/client refuses to act() without this flag.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const devotional = {
  publish_date: "2027-01-02",
  title: "Walking by faith",
  scripture_reference: "Hebrews 11:1",
  scripture_text: null,
  body: "Body text.",
  reflection: "A reflection.",
  prayer: "A prayer.",
};

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];

function renderApp(ui: ReactElement): void {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  roots.push({ root, container });
}

/** The public site: header Partner button + modal (Layout provides both). */
function renderPublicPage(): void {
  renderApp(
    <MemoryRouter initialEntries={["/"]}>
      <Layout />
    </MemoryRouter>,
  );
}

/** A devotional page: the Partner block + modal, without the header. */
function renderDevotionalPage(isToday: boolean): void {
  renderApp(
    <PartnerProvider enabled>
      <DevotionalView
        devotional={devotional}
        eyebrow="Today"
        dateLabel="January 2, 2027"
        isToday={isToday}
      />
    </PartnerProvider>,
  );
}

function theDialog(): HTMLDialogElement {
  const dialog = document.getElementById("partner-dialog");
  expect(dialog, "the dialog should exist").not.toBeNull();
  return dialog as HTMLDialogElement;
}

function buttonByText(text: string, scope: ParentNode = document): HTMLButtonElement {
  const button = [...scope.querySelectorAll("button")].find(
    (candidate) => candidate.textContent === text,
  );
  expect(button, `no button labelled "${text}"`).toBeDefined();
  return button as HTMLButtonElement;
}

function closeButton(dialog: HTMLDialogElement): HTMLButtonElement {
  const button = dialog.querySelector<HTMLButtonElement>(
    'button[aria-label="Close"]',
  );
  expect(button, "the X button should exist").not.toBeNull();
  return button as HTMLButtonElement;
}

function headerOpener(): HTMLButtonElement {
  const button = document.querySelector<HTMLButtonElement>(
    'button[aria-controls="partner-dialog"]',
  );
  expect(button, "the header Partner button should exist").not.toBeNull();
  return button as HTMLButtonElement;
}

function stubClipboard(writeText: ReturnType<typeof vi.fn>): void {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
}

function targetUrl(writeText: ReturnType<typeof vi.fn>): string {
  expect(writeText).toHaveBeenCalledTimes(1);
  expect(writeText).toHaveBeenCalledWith("1813518805");
  return String(writeText.mock.calls[0][0]);
}

afterEach(() => {
  for (const { root, container } of roots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
  document.body.style.overflow = "";
  vi.useRealTimers();
  // Drop any stubs a test installed on the environment.
  Object.defineProperty(navigator, "clipboard", {
    value: undefined,
    configurable: true,
  });
  Object.defineProperty(navigator, "share", {
    value: undefined,
    configurable: true,
  });
  vi.restoreAllMocks();
});

describe("Partner modal — opening", () => {
  it("opens from the header Partner button, closes with X and restores focus", () => {
    renderPublicPage();
    const opener = headerOpener();
    expect(opener.textContent).toBe(PARTNER.headerButton);

    act(() => opener.click());
    const dialog = theDialog();
    expect(dialog.open).toBe(true);
    // The page behind the modal must not scroll.
    expect(document.body.style.overflow).toBe("hidden");

    act(() => closeButton(dialog).click());
    expect(dialog.open).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
  });

  it("opens from the devotional block and closes on the Escape path", () => {
    renderDevotionalPage(true);
    const opener = buttonByText(PARTNER.blockButton);
    expect(opener.getAttribute("aria-controls")).toBe("partner-dialog");

    act(() => opener.click());
    const dialog = theDialog();
    expect(dialog.open).toBe(true);
    // The one shared modal, carrying today's wording.
    expect(dialog.textContent).toContain(PARTNER.intro);
    expect(dialog.textContent).toContain(PARTNER.shareToday);

    // Escape: the browser closes the dialog, which fires "close" — the
    // same event every other close path uses.
    act(() => dialog.close());
    expect(dialog.open).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(opener);
  });

  it("closes on a click on the backdrop", () => {
    renderPublicPage();
    act(() => headerOpener().click());
    const dialog = theDialog();
    expect(dialog.open).toBe(true);

    // Coordinates outside the dialog's box = the backdrop.
    act(() => {
      dialog.dispatchEvent(
        new MouseEvent("click", { bubbles: true, clientX: -50, clientY: -50 }),
      );
    });
    expect(dialog.open).toBe(false);
    expect(document.body.style.overflow).toBe("");
  });

  it("says 'Share this devotional' on a past devotional", () => {
    renderDevotionalPage(false);
    act(() => buttonByText(PARTNER.blockButton).click());
    const dialog = theDialog();
    expect(dialog.textContent).toContain(PARTNER.sharePast);
    expect(dialog.textContent).not.toContain(PARTNER.shareToday);
  });
});

describe("Partner modal — copying the account number", () => {
  it("writes exactly 1813518805 and reads Copied for 2 seconds", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    vi.useFakeTimers();

    renderDevotionalPage(true);
    act(() => buttonByText(PARTNER.blockButton).click());
    const dialog = theDialog();

    await act(async () => {
      buttonByText(PARTNER.copy, dialog).click();
    });

    expect(targetUrl(writeText)).toBe("1813518805");
    expect(dialog.textContent).toContain(PARTNER.copied);

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(dialog.textContent).not.toContain(PARTNER.copied);
    expect(dialog.textContent).toContain(PARTNER.copy);
  });

  it("says so when copying fails, leaving the number selectable", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")));

    renderDevotionalPage(true);
    act(() => buttonByText(PARTNER.blockButton).click());
    const dialog = theDialog();

    await act(async () => {
      buttonByText(PARTNER.copy, dialog).click();
    });

    expect(dialog.textContent).toContain(PARTNER.copyFailed);
    const number = [...dialog.querySelectorAll("p")].find(
      (paragraph) => paragraph.textContent === "1813518805",
    );
    expect(number, "the account number should be rendered").toBeDefined();
    // Selectable, so a failed copy can still be taken by hand.
    expect(number?.className).not.toContain("select-none");
  });
});

describe("Partner modal — sharing the devotional", () => {
  it("falls back to WhatsApp with the title and URL when share is unsupported", () => {
    const openWindow = vi.fn();
    Object.defineProperty(window, "open", {
      value: openWindow,
      configurable: true,
      writable: true,
    });

    renderDevotionalPage(true);
    act(() => buttonByText(PARTNER.blockButton).click());
    const dialog = theDialog();

    act(() => buttonByText(PARTNER.shareToday, dialog).click());

    expect(openWindow).toHaveBeenCalledTimes(1);
    const target = String(openWindow.mock.calls[0][0]);
    expect(target.startsWith("https://wa.me/?text=")).toBe(true);
    const decoded = decodeURIComponent(
      target.slice("https://wa.me/?text=".length),
    );
    expect(decoded).toBe(
      `${devotional.title} ${window.location.origin}/devotional/${devotional.publish_date}`,
    );
  });

  it("uses navigator.share with the title and its permanent URL", () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      value: share,
      configurable: true,
    });

    renderDevotionalPage(true);
    act(() => buttonByText(PARTNER.blockButton).click());
    const dialog = theDialog();

    act(() => buttonByText(PARTNER.shareToday, dialog).click());

    expect(share).toHaveBeenCalledWith({
      title: devotional.title,
      url: `${window.location.origin}/devotional/${devotional.publish_date}`,
    });
  });
});
