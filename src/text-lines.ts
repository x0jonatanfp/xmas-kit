import type { TextLine } from "./light-points";

export function textLines(element: Element): TextLine[] {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const rects: DOMRect[] = [];
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    rects.push(...range.getClientRects());
  }
  const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
  const lines: DOMRect[][] = [];
  for (const rect of rects) {
    if (rect.width === 0 || rect.height === 0) {
      continue;
    }
    const center = rect.top + rect.height / 2;
    const line = lines.find(([first]) => center > first!.top && center < first!.bottom);
    if (line) {
      line.push(rect);
    } else {
      lines.push([rect]);
    }
  }
  return lines.map((line) => {
    const left = Math.min(...line.map((rect) => rect.left));
    const right = Math.max(...line.map((rect) => rect.right));
    const top = Math.min(...line.map((rect) => rect.top));
    const bottom = Math.max(...line.map((rect) => rect.bottom));
    const height = lineHeight || bottom - top;
    return { left, top: (top + bottom - height) / 2, width: right - left, height };
  });
}
