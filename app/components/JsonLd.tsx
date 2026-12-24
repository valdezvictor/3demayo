// Structured data for search engines. Server component. The JSON is escaped so a value can never close the script tag.
export default function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
