function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  let s = String(value)
  // Neutralise spreadsheet formula injection: a cell that opens with =, +, -, @,
  // or a control char is treated as a formula by Excel/Sheets. Since exports
  // carry user-controlled fields (names, reviews, shipping details), prefix such
  // values with a single quote so they render as literal text.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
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
