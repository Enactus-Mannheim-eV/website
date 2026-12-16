import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { JobsSection } from "@/components/sections/JobsSection";
import { getJobPostings } from "@/lib/jobPostings";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return routeMetadata("jobs", "/jobs", resolveLocale(locale));
}

// Always reachable and in the sitemap, even with zero postings — the brief:
// "Die Seite selbst ist immer erreichbar." Only the nav/footer link is
// conditional (see the site layout's own comment); this page never checks
// that flag itself.
export default async function JobsPage({ params }: PageProps) {
  const locale = await requireLocale(params);
  const jobs = await getJobPostings();

  return (
    <>
      <BreadcrumbJsonLd locale={locale} trail={[{ routeKey: "jobs" }]} />
      <JobsSection jobs={jobs} />
    </>
  );
}
