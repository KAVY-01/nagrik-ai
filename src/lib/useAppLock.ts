"use client";
import { useEffect } from "react";

/**
 * Full-screen app pages (the chat) lock page scrolling while they are visible.
 * Next 16 keeps a left page mounted but hidden; React runs effect cleanups when it hides,
 * so the lock is lifted as soon as you navigate away.
 */
export function useAppLock() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("app-lock");
    return () => html.classList.remove("app-lock");
  }, []);
}
