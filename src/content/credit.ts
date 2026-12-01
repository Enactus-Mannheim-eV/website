import { z } from "zod";

/**
 * Where the developer credit (footer, Impressum, admin footer) links to.
 * The visible wording lives in messages/ (`Credit.credit`), the URL only
 * here: it is a fact, not copy, and three components must never carry their
 * own copy of it.
 */
export const developerCreditSchema = z.object({
  url: z.url().refine((value) => value.startsWith("https://"), "must be https"),
});
export type DeveloperCredit = z.infer<typeof developerCreditSchema>;

export const developerCredit: DeveloperCredit = developerCreditSchema.parse({
  url: "https://mkoncz.me",
});
