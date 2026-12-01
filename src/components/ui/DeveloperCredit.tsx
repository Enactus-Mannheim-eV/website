import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { developerCredit } from "@/content/credit";
import { cn } from "@/lib/cn";

export type DeveloperCreditSurface = "ink" | "paper";

// One muted tone per surface, as a color alpha rather than a parent
// `opacity`: opacity on the wrapper would cap the link at the same 60% and
// leave hover/focus nothing to brighten into. 60% is the documented minimum
// for muted text (docs/design-system.md); tests/unit/contrast.test.ts
// measures both pairs.
const SURFACE_CLASSES: Record<DeveloperCreditSurface, string> = {
  ink: "text-paper/60 hover:text-paper focus-visible:text-paper",
  paper: "text-ink/60 hover:text-ink focus-visible:text-ink",
};

/**
 * The name as a link. Also used on its own by the Impressum, where the
 * surrounding block already carries the wording.
 *
 * `link-underline` is the site's one prose-link treatment, but its resting
 * rule is hard-coded to ink at 40%, which vanishes on an ink surface.
 * `link-underline-current` (globals.css) gives this link a resting rule in
 * its own text color on either surface, so it is never recognisable by hover
 * alone; the gold rule still grows over it on hover and focus.
 */
export function DeveloperCreditLink({ children, className }: { children: ReactNode; className?: string }) {
  const t = useTranslations("Credit");

  return (
    <a
      href={developerCredit.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "link-underline link-underline-current transition-colors duration-[var(--duration-fast)] ease-signature",
        className,
      )}
    >
      {children}
      <span className="sr-only">, {t("externalHint")}</span>
    </a>
  );
}

/**
 * The credit sentence for the public footer and the admin footer: smallest
 * size on the type scale, muted, no icon. The name is its own rich-text chunk
 * so the link wraps only the name, not the whole sentence.
 */
export function DeveloperCredit({
  surface,
  className,
}: {
  surface: DeveloperCreditSurface;
  className?: string;
}) {
  const t = useTranslations("Credit");

  return (
    <p className={cn("text-mono-xs font-normal tracking-normal whitespace-nowrap", SURFACE_CLASSES[surface], className)}>
      {t.rich("credit", {
        name: (chunks) => (
          <DeveloperCreditLink className={SURFACE_CLASSES[surface]}>
            {chunks}
          </DeveloperCreditLink>
        ),
      })}
    </p>
  );
}
