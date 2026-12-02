import { describe, expect, it } from "vitest";
import * as api from "../src/index";
import type {
  HatColors,
  HatCorner,
  HatOptions,
  TreeAlign,
  TreeColors,
  TreeOptions,
  XmasKitOptions,
} from "../src/index";

describe("public api", () => {
  it("exports init and nothing else at runtime", () => {
    expect(Object.keys(api)).toEqual(["init"]);
    expect(typeof api.init).toBe("function");
  });

  it("types the colours, corner and alignment options", () => {
    const corner: HatCorner = "top-left";
    const align: TreeAlign = "center";
    const hatColors: HatColors = { body: "#c00", trim: "#fff" };
    const treeColors: TreeColors = { star: "#ff0" };
    const hat: HatOptions = { corner, colors: hatColors };
    const tree: TreeOptions = { align, colors: treeColors };
    const options: XmasKitOptions = { hat, tree };

    expect(options.hat).toBe(hat);
    expect(options.tree).toBe(tree);
  });
});
