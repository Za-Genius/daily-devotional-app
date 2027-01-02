import { useEffect, useRef, useState } from "react";
import {
  PARTNER,
  accountDigits,
  devotionalUrl,
  whatsappShareUrl,
} from "../lib/partner";

/** The devotional the modal offers to share — reported by DevotionalView. */
export type PartnerShare = {
  title: string;
  date: string;
  /** True only when this devotional IS today's (server-computed). */
  isToday: boolean;
};

/** How long the Copy button reads "Copied". */
const COPY_RESET_MS = 2000;

/**
 * The single "Partner With Us" modal, opened by either trigger.
 *
 * Native <dialog> + showModal(): the browser gives us the top layer, the
 * focus trap and Escape-to-close; we add the X button, backdrop clicks,
 * the scroll lock and the focus return. Every close path funnels through
 * the dialog's "close" event, so state, scroll and focus are restored in
 * exactly one place.
 */
export default function PartnerModal({
  open,
  share,
  openerRef,
  onClose,
}: {
  open: boolean;
  share: PartnerShare | null;
  /** The control that opened the modal; focused again when it closes. */
  openerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);

  // Keep the close callback in a ref so the "close" listener below stays
  // attached for the modal's whole lifetime.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Open/close the native dialog. showModal() does not stop the page
  // scrolling behind it, so the lock is ours to apply and to release.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // The one place a close is handled: X, Escape, backdrop click and
  // programmatic close all end up here via the "close" event.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      document.body.style.overflow = "";
      onCloseRef.current();
      openerRef.current?.focus();
      openerRef.current = null;
    };
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
      document.body.style.overflow = ""; // never leave the page locked
    };
  }, [openerRef]);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  /** Copy the digits only; "Copied" for 2s, or an honest failure note. */
  const copyNumber = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(accountDigits());
      setCopyState("copied");
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(
        () => setCopyState("idle"),
        COPY_RESET_MS,
      );
    } catch {
      // Nothing to fall back on: the number below stays selectable, so
      // the reader can still take it by hand.
      setCopyState("failed");
    }
  };

  const shareDevotional = () => {
    if (!share) return;
    const url = devotionalUrl(window.location.origin, share.date);
    if (typeof navigator.share === "function") {
      navigator.share({ title: share.title, url }).catch(() => {
        // The reader dismissed the share sheet — not an error.
      });
      return;
    }
    // No Web Share API: hand the same title + URL to WhatsApp instead.
    window.open(
      whatsappShareUrl(`${share.title} ${url}`),
      "_blank",
      "noopener,noreferrer",
    );
  };

  // The browser already closes modal dialogs on Escape; doing it here
  // keeps the behaviour explicit (and covered by tests) and is a no-op
  // if the dialog has already closed.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape") dialogRef.current?.close();
  };

  // A click that lands on the dialog element itself is either the
  // backdrop or the dialog's own padding — only the backdrop closes it.
  const handleDialogClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = event.currentTarget;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) dialog.close();
  };

  return (
    <dialog
      ref={dialogRef}
      id="partner-dialog"
      aria-labelledby="partner-dialog-title"
      onClick={handleDialogClick}
      onKeyDown={handleKeyDown}
      /* Phones: bottom sheet, 90dvh tall, scrolling inside itself.
         From 640px: centred, 440px wide. The backdrop is the navy of
         the design. Everything below overrides the UA dialog styles
         (inset: 0, fit-content width, calc() max sizes). */
      className="fixed bottom-0 left-0 right-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-0 text-[#14243b] shadow-2xl sm:bottom-auto sm:left-1/2 sm:right-auto sm:top-1/2 sm:h-fit sm:max-h-[90dvh] sm:w-[440px] sm:max-w-[440px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl [&::backdrop]:bg-[#14243b]/75"
    >
      <header className="flex items-start justify-between gap-4 bg-[#14243b] px-6 pt-6 pb-5">
        <div>
          <h2
            id="partner-dialog-title"
            className="font-serif text-3xl font-bold text-white"
          >
            {PARTNER.heading}
          </h2>
          {/* The yellow rule under the heading, as printed. */}
          <span
            aria-hidden="true"
            className="mt-4 block h-1.5 w-24 bg-[#f2c230]"
          />
        </div>
        <button
          type="button"
          aria-label={PARTNER.close}
          onClick={() => dialogRef.current?.close()}
          className="-mt-1 -mr-2 shrink-0 rounded-full p-2 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2c230]"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="px-6 pt-6 pb-7">
        <p className="text-base leading-7">{PARTNER.intro}</p>

        <blockquote className="mt-5 rounded-xl bg-[#eef0f5] px-5 py-5 font-serif text-lg leading-8 italic">
          <p>&ldquo;{PARTNER.quote}&rdquo;</p>
          <footer className="mt-2 text-base italic">
            {PARTNER.quoteReference}
          </footer>
        </blockquote>

        <div className="mt-6">
          {PARTNER.actions.map((action) => (
            <div
              key={action.label}
              className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-stone-200 py-4"
            >
              <span className="text-sm font-semibold tracking-widest">
                {action.label}
              </span>
              <span className="text-base leading-7">{action.text}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-stone-200 px-5 py-5">
          <p className="text-xs font-semibold tracking-widest text-stone-500">
            {PARTNER.account.nameLabel}
          </p>
          <p className="mt-1 text-lg font-bold">{PARTNER.account.name}</p>

          <p className="mt-4 text-xs font-semibold tracking-widest text-stone-500">
            {PARTNER.account.bankLabel}
          </p>
          <p className="mt-1 text-lg font-bold">{PARTNER.account.bank}</p>

          <div className="mt-4 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-widest text-stone-500">
                {PARTNER.account.numberLabel}
              </p>
              {/* Plain selectable text on purpose: when the Copy button
                  fails, the reader can still take the number by hand. */}
              <p className="mt-1 text-3xl font-bold tracking-tight">
                {PARTNER.account.number}
              </p>
            </div>
            <button
              type="button"
              onClick={copyNumber}
              className="shrink-0 rounded-lg bg-[#f2c230] px-5 py-2.5 text-sm font-bold text-[#14243b] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14243b]"
            >
              {copyState === "copied" ? PARTNER.copied : PARTNER.copy}
            </button>
          </div>

          {copyState === "failed" ? (
            <p role="status" className="mt-2 text-sm text-red-700">
              {PARTNER.copyFailed}
            </p>
          ) : null}

          <p className="mt-4 text-xs font-semibold tracking-widest text-stone-500">
            {PARTNER.account.narrationLabel}
          </p>
          <p className="mt-1 text-lg font-bold">{PARTNER.account.narration}</p>
        </div>

        {share ? (
          <button
            type="button"
            onClick={shareDevotional}
            className="mt-6 w-full rounded-xl bg-[#14243b] px-5 py-4 text-base font-semibold text-white transition hover:bg-[#1d3050] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2c230]"
          >
            {share.isToday ? PARTNER.shareToday : PARTNER.sharePast}
          </button>
        ) : null}

        <div className="mt-6 text-center text-sm leading-7 text-stone-500">
          <a
            href={`mailto:${PARTNER.email}`}
            className="hover:text-[#14243b] hover:underline"
          >
            {PARTNER.email}
          </a>
          <span aria-hidden="true"> · </span>
          <a
            href={`tel:${PARTNER.phone}`}
            className="hover:text-[#14243b] hover:underline"
          >
            {PARTNER.phone}
          </a>
          <br />
          Instagram{" "}
          <a
            href={PARTNER.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#14243b] hover:underline"
          >
            {PARTNER.instagramHandle}
          </a>
        </div>
      </div>
    </dialog>
  );
}
