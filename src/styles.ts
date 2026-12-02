import { LAYER_ORDER } from "./layers";

export const STYLE_MARKER = "data-xmas-kit";

export interface StyleOptions {
  treeMinViewportWidth?: number;
}

const STYLES = `
.xmas-snow{position:fixed;inset:0;display:block;width:100%;height:100%;pointer-events:none;z-index:${LAYER_ORDER.snow}}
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
.xmas-lights-layer{pointer-events:none;line-height:0}
.xmas-lights-layer svg{display:block;width:100%;height:100%;overflow:visible}
.xmas-tree{pointer-events:none;line-height:0}
.xmas-tree--fixed{position:fixed;bottom:calc(24px + env(safe-area-inset-bottom,0px))}
.xmas-tree--left{left:calc(24px + env(safe-area-inset-left,0px))}
.xmas-tree--right{right:calc(24px + env(safe-area-inset-right,0px))}
.xmas-tree svg{
  display:block;
  width:100%;
  height:100%;
  overflow:visible;
  filter:drop-shadow(0 1px 1px rgb(2 6 23 / 40%));
}
.xmas-hat-layer{position:absolute;pointer-events:none;line-height:0}
.xmas-hat--small .xmas-hat-fold{display:none}
.xmas-hat-layer svg{
  display:block;
  width:100%;
  height:100%;
  overflow:visible;
  filter:drop-shadow(0 2px 4px rgb(2 6 23 / 35%));
}
@media (prefers-reduced-motion:no-preference){
  .xmas-lights-layer:not(.xmas-lights--still) .xmas-lights-bulb{animation:xmas-lights-twinkle 3.2s ease-in-out infinite}
  .xmas-lights-layer:not(.xmas-lights--still) .xmas-lights-halo{animation:xmas-lights-glow 3.2s ease-in-out infinite;animation-duration:inherit;animation-delay:inherit}
  .xmas-lights-layer:not(.xmas-lights--still) .xmas-lights-bulb--flicker .xmas-lights-halo{animation-name:xmas-lights-flicker}
  .xmas-tree-light{animation:xmas-tree-twinkle 2.8s ease-in-out infinite}
}
@keyframes xmas-lights-twinkle{0%,100%{opacity:1}45%{opacity:0.8}60%{opacity:0.78}80%{opacity:0.97}}
@keyframes xmas-lights-glow{0%,100%{opacity:1}40%{opacity:0.32}58%{opacity:0.25}78%{opacity:0.9}}
@keyframes xmas-lights-flicker{0%,100%{opacity:1}4%{opacity:0.3}7%{opacity:0.95}10%{opacity:0.4}13%{opacity:1}62%{opacity:0.85}}
@keyframes xmas-tree-twinkle{0%,100%{opacity:1}45%{opacity:0.55}72%{opacity:0.9}}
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

export function insertStyles(options: StyleOptions = {}): HTMLStyleElement {
  const style = document.createElement("style");
  style.setAttribute(STYLE_MARKER, "");
  const minViewportWidth = options.treeMinViewportWidth;
  const treeRule =
    minViewportWidth === undefined
      ? ""
      : `@media (width < ${minViewportWidth}px){.xmas-tree--fixed{display:none}}\n`;
  style.textContent = `${STYLES}${treeRule}`;
  (document.head ?? document.documentElement).append(style);
  return style;
}
