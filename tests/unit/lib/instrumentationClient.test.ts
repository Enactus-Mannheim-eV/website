// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";

describe("client instrumentation", () => {
  it("switches Zod to jitless mode so the strict CSP never sees its eval probe", async () => {
    await import("@/instrumentation-client");
    expect(z.config().jitless).toBe(true);
  });
});
