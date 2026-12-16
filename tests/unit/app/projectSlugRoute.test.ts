// @vitest-environment node
import { describe, expect, it } from "vitest";
import { dynamicParams, generateStaticParams } from "@/app/[locale]/(site)/projekte/[slug]/page";
import { projects } from "@/content/projects";

describe("project detail route", () => {
  it("answers 404 for slugs outside content/projects.ts instead of rendering and caching them", () => {
    expect(dynamicParams).toBe(false);
  });

  it("prerenders exactly one page per project slug", () => {
    expect(generateStaticParams().map((entry) => entry.slug).sort()).toEqual(
      projects.map((project) => project.slug).sort(),
    );
  });
});
