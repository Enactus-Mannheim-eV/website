import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { Container } from "@/components/ui/Container";
import { ConstructionScene } from "@/components/sections/ConstructionScene";
import { mainNav, routes } from "@/content/navigation";
import { Link } from "@/lib/navigation";

// Next.js's not-found.tsx convention doesn't receive route params, so this
// relies on the request-scoped locale the [locale] layout already set via
// setRequestLocale rather than an explicit locale override. Status code and
// route behavior are entirely Next's own not-found convention — nothing
// here changes either.
//
// Easter egg 5/7 (docs/eastereggs.md): the 404 reads as a small InnoLab
// building site. The scene is one aria-hidden block under the text, standing
// on the hazard tape that is the section's floor (ConstructionScene.tsx), so
// by construction it cannot sit between a visitor and the links back into
// the site: it is in the flow below them, not an overlay on them.
//
// "404" is the motif, not a warning: large display font, the same register
// as a homepage headline, not an alarm color or a filled button telling the
// visitor what to do next. It is real text for assistive tech, because the
// heading no longer repeats it: the number is said once, here, and the
// heading is the sentence.
//
// Gold as a text color is only allowed on ink (docs/design-system.md — gold
// on paper measures 1.47:1). The page runs on an ink surface for that
// reason, not on paper with a gold override.
export default async function NotFound() {
  const t = await getTranslations("NotFound");
  const tRoutes = await getTranslations("Routes");

  return (
    // No bottom padding: the tape under the scene is the section's floor and
    // meets the footer directly.
    <Section surface="ink" className="relative overflow-hidden pb-0 md:pb-0">
      <Container className="relative flex flex-col items-center justify-center gap-6 text-center md:min-h-[22rem]">
        <p className="text-display-1 font-display leading-none text-gold">404</p>
        <h1 className="text-heading-2 font-sans">{t("title")}</h1>
        <p className="max-w-md text-body-l opacity-60">{t("note")}</p>
        <div className="flex flex-col items-center gap-3">
          <Link href={routes.home} className="link-underline text-body-m">
            {t("backHome")}
          </Link>
          <nav aria-label={t("moreLinks")}>
            <p className="mb-2 font-mono text-mono-xs uppercase opacity-60">{t("moreLinks")}</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              {mainNav.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="link-underline text-body-s">
                    {tRoutes(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </Container>

      {/* Scene width: a floor of 20rem so the tiles stay legible at 360px,
          growing with the viewport, capped so it never dwarfs the text.
          max-w-full keeps it inside very narrow screens. */}
      <ConstructionScene className="mx-auto mt-12 w-[clamp(20rem,50vw,38rem)] max-w-full" />
      {/* The floor. Hazard tape (globals.css's .hazard-stripes), gold/ink
          diagonals — the two brand tokens conventional tape already uses. */}
      <div aria-hidden="true" className="hazard-stripes h-4 w-full opacity-90" />
    </Section>
  );
}
