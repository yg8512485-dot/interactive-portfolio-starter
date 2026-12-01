"use client";

import { useSyncExternalStore } from "react";

let motionQuery: MediaQueryList | undefined;

function getQuery() {
  return (motionQuery ??= window.matchMedia("(prefers-reduced-motion: reduce)"));
}

function subscribe(onChange: () => void) {
  const query = getQuery();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getPreference() {
  return getQuery().matches;
}

function getServerPreference() {
  return false;
}

export function useMotionPreference() {
  return useSyncExternalStore(subscribe, getPreference, getServerPreference);
}
