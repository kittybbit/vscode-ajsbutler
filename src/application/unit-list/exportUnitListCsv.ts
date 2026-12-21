export type ExportUnitListCsvInput = {
  headerRows: string[][];
  rows: ExportUnitListCsvRowInput[];
};

export type ExportUnitListCsvRowInput = {
  values: string[];
};

export type BoundedUnitListCsvOptions = Readonly<{
  maxBytes: number;
  /** Zero-based CSV column indices, including the generated index column. */
  formulaProtectedColumns?: readonly number[];
}>;

type CsvRow = {
  values: readonly string[];
  formulaProtectedColumns: ReadonlySet<number>;
};

const noProtectedColumns: ReadonlySet<number> = new Set();

const formulaPrefix = (value: string, protect: boolean): string =>
  protect && /^\s*[=+\-@\t\r\n]/u.test(value) ? "'" : "";

const escapeCsvValue = (value: string, protect: boolean): string =>
  `"${formulaPrefix(value, protect)}${value.replace(/"/g, '""')}"`;

const joinCsvRow = ({ values, formulaProtectedColumns }: CsvRow): string =>
  values
    .map((value, index) =>
      escapeCsvValue(value, formulaProtectedColumns.has(index)),
    )
    .join(",");

const headerRow = (values: string[]): CsvRow => ({
  values,
  formulaProtectedColumns: noProtectedColumns,
});

const dataRow = (
  row: ExportUnitListCsvRowInput,
  rowIndex: number,
  formulaProtectedColumns: ReadonlySet<number>,
): CsvRow => ({
  values: [String(rowIndex + 1), ...row.values],
  formulaProtectedColumns,
});

function* csvRows(
  input: ExportUnitListCsvInput,
  formulaProtectedColumns: ReadonlySet<number>,
): Generator<CsvRow> {
  for (const values of input.headerRows) yield headerRow(values);
  for (const [rowIndex, row] of input.rows.entries())
    yield dataRow(row, rowIndex, formulaProtectedColumns);
}

const formatCsv = (
  input: ExportUnitListCsvInput,
  protectedColumns: ReadonlySet<number>,
): string => {
  const headerRows = input.headerRows.map((values) =>
    joinCsvRow(headerRow(values)),
  );
  const dataRows = input.rows.map((row, index) =>
    joinCsvRow(dataRow(row, index, protectedColumns)),
  );
  return [...headerRows, ...dataRows].join("\n");
};

class CsvByteBudget {
  private readonly encoder = new TextEncoder();
  private readonly buffer: Uint8Array;
  private remaining: number;
  private rowCount = 0;

  constructor(maxBytes: number) {
    this.remaining = maxBytes;
    this.buffer = new Uint8Array(maxBytes);
  }

  private consume(bytes: number): boolean {
    this.remaining -= bytes;
    return this.remaining >= 0;
  }

  private encode(value: string): boolean {
    const { read, written } = this.encoder.encodeInto(
      value,
      this.buffer.subarray(0, this.remaining),
    );
    this.remaining -= written;
    return read === value.length;
  }

  private measureQuotes(value: string): boolean {
    for (
      let index = value.indexOf('"');
      index >= 0;
      index = value.indexOf('"', index + 1)
    ) {
      if (!this.consume(1)) return false;
    }
    return true;
  }

  private measureEscapes(value: string, protect: boolean): boolean {
    return (
      this.consume(formulaPrefix(value, protect).length) &&
      this.measureQuotes(value)
    );
  }

  private measureCell(value: string, index: number, protect: boolean): boolean {
    return (
      this.consume(index === 0 ? 2 : 3) &&
      this.encode(value) &&
      this.measureEscapes(value, protect)
    );
  }

  addRow({ values, formulaProtectedColumns }: CsvRow): boolean {
    if (!this.consume(this.rowCount++ === 0 ? 0 : 1)) return false;
    return values.every((value, index) =>
      this.measureCell(value, index, formulaProtectedColumns.has(index)),
    );
  }
}

const validBudget = (maxBytes: number): boolean =>
  Number.isSafeInteger(maxBytes) && maxBytes >= 0;

const rowsFit = (rows: Iterable<CsvRow>, budget: CsvByteBudget): boolean => {
  const iterator = rows[Symbol.iterator]();
  let next = iterator.next();
  while (!next.done && budget.addRow(next.value)) next = iterator.next();
  return next.done === true;
};

const withinByteBudget = (rows: Iterable<CsvRow>, maxBytes: number): boolean =>
  validBudget(maxBytes) && rowsFit(rows, new CsvByteBudget(maxBytes));

export function exportUnitListCsv(input: ExportUnitListCsvInput): string;
export function exportUnitListCsv(
  input: ExportUnitListCsvInput,
  options: BoundedUnitListCsvOptions,
): string | undefined;
export function exportUnitListCsv(
  input: ExportUnitListCsvInput,
  options?: BoundedUnitListCsvOptions,
): string | undefined {
  const protectedColumns = new Set(options?.formulaProtectedColumns);
  if (
    options &&
    !withinByteBudget(csvRows(input, protectedColumns), options.maxBytes)
  )
    return undefined;
  return formatCsv(input, protectedColumns);
}
