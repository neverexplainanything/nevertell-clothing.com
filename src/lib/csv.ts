function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const s = String(value)
  // Quote when the value contains a separator, newline, or quote — and escape
  // embedded quotes by doubling them per RFC 4180.
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function buildCSV<T>(
  rows: T[],
  columns: Array<{ header: string; get: (row: T) => unknown }>
): string {
  const head = columns.map((c) => escapeCell(c.header)).join(',')
  const body = rows.map((r) => columns.map((c) => escapeCell(c.get(r))).join(',')).join('\n')
  return `${head}\n${body}`
}

export function downloadCSV(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
