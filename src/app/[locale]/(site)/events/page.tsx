import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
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
  const { locale } = await params;
  return routeMetadata("events", "/events", resolveLocale(locale));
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
