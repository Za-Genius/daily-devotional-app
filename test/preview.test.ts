import { describe, expect, it } from "vitest";
import {
  clearPreview,
  loadPreview,
  PREVIEW_KEY,
  previewValuesFor,
  savePreview,
} from "../src/lib/preview";

/** Minimal sessionStorage stand-in. */
function fakeStorage(initial?: Record<string, string>) {
  const map = new Map(Object.entries(initial ?? {}));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map),
  };
}

const values = {
  publish_date: "2027-05-01",
  title: "A title",
  scripture_reference: "John 1:1",
  scripture_text: "In the beginning",
  body: "A body",
  reflection: "A reflection",
  prayer: "A prayer",
};

describe("preview handoff (sessionStorage)", () => {
  it("round-trips a snapshot", () => {
    const storage = fakeStorage();
    savePreview(storage, { values, returnTo: "/admin/new" });
    expect(loadPreview(storage)).toEqual({
      values,
      returnTo: "/admin/new",
    });
  });

  it("returns null when nothing was saved", () => {
    expect(loadPreview(fakeStorage())).toBeNull();
  });

  it("returns null for corrupted or wrong-typed storage", () => {
    expect(loadPreview(fakeStorage({ [PREVIEW_KEY]: "{not json" }))).toBeNull();
    expect(loadPreview(fakeStorage({ [PREVIEW_KEY]: "42" }))).toBeNull();
    expect(loadPreview(fakeStorage({ [PREVIEW_KEY]: '"a string"' }))).toBeNull();
    expect(
      loadPreview(fakeStorage({ [PREVIEW_KEY]: JSON.stringify([values]) })),
    ).toBeNull();
  });

  it("rejects any returnTo outside the admin forms (open-redirect guard)", () => {
    const rejected = [
      "https://evil.example",
      "//evil.example",
      "/admin/../..",
      "/admin/newx",
      "/admin/edit/abc",
      "/admin/edit/-1",
      "/admin/edit/1/extra",
      "/archive",
      "",
      42,
      null,
    ];
    for (const returnTo of rejected) {
      const storage = fakeStorage({
        [PREVIEW_KEY]: JSON.stringify({ values, returnTo }),
      });
      expect(loadPreview(storage), String(returnTo)).toBeNull();
    }
  });

  it("accepts exactly the three owning form routes", () => {
    for (const returnTo of ["/admin/new", "/admin/bulk", "/admin/edit/17"]) {
      const storage = fakeStorage({
        [PREVIEW_KEY]: JSON.stringify({ values, returnTo }),
      });
      expect(loadPreview(storage)?.returnTo, returnTo).toBe(returnTo);
    }
  });

  it("keeps a half-typed snapshot — partial entries still preview", () => {
    const storage = fakeStorage();
    savePreview(storage, {
      values: { ...values, title: "", body: "", prayer: undefined },
      returnTo: "/admin/new",
    });

    const loaded = loadPreview(storage);
    expect(loaded?.values.title).toBe("");
    expect(loaded?.values.body).toBe("");
    expect(loaded?.values.publish_date).toBe("2027-05-01");
  });

  it("coerces malformed snapshot fields to strings instead of crashing", () => {
    const storage = fakeStorage({
      [PREVIEW_KEY]: JSON.stringify({
        values: { publish_date: 123, title: "Kept" },
        returnTo: "/admin/new",
      }),
    });
    expect(loadPreview(storage)?.values).toEqual({
      publish_date: "",
      title: "Kept",
      scripture_reference: "",
      scripture_text: "",
      body: "",
      reflection: "",
      prayer: "",
    });
  });

  it("loads a snapshot saved before reflection existed", () => {
    const storage = fakeStorage({
      [PREVIEW_KEY]: JSON.stringify({
        values: {
          publish_date: "2027-05-01",
          title: "Old snapshot",
          body: "A body",
          prayer: "A prayer",
        },
        returnTo: "/admin/new",
      }),
    });

    const loaded = loadPreview(storage);
    expect(loaded?.values.title).toBe("Old snapshot");
    expect(loaded?.values.reflection).toBe("");
  });
});

describe("previewValuesFor (form restore)", () => {
  it("returns the values when the snapshot belongs to the route", () => {
    const storage = fakeStorage();
    savePreview(storage, { values, returnTo: "/admin/new" });
    expect(previewValuesFor(storage, "/admin/new")).toEqual(values);
  });

  it("returns null — leaving storage intact — for another route", () => {
    const storage = fakeStorage();
    savePreview(storage, { values, returnTo: "/admin/new" });

    expect(previewValuesFor(storage, "/admin/edit/3")).toBeNull();
    expect(previewValuesFor(storage, "/admin/bulk")).toBeNull();
    // The owning form can still find it: reading never mutates (StrictMode
    // double-invokes state initializers).
    expect(loadPreview(storage)).not.toBeNull();
  });

  it("returns null when there is no snapshot", () => {
    expect(previewValuesFor(fakeStorage(), "/admin/new")).toBeNull();
  });
});

describe("clearPreview (after a successful save)", () => {
  it("removes only the snapshot key", () => {
    const storage = fakeStorage({ other: "kept" });
    savePreview(storage, { values, returnTo: "/admin/new" });
    clearPreview(storage);

    expect(loadPreview(storage)).toBeNull();
    expect(storage.dump()).toEqual({ other: "kept" });
  });

  it("is safe to call when nothing was saved", () => {
    const storage = fakeStorage();
    expect(() => clearPreview(storage)).not.toThrow();
  });
});
