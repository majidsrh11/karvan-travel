"use client";

import * as React from "react";

/**
 * The copyright year, read on the client only.
 *
 * `new Date().getFullYear()` during prerender counts as "current time" in Next's
 * Cache Components rules and fails the build (Phase 3), so the server snapshot
 * is a constant and the real year arrives on the client. `useSyncExternalStore`
 * keeps it out of an effect, which the React Compiler lint forbids.
 */
const SERVER_YEAR = 2026;

function subscribe() {
  return () => {};
}

function getSnapshot(): number {
  return new Date().getFullYear();
}

function getServerSnapshot(): number {
  return SERVER_YEAR;
}

export function CopyrightYear() {
  const year = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return <>{year}</>;
}
