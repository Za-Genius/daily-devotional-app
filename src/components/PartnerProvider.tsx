import { useMemo, useRef, useState, type ReactNode } from "react";
import { PartnerContext, type PartnerContextValue } from "../lib/partner-context";
import PartnerModal from "./PartnerModal";

/**
 * Owns the one and only Partner modal: both triggers call `openPartner`,
 * and Layout decides whether the public site's partner UI exists at all
 * for the current route.
 */
export function PartnerProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState<PartnerContextValue["share"]>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const value = useMemo<PartnerContextValue>(
    () => ({
      enabled,
      share,
      openPartner: (opener) => {
        openerRef.current = opener;
        setOpen(true);
      },
      registerShare: setShare,
    }),
    [enabled, share],
  );

  return (
    <PartnerContext.Provider value={value}>
      {children}
      {/* Admin pages never render the modal at all. */}
      {enabled ? (
        <PartnerModal
          open={open}
          share={share}
          openerRef={openerRef}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </PartnerContext.Provider>
  );
}
