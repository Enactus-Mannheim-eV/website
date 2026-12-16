// One place that serialises structured data into a script tag. The `<`
// escape keeps a value containing "</script>" from ending the tag early; it
// stays valid JSON, since \u003c is a legal string escape.
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
