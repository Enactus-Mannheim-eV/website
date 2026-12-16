import { getTranslations } from "next-intl/server";
import { routes, type RouteKey } from "@/content/navigation";
import { siteUrl } from "@/lib/siteUrl";
import { breadcrumbJsonLd, type BreadcrumbCrumb } from "@/lib/structuredData";
import { JsonLd } from "@/components/JsonLd";

// A step is either a route the nav already names (its label comes from the
// Routes messages, the same words the header shows) or an explicit path and
// name for a page that is not a nav item, such as one project.
export type BreadcrumbStep = { routeKey: RouteKey } | BreadcrumbCrumb;

export async function BreadcrumbJsonLd({ locale, trail }: { locale: "de" | "en"; trail: BreadcrumbStep[] }) {
  const t = await getTranslations({ locale, namespace: "Routes" });
  const crumbs: BreadcrumbCrumb[] = trail.map((step) =>
    "routeKey" in step ? { path: routes[step.routeKey], name: t(step.routeKey) } : step,
  );
  return <JsonLd data={breadcrumbJsonLd(siteUrl(), locale, t("home"), crumbs)} />;
}
