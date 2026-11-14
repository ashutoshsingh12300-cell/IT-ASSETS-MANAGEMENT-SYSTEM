/**
 * Utility for exporting data to a CSV file in the browser.
 */

function escapeCsvCell(value: any): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  // If string contains comma, quote, or newline, escape double quotes and wrap in quotes
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface CsvColumn<T> {
  header: string;
  accessor: (row: T) => string | number | null | undefined;
}

/**
 * Converts an array of objects to CSV string based on column definitions.
 */
export function generateCsvString<T>(
  data: T[],
  columns: CsvColumn<T>[]
): string {
  const headerRow = columns.map((c) => escapeCsvCell(c.header)).join(",");
  const dataRows = data.map((row) =>
    columns.map((c) => escapeCsvCell(c.accessor(row))).join(",")
  );
  return [headerRow, ...dataRows].join("\r\n");
}

/**
 * Triggers a browser download of CSV data with proper UTF-8 BOM.
 */
export function downloadCsv(filename: string, csvContent: string): void {
  // UTF-8 BOM so Excel opens special characters correctly
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  if (typeof window === "undefined") return;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * One-shot helper to format and download an array of items as CSV.
 */
export function exportRowsToCsv<T>(
  filename: string,
  data: T[],
  columns: CsvColumn<T>[]
): void {
  const csv = generateCsvString(data, columns);
  downloadCsv(filename, csv);
}
