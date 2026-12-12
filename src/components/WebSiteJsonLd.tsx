import { siteUrl } from "@/lib/siteUrl";
import { websiteJsonLd } from "@/lib/structuredData";
import { JsonLd } from "@/components/JsonLd";

export function WebSiteJsonLd({ locale }: { locale: "de" | "en" }) {
  return <JsonLd data={websiteJsonLd(siteUrl(), locale)} />;
}
