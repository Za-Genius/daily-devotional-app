import { createContext, useContext } from "react";
import type { PartnerShare } from "../components/PartnerModal";

export type PartnerContextValue = {
  /** False on admin routes: neither trigger (nor the modal) renders. */
  enabled: boolean;
  /** The devotional currently on screen, for the modal's share button. */
  share: PartnerShare | null;
  /** Opens the modal, remembering which control opened it. */
  openPartner: (opener: HTMLElement | null) => void;
  /** DevotionalView reports which devotional it is showing. */
  registerShare: (share: PartnerShare | null) => void;
};

// `enabled: false` by default, so components rendered outside the
// provider — unit tests, in particular — show no triggers at all.
export const PartnerContext = createContext<PartnerContextValue>({
  enabled: false,
  share: null,
  openPartner: () => {},
  registerShare: () => {},
});

export function usePartner(): PartnerContextValue {
  return useContext(PartnerContext);
}
