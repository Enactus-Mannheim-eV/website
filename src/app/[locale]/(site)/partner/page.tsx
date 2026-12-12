import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { PartnerIntro } from "@/components/sections/PartnerIntro";
import { PartnerTiers } from "@/components/sections/PartnerTiers";
import { PartnerStatementsSection } from "@/components/sections/PartnerStatementsSection";
import { PartnerMembership } from "@/components/sections/PartnerMembership";
import { PartnerContact } from "@/components/sections/PartnerContact";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return routeMetadata("partner", "/partner", resolveLocale(locale));
}

export default async function PartnerPage({ params }: PageProps) {
  const locale = await requireLocale(params);

  return (
    <>
      <BreadcrumbJsonLd locale={locale} trail={[{ routeKey: "partner" }]} />
      <PartnerIntro />
      <PartnerTiers />
      <PartnerStatementsSection />
      <PartnerMembership />
      <PartnerContact />
    </>
  );
}
