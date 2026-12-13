
import type { ReportResponse } from '../api/reportAPI';

export interface CsvColumn<T> {
  header: string;
  key: keyof T;
  format?: (value: unknown, row: T) => string | number;
}

const escapeCsvValue = (value: unknown): string => {
  let text = value == null ? '' : String(value);

  // Protect against spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

export async function exportAllPages<T>(
  fetchPage: (
    page: number,
    limit: number
  ) => Promise<ReportResponse<T>>,
  columns: CsvColumn<T>[],
  filename: string
): Promise<void> {
  const pageSize = 100;

  // Fetch the first page to determine how many records exist.
  const firstResponse = await fetchPage(1, pageSize);

  if (!firstResponse.success) {
    throw new Error(firstResponse.message || 'Unable to export report');
  }

  const allRows: T[] = [...firstResponse.data];
  const totalPages = firstResponse.pagination.totalPages;

  // Fetch all remaining pages using the same filters.
  for (let page = 2; page <= totalPages; page++) {
    const response = await fetchPage(page, pageSize);

    if (!response.success) {
      throw new Error(response.message || 'Unable to export report');
    }

    allRows.push(...response.data);
  }

  const headers = columns.map(column =>
    escapeCsvValue(column.header)
  );

  const rows = allRows.map(row =>
    columns.map(column => {
      const value = row[column.key];

      const formattedValue = column.format
        ? column.format(value, row)
        : value;

      return escapeCsvValue(formattedValue);
    })
  );

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(',')),
  ].join('\r\n');

  // BOM helps Excel recognise UTF-8.
  const blob = new Blob(
    ['\uFEFF', csvContent],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
