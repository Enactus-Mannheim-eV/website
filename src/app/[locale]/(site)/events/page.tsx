import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { pageAlternates } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { EventsIntro } from "@/components/sections/EventsIntro";
import { EventsIdeathonCallout } from "@/components/sections/EventsIdeathonCallout";
import { EventFormats } from "@/components/sections/EventFormats";
import { JourneysSection } from "@/components/sections/JourneysSection";
import { EventsNetwork } from "@/components/sections/EventsNetwork";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = resolveLocale(rawLocale);
  const t = await getTranslations({ locale, namespace: "Routes" });
  const tSeo = await getTranslations({ locale, namespace: "Seo" });
  return {
    title: t("events"),
    description: tSeo("events"),
    alternates: pageAlternates("/events", locale),
  };
}

export default async function EventsPage({ params }: PageProps) {
  const locale = await requireLocale(params);

  return (
    <>
      <BreadcrumbJsonLd locale={locale} trail={[{ routeKey: "events" }]} />
      <EventsIntro />
      <EventsIdeathonCallout />
      <EventFormats />
      <JourneysSection />
      <EventsNetwork />
    </>
  );
}
