import { describe, expect, it } from "vitest";
import packageJson from "../package.json";

const manifest = packageJson as Record<string, unknown>;

describe("package manifest", () => {
  it("can be published: it is not private and ships only the build", () => {
    expect(manifest.private).toBeUndefined();
    expect(manifest.files).toEqual(["dist"]);
    expect(manifest.license).toBe("MIT");
  });

  it("points the entries at the files tsup writes", () => {
    expect(manifest.module).toBe("./dist/xmas-kit.js");
    expect(manifest.types).toBe("./dist/xmas-kit.d.ts");
    expect(manifest.exports).toEqual({
      ".": { types: "./dist/xmas-kit.d.ts", default: "./dist/xmas-kit.js" },
      "./global": "./dist/xmas-kit.global.js",
    });
  });

  it("serves the script-tag build from the CDNs", () => {
    expect(manifest.unpkg).toBe("./dist/xmas-kit.global.js");
    expect(manifest.jsdelivr).toBe("./dist/xmas-kit.global.js");
  });

  it("builds before publishing and links the repository", () => {
    expect((manifest.scripts as Record<string, string>).prepublishOnly).toBe("pnpm build");
    expect(manifest.repository).toEqual({ type: "git", url: "git+https://github.com/x0jonatanfp/xmas-kit.git" });
  });

  it("has no runtime dependencies", () => {
    expect(manifest.dependencies).toBeUndefined();
  });
});
