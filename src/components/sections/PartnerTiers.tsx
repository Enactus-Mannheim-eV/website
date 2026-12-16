import Image from "next/image";
import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { GateMarker } from "@/components/ui/GateMarker";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { partners, type Partner } from "@/content/partners";

// Canonical order, not the order tiers happen to appear in content/partners.ts
// — "Advisor" is a real fourth model (see the old site's own "Modelle einer
// Partnerschaft" section, matching messages/{locale}.json's four tier
// entries), it just has no partner assigned to it yet. Rendered with a
// visible empty-state note rather than silently dropped, so the category
// isn't lost — see ASSETS-TODO.md.
const TIER_ORDER = ["Knowledge", "Flagship", "Sponsoring", "Advisor"] as const;
type TierKey = (typeof TIER_ORDER)[number];

const TIER_MESSAGE_KEY: Record<TierKey, "knowledge" | "flagship" | "sponsoring" | "advisor"> = {
  Knowledge: "knowledge",
  Flagship: "flagship",
  Sponsoring: "sponsoring",
  Advisor: "advisor",
};

// This is the sales instrument for sponsorship, not a logo graveyard
// (CLAUDE.md's brief for this page) — every tier gets its own real
// description of what that partnership model actually involves, pulled
// from the old site, before the logos ever appear.
//
// Each tier heading is a GateMarker rather than a plain <h3> — the same
// heading-as-signature-element pattern PartnerIntro's four benefit cards
// already use. Its rule doubles as the separator the board asked for
// between tiers: no extra divider element needed when the heading itself
// carries one.
export function PartnerTiers() {
  const t = useTranslations("PartnerPage");
  const tTiers = useTranslations("PartnerPage.tiers");

  return (
    <Section className="relative isolate">
      <Container className="relative flex flex-col gap-16">
        <SectionHeading eyebrow={t("eyebrow")} title={tTiers("heading")} lead={tTiers("lead")} />
        {TIER_ORDER.map((tier) => {
          const key = TIER_MESSAGE_KEY[tier];
          const tierPartners = partners.filter((partner) => partner.tier === tier);
          return (
            <div key={tier} className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <GateMarker as="h3" label={tTiers(`${key}.title`)} />
                <p className="max-w-prose text-body-s opacity-70">{tTiers(`${key}.description`)}</p>
              </div>
              {tierPartners.length > 0 ? (
                // Equal-height fields (h-32) so a wide landscape logo and a
                // near-square mark render at the same visual weight instead
                // of whichever format happens to be tallest dictating the
                // row's height — board feedback: logos were too small and
                // the grid felt cramped.
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {tierPartners.map((partner) => (
                    <TierLogo key={partner.slug} partner={partner} websiteLabel={tTiers("websiteLabel", { name: partner.name })} />
                  ))}
                </ul>
              ) : (
                <p className="border-l-2 border-dashed border-gold py-1 pl-3 text-body-s opacity-60">
                  {tTiers("advisorEmptyHint")}
                </p>
              )}
            </div>
          );
        })}
      </Container>
    </Section>
  );
}

// A confirmed partner (has a url) is a clean, big logo tile — no caption,
// same restraint as the homepage marquee. An unconfirmed one (mcei, htgf —
// see content/partners.ts) renders the exact same tile, just not wrapped in
// a link: the missing url is an open question tracked in ASSETS-TODO.md,
// not something the page itself should flag with a visible caption (board
// feedback, 2026-08-20 — the PlaceholderMark name this used to show read as
// a stray label, not a "here's why" note). The partner's name still reaches
// a screen reader, as an sr-only span, so removing the visible caption
// doesn't also remove the tile's only accessible name.
function TierLogo({
  partner,
  websiteLabel,
}: {
  partner: Partner;
  websiteLabel: string;
}) {
  // A linked tile names the partner through the link's aria-label, which
  // wins over the image's alt for assistive tech, so naming the image too
  // costs nothing there and gives every image-reading crawler the name. An
  // unlinked tile already has the sr-only span below; an alt as well would
  // read the name twice.
  const logo = (alt: string) =>
    partner.logo && (
      <span className="relative block h-full w-full">
        <Image
          src={partner.logo}
          alt={alt}
          fill
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 28vw, 40vw"
          className="object-contain"
        />
      </span>
    );

  if (partner.url) {
    return (
      <li className="flex h-32 items-center justify-center rounded-md border border-ink/10 bg-paper p-6">
        <a
          href={partner.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={websiteLabel}
          className="flex h-full w-full items-center justify-center transition-transform duration-[var(--duration-fast)] ease-signature hover:-translate-y-px focus-visible:-translate-y-px"
        >
          {logo(partner.name) || <span className="text-body-s font-medium">{partner.name}</span>}
        </a>
      </li>
    );
  }

  return (
    <li className="flex h-32 items-center justify-center rounded-md border border-ink/10 bg-paper p-6">
      {partner.logo ? (
        <>
          {logo("")}
          <span className="sr-only">{partner.name}</span>
        </>
      ) : (
        <span className="text-body-s font-medium">{partner.name}</span>
      )}
    </li>
  );
}
