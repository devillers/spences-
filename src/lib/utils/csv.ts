type CsvValue = string | number | boolean | null | undefined | Date

function formatValue(v: CsvValue) {
  if (v == null) return ""
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return String(v).replace(/"/g, '""')
}

export function toCsv(rows: Record<string, CsvValue>[], headers: string[], delimiter = ";") {
  const head = headers.map((h) => `"${formatValue(h)}"`).join(delimiter)
  const body = rows
    .map((r) => headers.map((h) => `"${formatValue(r[h])}"`).join(delimiter))
    .join("\n")
  return `${head}\n${body}\n`
}

