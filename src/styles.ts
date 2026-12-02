export const STYLE_MARKER = "data-xmas-kit";

const STYLES = `
.xmas-snow{position:fixed;inset:0;display:block;width:100%;height:100%;pointer-events:none}
.xmas-cap-layer{
  position:absolute;
  left:0;
  right:0;
  pointer-events:none;
  animation:xmas-cap-grow 600ms cubic-bezier(0.22,0.9,0.3,1) both;
}
.xmas-cap-layer svg{
  display:block;
  width:100%;
  height:100%;
  overflow:visible;
  filter:drop-shadow(0 1px 2px rgb(15 23 42 / 25%));
}
@keyframes xmas-cap-grow{from{opacity:0;transform:scaleY(0)}to{opacity:1;transform:scaleY(1)}}
.xmas-toggle{
  position:fixed;
  display:grid;
  place-items:center;
  inline-size:44px;
  block-size:44px;
  min-inline-size:44px;
  min-block-size:44px;
  padding:0;
  margin:0;
  border:1px solid rgb(255 255 255 / 28%);
  border-radius:999px;
  background:rgb(15 23 42 / 72%);
  color:#f8fafc;
  box-shadow:0 8px 20px rgb(2 6 23 / 35%);
  cursor:pointer;
  transition:transform 180ms ease,opacity 180ms ease;
}
.xmas-toggle--left{left:calc(16px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px))}
.xmas-toggle--right{right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px))}
.xmas-toggle:hover{transform:scale(1.06)}
.xmas-toggle:active{transform:scale(0.94)}
.xmas-toggle[aria-pressed="false"]{opacity:0.6}
.xmas-toggle:focus-visible{outline:2px solid #f8fafc;outline-offset:3px}
.xmas-toggle svg{display:block}
@media (prefers-reduced-motion:reduce){.xmas-toggle{transition:none}.xmas-cap-layer{animation:none}}
@media (forced-colors:active){.xmas-toggle{background:Canvas;color:CanvasText;border-color:CanvasText}}
`;

export function insertStyles(): HTMLStyleElement {
  const style = document.createElement("style");
  style.setAttribute(STYLE_MARKER, "");
  style.textContent = STYLES;
  (document.head ?? document.documentElement).append(style);
  return style;
}
