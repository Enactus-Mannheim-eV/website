import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { InnoLabHero } from "@/components/sections/InnoLabHero";
import { InnoLabPaths } from "@/components/sections/InnoLabPaths";
import { InnoLabSteps } from "@/components/sections/InnoLabSteps";
import { InnoLabInside } from "@/components/sections/InnoLabInside";
import { InnoLabBoundary } from "@/components/sections/InnoLabBoundary";
import { InnoLabAfter } from "@/components/sections/InnoLabAfter";
import { InnoLabFaq } from "@/components/sections/InnoLabFaq";
import { InnoLabClosingCta } from "@/components/sections/InnoLabClosingCta";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return routeMetadata("innolab", "/innolab", resolveLocale(locale));
}

export default async function InnoLabPage({ params }: PageProps) {
  const locale = await requireLocale(params);

  return (
    <>
      <BreadcrumbJsonLd locale={locale} trail={[{ routeKey: "innolab" }]} />
      <InnoLabHero />
      <InnoLabPaths />
      <InnoLabSteps />
      <InnoLabInside />
      <InnoLabBoundary />
      <InnoLabAfter />
      <InnoLabFaq />
      <InnoLabClosingCta />
    </>
  );
}
