export function JsonLd({ data }: { data: object }) {
  // HTML parses a closing script tag even inside a JSON string.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
