import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { Datenschutz } from "@/components/sections/Datenschutz";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return routeMetadata("datenschutz", "/datenschutz", resolveLocale(locale));
}

export default async function DatenschutzPage({ params }: PageProps) {
  const locale = await requireLocale(params);
  return (
    <>
      <BreadcrumbJsonLd locale={locale} trail={[{ routeKey: "datenschutz" }]} />
      <Datenschutz />
    </>
  );
}
