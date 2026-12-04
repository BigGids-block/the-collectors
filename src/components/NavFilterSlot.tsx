"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * The masthead's filter slot.
 *
 * The library's controls belong in the nav bar itself, not in a second rail
 * under it. The explorer owns the filter state, so rather than lifting that
 * state up it portals its controls into a slot the masthead renders. While a
 * slot is filled the masthead's own search steps aside, so there is only ever
 * one search field — and it is the live one, wired straight to the grid.
 */
const Ctx = createContext<{ filled: boolean; setFilled: (v: boolean) => void }>({
  filled: false,
  setFilled: () => {},
});

export function NavFilterProvider({ children }: { children: ReactNode }) {
  const [filled, setFilled] = useState(false);
  return <Ctx.Provider value={{ filled, setFilled }}>{children}</Ctx.Provider>;
}

export function useNavSlotFilled() {
  return useContext(Ctx).filled;
}

/** Claims the slot for as long as the caller is mounted. */
export function useClaimNavSlot(active: boolean) {
  const { setFilled } = useContext(Ctx);
  const [node, setNode] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!active) return;
    setNode(document.getElementById("nav-filter-slot"));
    setFilled(true);
    return () => setFilled(false);
  }, [active, setFilled]);
  return node;
}
