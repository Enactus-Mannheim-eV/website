import { afterEach, describe, expect, it, vi } from "vitest";
import robots, { AI_SEARCH_AND_FETCH_BOTS, AI_TRAINING_BOTS } from "@/app/robots";

type Rule = { userAgent: string | string[]; allow?: string; disallow?: string | string[] };

let mockHost: string | null = "enactus-mannheim.com";

// robots.ts reads the request's Host header via next/headers to decide
// whether this deployment may be indexed (productionDeployment.ts) — that
// function only works inside a real Next.js request scope, which Vitest
// doesn't provide, so it's mocked here rather than left to throw. vi.mock
// calls are hoisted above imports by Vitest's transform, so this still
// applies to the static import above.
vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (name: string) => (name.toLowerCase() === "host" ? mockHost : null),
  }),
}));

afterEach(() => {
  delete process.env.VERCEL_ENV;
  mockHost = "enactus-mannheim.com";
});

describe("robots", () => {
  it("allows crawling on the confirmed production host with VERCEL_ENV=production", async () => {
    process.env.VERCEL_ENV = "production";
    mockHost = "enactus-mannheim.com";
    const result = await robots();
    expect(result.rules).toEqual(expect.arrayContaining([expect.objectContaining({ userAgent: "*", allow: "/" })]));
  });

  const PRIVATE = ["/api/", "/admin", "/en/admin", "/secret", "/en/secret", "/erinnerung-status", "/en/erinnerung-status"];

  it("disallows /api/, /admin, /secret, and /erinnerung-status in both locales when crawling is allowed", async () => {
    process.env.VERCEL_ENV = "production";
    mockHost = "enactus-mannheim.com";
    const rules = (await robots()).rules as Rule[];
    const everyone = rules.find((rule) => rule.userAgent === "*")!;
    expect(everyone.disallow).toEqual(expect.arrayContaining(PRIVATE));
  });

  // A crawler that matches a named group ignores the "*" group, so a bot
  // that is welcome must still be kept out of the private paths by its own group.
  it("repeats the private paths in the group of every bot that is allowed in", async () => {
    process.env.VERCEL_ENV = "production";
    mockHost = "enactus-mannheim.com";
    const rules = (await robots()).rules as Rule[];
    const search = rules.find((rule) => Array.isArray(rule.userAgent) && rule.userAgent.includes("OAI-SearchBot"))!;
    expect(search.allow).toBe("/");
    expect(search.disallow).toEqual(expect.arrayContaining(PRIVATE));
    expect(search.userAgent).toEqual([...AI_SEARCH_AND_FETCH_BOTS]);
  });

  it("welcomes AI search and on-demand fetching, and opts out of training only", async () => {
    process.env.VERCEL_ENV = "production";
    mockHost = "enactus-mannheim.com";
    const rules = (await robots()).rules as Rule[];
    const training = rules.find((rule) => Array.isArray(rule.userAgent) && rule.userAgent.includes("GPTBot"))!;
    expect(training.disallow).toBe("/");
    expect(training.userAgent).toEqual([...AI_TRAINING_BOTS]);
    for (const bot of AI_SEARCH_AND_FETCH_BOTS) {
      expect(AI_TRAINING_BOTS).not.toContain(bot as never);
    }
    expect(AI_TRAINING_BOTS).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "Google-Extended"]));
    expect(AI_SEARCH_AND_FETCH_BOTS).toEqual(expect.arrayContaining(["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"]));
  });

  it("disallows everything when VERCEL_ENV isn't production", async () => {
    process.env.VERCEL_ENV = "preview";
    mockHost = "enactus-mannheim.com";
    const result = await robots();
    expect(result.rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("disallows everything when the host isn't the confirmed production domain", async () => {
    process.env.VERCEL_ENV = "production";
    mockHost = "enactus-mannheim-website.vercel.app";
    const result = await robots();
    expect(result.rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("points at the generated sitemap whether crawling is allowed or not", async () => {
    process.env.VERCEL_ENV = "production";
    mockHost = "enactus-mannheim.com";
    expect((await robots()).sitemap).toMatch(/\/sitemap\.xml$/);

    process.env.VERCEL_ENV = "preview";
    expect((await robots()).sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
