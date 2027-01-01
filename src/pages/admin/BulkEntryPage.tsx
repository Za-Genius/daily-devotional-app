import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import DevotionalFields from "../../components/DevotionalFields";
import { ErrorState, LoadingState } from "../../components/states";
import {
  ApiError,
  createDevotionalsBulk,
  fetchAdminDevotionals,
} from "../../lib/api";
import {
  clearDraft,
  loadDraft,
  MAX_BULK_ENTRIES,
  saveDraft,
} from "../../lib/bulk-draft";
import {
  devotionalSchema,
  fieldErrorsFrom,
  type DevotionalInput,
} from "../../lib/devotional-schema";
import { formatDate, nextDate } from "../../lib/format";
import { clearPreview, savePreview } from "../../lib/preview";

type Card = {
  id: string;
  values: DevotionalInput;
  errors: Record<string, string>;
};

type Banner = { text: string; login?: boolean };

let cardCounter = 0;

function createCard(publishDate: string): Card {
  cardCounter += 1;
  return {
    id: `card-${cardCounter}`,
    values: {
      publish_date: publishDate,
      title: "",
      scripture_reference: "",
      scripture_text: "",
      body: "",
      reflection: "",
      prayer: "",
    },
    errors: {},
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

/** Narrow the 400 body's `entries` array into usable field errors. */
function toServerEntryErrors(value: unknown): Array<{
  index: number;
  fields: Record<string, string>;
}> {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const record = asRecord(item);
    if (
      record === null ||
      typeof record.index !== "number" ||
      typeof record.fields !== "object" ||
      record.fields === null
    ) {
      return [];
    }
    return [{ index: record.index, fields: record.fields as Record<string, string> }];
  });
}

