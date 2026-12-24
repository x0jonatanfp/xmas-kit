export const DECORATION_SELECTOR = [
  ".xmas-snow",
  ".xmas-cap-layer",
  ".xmas-lights-layer",
  ".xmas-tree",
  ".xmas-hat-layer",
  ".xmas-toggle",
].join(",");

function isDecoration(node: Node): boolean {
  return "closest" in node && (node as Element).closest(DECORATION_SELECTOR) !== null;
}

function changesPage(record: MutationRecord): boolean {
  if (isDecoration(record.target)) {
    return false;
  }
  return [...record.addedNodes, ...record.removedNodes].some((node) => !isDecoration(node));
}

export function observePage(onChange: () => void): MutationObserver | null {
  if (typeof MutationObserver === "undefined") {
    return null;
  }
  const observer = new MutationObserver((records) => {
    if (records.some(changesPage)) {
      onChange();
    }
  });
  observer.observe(document.body ?? document.documentElement, { childList: true, subtree: true });
  return observer;
}
