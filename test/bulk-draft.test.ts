import { describe, expect, it } from "vitest";
import {
  clearDraft,
  DRAFT_KEY,
  loadDraft,
  MAX_BULK_ENTRIES,
  saveDraft,
} from "../src/lib/bulk-draft";
import { nextDate } from "../src/lib/format";

/** Minimal localStorage stand-in. */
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

const sampleEntry = {
  publish_date: "2027-01-01",
  title: "A title",
  scripture_reference: "John 1:1",
  scripture_text: "In the beginning",
  body: "A body",
  reflection: "A reflection",
  prayer: "A prayer",
};

describe("bulk draft (localStorage)", () => {
  it("round-trips a saved draft", () => {
    const storage = fakeStorage();
    saveDraft(storage, [sampleEntry]);
    expect(loadDraft(storage)).toEqual([sampleEntry]);
  });

  it("returns null when nothing was saved", () => {
    expect(loadDraft(fakeStorage())).toBeNull();
  });

  it("restores a half-typed draft — partial entries survive a refresh", () => {
    const storage = fakeStorage();
    // Exactly what the form writes mid-typing: empty required fields.
    saveDraft(storage, [
      { ...sampleEntry, title: "", body: "" },
      { ...sampleEntry, publish_date: "2027-01-02", title: "Second" },
    ]);

    const restored = loadDraft(storage);
    expect(restored).toHaveLength(2);
    expect(restored?.[0].title).toBe("");
    expect(restored?.[1].title).toBe("Second");
  });

  it("ignores an all-empty draft so the form can seed with today", () => {
    const storage = fakeStorage();
    saveDraft(storage, [
      {
        publish_date: "",
        title: "",
        scripture_reference: "",
        scripture_text: "",
        body: "",
        reflection: "",
        prayer: "",
      },
    ]);
    expect(loadDraft(storage)).toBeNull();
  });

  it("survives corrupted storage without throwing", () => {
    expect(loadDraft(fakeStorage({ [DRAFT_KEY]: "{not json" }))).toBeNull();
    expect(loadDraft(fakeStorage({ [DRAFT_KEY]: '"just a string"' }))).toBeNull();
    expect(loadDraft(fakeStorage({ [DRAFT_KEY]: "42" }))).toBeNull();
    expect(loadDraft(fakeStorage({ [DRAFT_KEY]: "[]" }))).toBeNull();
  });

  it("coerces malformed entries to strings instead of dropping them", () => {
    const storage = fakeStorage({
      [DRAFT_KEY]: JSON.stringify([{ publish_date: 123, title: "Kept" }]),
    });
    const restored = loadDraft(storage);
    expect(restored).toEqual([
      {
        publish_date: "",
        title: "Kept",
        scripture_reference: "",
        scripture_text: "",
        body: "",
        reflection: "",
        prayer: "",
      },
    ]);
  });

  it("loads a draft saved before reflection existed (old drafts keep working)", () => {
    // Exactly what the previous version wrote: no reflection key at all.
    const storage = fakeStorage({
      [DRAFT_KEY]: JSON.stringify([
        {
          publish_date: "2027-01-01",
          title: "Pre-reflection draft",
          scripture_reference: "John 1:1",
          scripture_text: "In the beginning",
          body: "A body",
          prayer: "A prayer",
        },
      ]),
    });

    const restored = loadDraft(storage);
    expect(restored).toHaveLength(1);
    expect(restored?.[0].title).toBe("Pre-reflection draft");
    expect(restored?.[0].reflection).toBe(""); // restorable, not discardable
  });

  it("caps a restored draft at the submission limit", () => {
    const storage = fakeStorage({
      [DRAFT_KEY]: JSON.stringify(
        Array.from({ length: 40 }, (_, index) => ({
          ...sampleEntry,
          title: `T${index}`,
        })),
      ),
    });
    expect(loadDraft(storage)).toHaveLength(MAX_BULK_ENTRIES);
  });

  it("clearDraft removes only the draft key", () => {
    const storage = fakeStorage({ other: "kept" });
    saveDraft(storage, [sampleEntry]);
    clearDraft(storage);
    expect(loadDraft(storage)).toBeNull();
    expect(storage.dump()).toEqual({ other: "kept" });
  });
});

describe("nextDate (add-another chain)", () => {
  it("adds one day", () => {
    expect(nextDate("2027-01-01")).toBe("2027-01-02");
  });

  it("rolls over months and years", () => {
    expect(nextDate("2027-01-31")).toBe("2027-02-01");
    expect(nextDate("2027-12-31")).toBe("2028-01-01");
  });

  it("handles leap days", () => {
    expect(nextDate("2028-02-28")).toBe("2028-02-29");
    expect(nextDate("2027-02-28")).toBe("2027-03-01");
  });
});
