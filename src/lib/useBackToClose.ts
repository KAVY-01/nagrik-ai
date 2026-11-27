"use client";
import { useEffect, useRef } from "react";

/**
 * While `open`, the phone/browser Back button closes the overlay instead of leaving the page
 * (like native apps). Closing it any other way removes the extra history entry again.
 */
export function useBackToClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const marker = { nagrikOverlay: Math.random() };
    history.pushState(marker, "");
    let poppedByBack = false;
    const onPop = () => { poppedByBack = true; closeRef.current(); };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Closed via a button: drop the entry we added so Back still leaves normally.
      if (!poppedByBack && history.state && (history.state as { nagrikOverlay?: number }).nagrikOverlay === marker.nagrikOverlay) history.back();
    };
  }, [open]);
}
