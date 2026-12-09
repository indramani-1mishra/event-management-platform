const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function formatCsvCell(rawValue: unknown): string {
  let strValue: string;

  if (rawValue === undefined || rawValue === null) {
    strValue = '';
  } else if (Array.isArray(rawValue)) {
    strValue = rawValue.join('; ');
  } else if (rawValue instanceof Date) {
    strValue = rawValue.toISOString();
  } else {
    strValue = String(rawValue);
  }

  // Mitigate spreadsheet formula injection when opened in Excel/Google Sheets
  if (FORMULA_PREFIX_REGEX.test(strValue)) {
    strValue = `'${strValue}`;
  }

  if (/[",\n\r]/.test(strValue)) {
    return `"${strValue.replace(/"/g, '""')}"`;
  }

  return strValue;
}

export function buildCsvContent(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map((h) => formatCsvCell(h)).join(',');
  const dataLines = rows.map((row) => row.map((cell) => formatCsvCell(cell)).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}
