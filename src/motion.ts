const QUERY = "(prefers-reduced-motion: reduce)";

function reducedMotionQuery(): MediaQueryList | null {
  if (typeof globalThis.matchMedia !== "function") {
    return null;
  }
  try {
    return globalThis.matchMedia(QUERY);
  } catch {
    return null;
  }
}

export function prefersReducedMotion(): boolean {
  return reducedMotionQuery()?.matches ?? false;
}

export function watchReducedMotion(listener: (reduced: boolean) => void): () => void {
  const query = reducedMotionQuery();
  if (!query) {
    return () => {};
  }
  const handleChange = (event: MediaQueryListEvent) => listener(event.matches);
  query.addEventListener("change", handleChange);
  return () => query.removeEventListener("change", handleChange);
}