function EntryCard({
  card,
  index,
  duplicateWith,
  canRemove,
  onRemove,
  onEdit,
  onPreview,
}: {
  card: Card;
  index: number;
  /** Indices of other cards sharing this card's date (empty when unique). */
  duplicateWith: number[];
  canRemove: boolean;
  onRemove: (id: string) => void;
  onEdit: <K extends keyof DevotionalInput>(
    id: string,
    field: K,
    value: DevotionalInput[K],
  ) => void;
  onPreview: (id: string) => void;
}) {
  const change = <K extends keyof DevotionalInput>(
    field: K,
    value: DevotionalInput[K],
  ) => onEdit(card.id, field, value);

  // Live duplicate flagging (AGENTS.md): a shared date is marked on every
  // card that uses it, naming the other entries involved.
  const errors: Record<string, string> = { ...card.errors };
  if (duplicateWith.length > 0) {
    errors.publish_date = `This date is also used by ${duplicateWith
      .map((other) => `entry ${other + 1}`)
      .join(", ")}.`;
  }

  const hasErrors = Object.keys(errors).length > 0;
  const datePreview =
    /^\d{4}-\d{2}-\d{2}$/.test(card.values.publish_date)
      ? formatDate(card.values.publish_date)
      : null;

  return (
    <section
      id={`bulk-card-${card.id}`}
      className={`rounded-2xl bg-white p-5 ${
        hasErrors
          ? "border border-red-300 ring-1 ring-red-100"
          : "border border-stone-200"
      }`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-stone-900">Entry {index + 1}</h2>
          {datePreview ? (
            <p className="text-sm text-stone-500">{datePreview}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => onPreview(card.id)}
            title="See this entry as readers will"
            className="rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() => onRemove(card.id)}
            disabled={!canRemove}
            title={
              canRemove ? "Remove this entry" : "At least one entry is required"
            }
            className="rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Remove
          </button>
        </div>
      </div>

      <DevotionalFields
        idPrefix={`bulk-${card.id}-`}
        values={card.values}
        errors={errors}
        onChange={change}
      />
    </section>
  );
}

/**
 * Bulk entry (AGENTS.md): one card per devotional, "Add another" chains
 * dates, duplicates are flagged before submitting, the server saves all or
 * nothing, and the unsent form is kept in localStorage until a successful
 * save.
 */
export default function BulkEntryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // The server's today (Africa/Lagos) seeds the first card — never the
  // browser clock. Shares the cache with the dashboard.
  const listQuery = useQuery({
    queryKey: ["admin", "devotionals"],
    queryFn: fetchAdminDevotionals,
  });

  // Restore an unsent draft once; a restored draft owns every date and is
  // never re-seeded with today.
  const [restoredDraft] = useState(() => loadDraft(window.localStorage));
  const [cards, setCards] = useState<Card[]>(() =>
    restoredDraft
      ? restoredDraft.map((values) => ({ ...createCard(values.publish_date), values }))
      : [createCard("")],
  );
  const [banner, setBanner] = useState<Banner | null>(null);
  const savedRef = useRef(false);
  const seededRef = useRef(false);

  // Auto-save on every change; cleared only after a successful save.
  useEffect(() => {
    if (savedRef.current) return;
    saveDraft(
      window.localStorage,
      cards.map((card) => card.values),
    );
  }, [cards]);

  // Seed the first card with the server's date, once, only when starting
  // fresh (a restored draft keeps its own dates).
  useEffect(() => {
    const today = listQuery.data?.today;
    if (!today || seededRef.current || restoredDraft !== null) return;
    seededRef.current = true;
    setCards((current) =>
      current.map((card, index) =>
        index === 0 && card.values.publish_date === ""
          ? { ...card, values: { ...card.values, publish_date: today } }
          : card,
      ),
    );
  }, [listQuery.data, restoredDraft]);

  // date -> indices of the cards that use it (only dates used twice+).
  const duplicateDates = useMemo(() => {
    const byDate = new Map<string, number[]>();
    cards.forEach((card, index) => {
      const date = card.values.publish_date;
      if (date === "") return;
      byDate.set(date, [...(byDate.get(date) ?? []), index]);
    });
    return new Map(
      [...byDate].filter(([, indices]) => indices.length > 1),
    );
  }, [cards]);

  function duplicateIndicesFor(card: Card, index: number): number[] {
    const indices = duplicateDates.get(card.values.publish_date);
    if (!indices) return [];
    return indices.filter((other) => other !== index);
  }

  function scrollToCard(id: string | undefined) {
    if (id === undefined) return;
    document
      .getElementById(`bulk-card-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function updateCard<K extends keyof DevotionalInput>(
    id: string,
    field: K,
    value: DevotionalInput[K],
  ) {
    setCards((current) =>
      current.map((card) => {
        if (card.id !== id) return card;
        const errors = { ...card.errors };
        delete errors[field];
        return {
          ...card,
          values: { ...card.values, [field]: value },
          errors,
        };
      }),
    );
  }

  function addCard() {
    if (cards.length >= MAX_BULK_ENTRIES) return;
    const previous = cards[cards.length - 1]?.values.publish_date ?? "";
    // "Add another" chains the date: previous card's date + 1 day. An
    // unusable previous date leaves the new card's date empty to fill in.
    const next = /^\d{4}-\d{2}-\d{2}$/.test(previous)
      ? nextDate(previous)
      : "";
    const card = createCard(next);
    setCards((current) => [...current, card]);
    requestAnimationFrame(() => scrollToCard(card.id));
  }

  function removeCard(id: string) {
    if (cards.length <= 1) return;
    setCards((current) => current.filter((card) => card.id !== id));
  }

  // Snapshot this card for the preview page. Returning lands back here,
  // where the localStorage draft restores every card exactly as left.
  function previewCard(id: string) {
    const card = cards.find((entry) => entry.id === id);
    if (card === undefined) return;
    savePreview(window.sessionStorage, {
      values: card.values,
      returnTo: "/admin/bulk",
    });
    navigate("/admin/preview");
  }

  const saveMutation = useMutation({
    mutationFn: createDevotionalsBulk,
    onSuccess: () => {
      savedRef.current = true;
      clearDraft(window.localStorage);
      clearPreview(window.sessionStorage);
      queryClient.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      navigate("/admin");
    },
    onError: (error) => {
      const record = error instanceof ApiError ? asRecord(error.body) : null;

      // 400: the server names the failing entries — show each on its card.
      if (error instanceof ApiError && error.status === 400 && record) {
        const serverErrors = toServerEntryErrors(record.entries);
        if (serverErrors.length > 0) {
          setCards((current) =>
            current.map((card, index) => {
              const match = serverErrors.find((entry) => entry.index === index);
              return match
                ? { ...card, errors: { ...card.errors, ...match.fields } }
                : card;
            }),
          );
          setBanner({
            text: `${error.message} — nothing was saved. Fix the highlighted entries and try again.`,
          });
          scrollToCard(cards[serverErrors[0].index]?.id);
          return;
        }
      }

      // 409: a date clash — the message already names the date; point at
      // the entry that carries it.
      if (error instanceof ApiError && error.status === 409 && record) {
        const index = typeof record.index === "number" ? record.index : -1;
        if (index >= 0 && index < cards.length) {
          setCards((current) =>
            current.map((card, cardIndex) =>
              cardIndex === index
                ? {
                    ...card,
                    errors: { ...card.errors, publish_date: error.message },
                  }
                : card,
            ),
          );
          setBanner({ text: `Nothing was saved. ${error.message}` });
          scrollToCard(cards[index].id);
          return;
        }
      }

      if (error instanceof ApiError && error.status === 401) {
        setBanner({
          text: "Your session has expired. Your draft is saved on this device — sign in again to continue.",
          login: true,
        });
        return;
      }

      setBanner({
        text: `${error instanceof Error ? error.message : "Something went wrong"} — nothing was saved. Your draft is kept on this device.`,
      });
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    // Flag duplicate dates before submitting (AGENTS.md).
    if (duplicateDates.size > 0) {
      const firstIndex = [...duplicateDates.values()][0][0];
      const description = [...duplicateDates]
        .map(
          ([date, indices]) =>
            `${date} (entries ${indices.map((i) => i + 1).join(", ")})`,
        )
        .join("; ");
      setBanner({
        text: `Duplicate publish dates — nothing was submitted: ${description}.`,
      });
      scrollToCard(cards[firstIndex]?.id);
      return;
    }

    // Validate every card with the same schema the server uses.
    const results = cards.map((card) =>
      devotionalSchema.safeParse(card.values),
    );
    const nextErrors: Record<string, string>[] = [];
    const values: DevotionalInput[] = [];
    let firstInvalid = -1;
    results.forEach((result, index) => {
      if (result.success) {
        nextErrors.push({});
        values.push(result.data);
      } else {
        nextErrors.push(fieldErrorsFrom(result.error));
        if (firstInvalid < 0) firstInvalid = index;
      }
    });

    setCards((current) =>
      current.map((card, index) => ({ ...card, errors: nextErrors[index] })),
    );

    if (firstInvalid >= 0) {
      setBanner({
        text: "Fix the highlighted fields before saving — nothing was submitted.",
      });
      scrollToCard(cards[firstInvalid]?.id);
      return;
    }

    saveMutation.mutate(values);
  }

  if (listQuery.isPending) {
    return <LoadingState label="Loading" />;
  }

  if (listQuery.isError) {
    return (
      <ErrorState
        message={listQuery.error.message || "Something went wrong."}
        onRetry={() => listQuery.refetch()}
      />
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          to="/admin"
          className="text-sm font-medium text-stone-600 underline underline-offset-4 hover:text-stone-900"
        >
          ← Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">
          Bulk entry
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Up to {MAX_BULK_ENTRIES} devotionals in one all-or-nothing save.
          Everything you type is kept on this device until it saves.
        </p>
      </div>

      {banner ? (
        <p
          role="alert"
          className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200"
        >
          {banner.text}
          {banner.login ? (
            <>
              {" "}
              <Link
                to="/admin/login"
                className="font-medium underline underline-offset-2"
              >
                Sign in again
              </Link>
            </>
          ) : null}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {cards.map((card, index) => (
          <EntryCard
            key={card.id}
            card={card}
            index={index}
            duplicateWith={duplicateIndicesFor(card, index)}
            canRemove={cards.length > 1}
            onRemove={removeCard}
            onEdit={updateCard}
            onPreview={previewCard}
          />
        ))}

        <div>
          <button
            type="button"
            onClick={addCard}
            disabled={cards.length >= MAX_BULK_ENTRIES}
            className="w-full rounded-2xl border-2 border-dashed border-stone-300 px-4 py-3 text-sm font-medium text-stone-600 transition hover:border-stone-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cards.length >= MAX_BULK_ENTRIES
              ? `Maximum of ${MAX_BULK_ENTRIES} entries reached`
              : "+ Add another entry"}
          </button>
          <p className="mt-2 text-right text-xs text-stone-500">
            {cards.length} of {MAX_BULK_ENTRIES} entries
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="rounded-xl bg-stone-900 px-5 py-2.5 font-medium text-white transition hover:bg-stone-700 disabled:opacity-60"
          >
            {saveMutation.isPending
              ? "Saving…"
              : `Save ${cards.length} devotional${cards.length === 1 ? "" : "s"}`}
          </button>
        </div>
      </form>
    </div>
  );
}
