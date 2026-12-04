// Escaped so CMS text containing `</script>` can't break out of the tag.
function toSafeJsonLd(data: object | object[]): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ data }: { data: object | object[] }) {
  // oxlint-disable-next-line no-danger
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toSafeJsonLd(data) }} />;
}
