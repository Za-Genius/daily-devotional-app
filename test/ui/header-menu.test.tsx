import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import Layout from "../../src/components/Layout";
import { routes } from "../../src/router";

// react-dom/client refuses to act() without this flag.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];

function renderApp(ui: ReactElement): void {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  roots.push({ root, container });
}

/** A public page: the header with its menu button and panel. */
function renderPublicPage(): void {
  renderApp(
    <MemoryRouter initialEntries={["/"]}>
      <Layout />
    </MemoryRouter>,
  );
}

function menuButton(): HTMLButtonElement {
  const button = document.querySelector<HTMLButtonElement>(
    'button[aria-controls="site-menu"]',
  );
  expect(button, "the menu button should exist").not.toBeNull();
  return button as HTMLButtonElement;
}

function panel(): HTMLElement {
  const nav = document.getElementById("site-menu");
  expect(nav, "the menu panel should exist").not.toBeNull();
  return nav as HTMLElement;
}

/** The panel, opened by pressing the menu button. */
function openMenu(): { button: HTMLButtonElement; panel: HTMLElement } {
  const button = menuButton();
  const nav = panel();
  // Closed by default.
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(nav.hidden).toBe(true);

  act(() => button.click());

  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(nav.hidden).toBe(false);
  return { button, panel: nav };
}

afterEach(() => {
  for (const { root, container } of roots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
});

describe("the phone menu", () => {
  it("starts closed and opens from the menu button", () => {
    renderPublicPage();
    const { button, panel: nav } = openMenu();
    expect(button.getAttribute("aria-label")).toBe("Menu");
    expect(nav.textContent).toContain("Today");
    expect(nav.textContent).toContain("Archive");
    expect(nav.textContent).toContain("About");
  });

  it("opens even when the click lands on the icon inside the button", () => {
    renderPublicPage();
    // A real mouse click hits the icon, and opening the menu swaps that
    // icon out of the DOM mid-click — the outside-tap listener must not
    // mistake the opening click for a tap outside the header.
    const icon = document.querySelector<SVGSVGElement>(
      'button[aria-controls="site-menu"] svg',
    );
    expect(icon, "the button should carry its icon").not.toBeNull();

    act(() => {
      icon?.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true }),
      );
    });

    expect(panel().hidden).toBe(false);
    expect(menuButton().getAttribute("aria-expanded")).toBe("true");
  });

  it("closes when a link in the panel is chosen", () => {
    renderPublicPage();
    const { panel: nav } = openMenu();
    const link = [...nav.querySelectorAll("a")].find(
      (anchor) => anchor.textContent === "Archive",
    );
    expect(link, "the Archive row should exist").toBeDefined();

    act(() => (link as HTMLAnchorElement).click());

    expect(nav.hidden).toBe(true);
    expect(menuButton().getAttribute("aria-expanded")).toBe("false");
  });

  it("closes on Escape and hands focus back to the menu button", () => {
    renderPublicPage();
    const { button } = openMenu();

    act(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });

    expect(panel().hidden).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("closes on a tap outside the header", () => {
    renderPublicPage();
    openMenu();

    act(() => {
      document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(panel().hidden).toBe(true);
    expect(menuButton().getAttribute("aria-expanded")).toBe("false");
  });

  it("stays open when the tap lands inside the header", () => {
    renderPublicPage();
    const { button } = openMenu();

    // The Partner button sits in the header, next to the menu button.
    const partner = document.querySelector<HTMLButtonElement>(
      'button[aria-controls="partner-dialog"]',
    );
    expect(partner, "the Partner button should exist").not.toBeNull();
    act(() => (partner as HTMLButtonElement).click());

    expect(panel().hidden).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("the /about route", () => {
  it("renders the About page and marks About as the current page", () => {
    const router = createMemoryRouter(routes, { initialEntries: ["/about"] });
    renderApp(<RouterProvider router={router} />);

    expect(document.querySelector("h1")?.textContent).toBe("About the Author");
    const aboutLink = [...document.querySelectorAll("a")].find(
      (anchor) => anchor.textContent === "About",
    );
    expect(aboutLink, "the About link should exist").not.toBeNull();
    expect(aboutLink?.getAttribute("aria-current")).toBe("page");
  });

  it("does not swallow pages that do not exist", () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ["/not-a-real-page"],
    });
    renderApp(<RouterProvider router={router} />);

    expect(document.querySelector("h1")?.textContent).toBe("Page not found");
    expect(document.body.textContent).not.toContain("About the Author");
  });
});
