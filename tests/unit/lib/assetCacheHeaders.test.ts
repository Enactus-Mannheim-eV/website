import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ASSET_CACHE_CONTROL, ASSET_CACHE_HEADER_RULES, CACHED_ASSET_FOLDERS } from "@/lib/assetCacheHeaders";

describe("asset cache headers", () => {
  it("gives every listed public folder one rule with the shared policy", () => {
    expect(ASSET_CACHE_HEADER_RULES).toHaveLength(CACHED_ASSET_FOLDERS.length);
    for (const rule of ASSET_CACHE_HEADER_RULES) {
      expect(rule.headers).toEqual([{ key: "Cache-Control", value: ASSET_CACHE_CONTROL }]);
    }
  });

  it("only targets folders that exist under public/, so a rename cannot leave a dead rule", () => {
    for (const folder of CACHED_ASSET_FOLDERS) {
      expect(existsSync(join(process.cwd(), "public", folder))).toBe(true);
    }
  });

  it("never marks files immutable, because their names are not fingerprinted", () => {
    expect(ASSET_CACHE_CONTROL).not.toContain("immutable");
  });

  it("leaves /downloads alone, where a PDF is replaced under the same name", () => {
    expect(CACHED_ASSET_FOLDERS).not.toContain("downloads" as never);
  });
});
