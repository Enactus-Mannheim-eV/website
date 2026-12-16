import { describe, expect, it } from "vitest";
import {
  ALUMNI_EMPLOYER_HIGHLIGHT_SLUGS,
  alumniEmployerHighlightNames,
  alumniEmployers,
  alumniEmployerSchema,
} from "@/content/alumniEmployers";

describe("content/alumniEmployers", () => {
  it("has one entry per company, no duplicate slugs", () => {
    const slugs = alumniEmployers.map((employer) => employer.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("points every logo at the alumni-employers brand folder", () => {
    for (const employer of alumniEmployers) {
      expect(employer.logo).toBe(`/brand/alumni-employers/${employer.slug}.webp`);
    }
  });

  it("validates every exported entry against the schema", () => {
    for (const employer of alumniEmployers) {
      expect(() => alumniEmployerSchema.parse(employer)).not.toThrow();
    }
  });

  it("rejects a malformed slug", () => {
    expect(() =>
      alumniEmployerSchema.parse({ slug: "BASF", name: "BASF", logo: "/brand/alumni-employers/basf.webp" }),
    ).toThrow();
  });

  // The sentence under the wall only ever names firms whose logo is above it.
  it("highlights only employers that have a logo entry, once each", () => {
    const known = new Set(alumniEmployers.map((employer) => employer.slug));
    for (const slug of ALUMNI_EMPLOYER_HIGHLIGHT_SLUGS) expect(known.has(slug), slug).toBe(true);
    expect(new Set(ALUMNI_EMPLOYER_HIGHLIGHT_SLUGS).size).toBe(ALUMNI_EMPLOYER_HIGHLIGHT_SLUGS.length);
    expect(alumniEmployerHighlightNames()).toHaveLength(ALUMNI_EMPLOYER_HIGHLIGHT_SLUGS.length);
  });

  it("spells the highlighted names as the logos do", () => {
    expect(alumniEmployerHighlightNames()).toContain("EY-Parthenon");
  });
});
