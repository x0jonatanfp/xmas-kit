import { LAYER_ORDER } from "./layers";
import { CAROL_DURATION_MS, carolKeyframes } from "./lights-rhythm";
import { SNOW_SHARE_PROPERTY } from "./modules/accumulation";
import { SNOW_PACE_PROPERTY } from "./modules/caps";
import { TREE_RIM_WIDTH } from "./svg/tree";

export const STYLE_MARKER = "data-xmas-kit";

export interface StyleOptions {
  treeMinViewportWidth?: number;
}

const FRESH_SNOW_LEVEL = 0.15;
const SNOW_LEVEL = `min(1,${FRESH_SNOW_LEVEL} + ${1 - FRESH_SNOW_LEVEL}*var(${SNOW_SHARE_PROPERTY},1)*var(${SNOW_PACE_PROPERTY},1))`;
const SETTLE = "transition:transform 1s linear";

const STYLES = `
.xmas-snow{position:fixed;inset:0;display:block;width:100%;height:100%;pointer-events:none;z-index:${LAYER_ORDER.snow}}
.xmas-cap-layer{
  position:absolute;
  left:0;
  right:0;
  pointer-events:none;
  transform:scaleY(${SNOW_LEVEL});
  ${SETTLE};
  animation:xmas-cap-grow 600ms cubic-bezier(0.22,0.9,0.3,1) backwards;
}
.xmas-cap-layer svg{
  display:block;
  width:100%;
  height:100%;
  overflow:visible;
  filter:drop-shadow(0 1px 2px rgb(15 23 42 / 25%));
}
@keyframes xmas-cap-grow{from{opacity:0;transform:scaleY(0)}}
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
.xmas-tree-rim{stroke-width:calc(${TREE_RIM_WIDTH}px * ${SNOW_LEVEL})}
.xmas-tree-tip,.xmas-tree-drip,.xmas-tree-ground{transform-box:fill-box;transform-origin:50% 0;${SETTLE}}
.xmas-tree-tip{transform:scale(${SNOW_LEVEL})}
.xmas-tree-drip{transform:scaleY(${SNOW_LEVEL})}
.xmas-tree-ground{transform-origin:50% 100%;transform:scaleY(${SNOW_LEVEL})}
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
  .xmas-light-point--breathing{animation:xmas-light-breathe var(--xmas-breath) ease-in-out var(--xmas-breath-phase) infinite alternate}
  .xmas-lights-bulb--twinkle .xmas-lights-glass,.xmas-tree-light-core{animation:xmas-lights-twinkle ${CAROL_DURATION_MS}ms ease-in-out calc(var(--xmas-twinkle-delay) - ${CAROL_DURATION_MS}ms - var(--xmas-carol-phase, 0ms)) infinite backwards}
  .xmas-lights-bulb--twinkle .xmas-lights-halo,.xmas-tree-light-halo{animation:xmas-lights-glow ${CAROL_DURATION_MS}ms ease-in-out calc(var(--xmas-twinkle-delay) - ${CAROL_DURATION_MS}ms - var(--xmas-carol-phase, 0ms)) infinite backwards}
}
@keyframes xmas-light-breathe{from{opacity:0.3}to{opacity:1}}
@keyframes xmas-lights-twinkle{${carolKeyframes(0.45)}}
@keyframes xmas-lights-glow{${carolKeyframes(0.1)}}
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
@media (prefers-reduced-motion:reduce){.xmas-toggle{transition:none}.xmas-cap-layer{animation:none}.xmas-cap-layer,.xmas-tree-tip,.xmas-tree-drip,.xmas-tree-ground{transition:none}}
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
