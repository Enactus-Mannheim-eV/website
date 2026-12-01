import { describe, expect, it } from "vitest";
import { developerCredit, developerCreditSchema } from "@/content/credit";

describe("content/credit", () => {
  it("points at the developer's site", () => {
    expect(developerCredit.url).toBe("https://mkoncz.me");
  });

  it("validates the exported credit", () => {
    expect(() => developerCreditSchema.parse(developerCredit)).not.toThrow();
  });

  it("rejects a malformed or non-https URL", () => {
    expect(() => developerCreditSchema.parse({ url: "mkoncz.me" })).toThrow();
    expect(() => developerCreditSchema.parse({ url: "http://mkoncz.me" })).toThrow();
  });
});
