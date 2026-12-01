"use client";

import { useSyncExternalStore } from "react";

export function desktopViewport() {
  return window.matchMedia("(min-width: 1024px)");
}

function subscribe(onChange: () => void) {
  const viewport = desktopViewport();
  viewport.addEventListener("change", onChange);
  return () => viewport.removeEventListener("change", onChange);
}

export function useDesktopViewport() {
  return useSyncExternalStore(subscribe, () => desktopViewport().matches, () => false);
}
